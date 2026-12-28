-- ============================================================================
-- MCBÜ PİK — 007 Role Cleanup (Başkan Yardımcısı) & 1h Event Reminder Cron
-- ============================================================================

BEGIN;

-- 1. Çift "Başkan Yardımcısı" rolünü (role-baskan-yrd -> role-baskan-yardimcisi) birleştir
UPDATE public.profiles
SET role_ids = (
  SELECT ARRAY(
    SELECT DISTINCT CASE WHEN r = 'role-baskan-yrd' THEN 'role-baskan-yardimcisi' ELSE r END
    FROM unnest(role_ids) AS r
  )
)
WHERE 'role-baskan-yrd' = ANY(role_ids);

DELETE FROM public.roles WHERE id = 'role-baskan-yrd';

-- 2. Yaklaşan etkinlik 1 saat öncesi otomatik hatırlatma (pg_cron)
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS reminded_1h boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.run_upcoming_event_reminders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count int := 0;
  r record;
  v_ev_ts timestamptz;
BEGIN
  FOR r IN
    SELECT id, title, event_date, event_time, location
    FROM public.events
    WHERE COALESCE(reminded_1h, false) = false
      AND event_date = (now() AT TIME ZONE 'Europe/Istanbul')::date
  LOOP
    BEGIN
      v_ev_ts := ((r.event_date::text || ' ' || COALESCE(NULLIF(btrim(r.event_time), ''), '12:00'))::timestamp AT TIME ZONE 'Europe/Istanbul');
    EXCEPTION WHEN OTHERS THEN
      CONTINUE;
    END;

    IF v_ev_ts > now() AND v_ev_ts <= (now() + interval '70 minutes') THEN
      UPDATE public.events SET reminded_1h = true WHERE id = r.id;
      INSERT INTO public.announcements (title, body, author, category, pinned)
      VALUES (
        '⏰ Etkinlik Hatırlatması: ' || r.title,
        r.title || ' etkinliğinin başlamasına yaklaşık 1 saat kaldı! Saat: ' || COALESCE(NULLIF(r.event_time, ''), '-') || ' • Konum: ' || COALESCE(NULLIF(r.location, ''), 'MCBÜ'),
        'MCBÜ PİK Otomasyon',
        'Etkinlik',
        false
      );
      v_count := v_count + 1;
    END IF;
  END LOOP;
  RETURN v_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.run_upcoming_event_reminders() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'mcbu_pik_event_1h_reminder';
    PERFORM cron.schedule('mcbu_pik_event_1h_reminder', '*/15 * * * *', 'SELECT public.run_upcoming_event_reminders();');
  END IF;
END $$;

COMMIT;
