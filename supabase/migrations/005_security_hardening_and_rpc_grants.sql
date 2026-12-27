-- ============================================================================
-- MCBÜ PİK — 005 Security Hardening: public_profiles security_invoker & RPC Grants
-- ============================================================================

BEGIN;

-- 1. public_profiles görünümünü SECURITY INVOKER yap (Supabase Security Advisor ERROR çözümü)
ALTER VIEW public.public_profiles SET (security_invoker = true);

-- 2. purge_expired_retention_data: anon / yetkisiz çağrıya karşı sıkı koruma
CREATE OR REPLACE FUNCTION public.purge_expired_retention_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ws_days integer := 90;
  v_waiver_days integer := 365;
  v_ws_cleared integer := 0;
  v_waivers_deleted integer := 0;
BEGIN
  IF current_user NOT IN ('postgres', 'supabase_admin') AND NOT public.is_club_leadership(auth.uid()) THEN
    RAISE EXCEPTION 'Veri imha işlemini yalnızca Üst Yönetim çalıştırabilir.';
  END IF;

  SELECT COALESCE(retention_workshop_days, 90), COALESCE(retention_waiver_days, 365)
  INTO v_ws_days, v_waiver_days
  FROM public.site_settings
  WHERE id = 1;

  UPDATE public.workshop_sessions
  SET checkin_photo_path = '', checkout_photo_path = ''
  WHERE created_at < (now() - make_interval(days => v_ws_days))
    AND (checkin_photo_path <> '' OR checkout_photo_path <> '');
  GET DIAGNOSTICS v_ws_cleared = ROW_COUNT;

  DELETE FROM public.event_waivers
  WHERE signed_at < (now() - make_interval(days => v_waiver_days));
  GET DIAGNOSTICS v_waivers_deleted = ROW_COUNT;

  RETURN jsonb_build_object(
    'workshop_photos_cleared', v_ws_cleared,
    'expired_waivers_deleted', v_waivers_deleted,
    'executed_at', now()
  );
END;
$$;

-- 3. Trigger ve yalnızca cron tarafından çalışan fonksiyonları PUBLIC / anon / authenticated erişimine kapat
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.deduct_filament_on_booking() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_machine_booking_rules() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_workshop_reservation_rules() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.prevent_profile_privilege_escalation() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_member_teams_on_accept() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.run_workshop_checkout_reminders() FROM PUBLIC, anon, authenticated;

-- 4. Yalnızca giriş yapmış (authenticated) kullanıcıların çağırması gereken SECURITY DEFINER fonksiyonlardan anon erişimini kaldır
REVOKE EXECUTE ON FUNCTION public.purge_expired_retention_data() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purge_expired_retention_data() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.can_manage_team_slug(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_team_slug(text, uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.get_member_attendance_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_member_attendance_stats() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.has_workshop_access(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_workshop_access(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_club_leadership(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_club_leadership(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_club_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_club_staff(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.is_team_captain(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_team_captain(text, uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.toggle_announcement_like(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.toggle_announcement_like(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.toggle_event_rsvp(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.toggle_event_rsvp(uuid) TO authenticated;

-- 5. push_subscriptions: .upsert() için eksik UPDATE yetkisi ve RLS politikası
GRANT UPDATE ON public.push_subscriptions TO authenticated;

DROP POLICY IF EXISTS "push_subs_update" ON public.push_subscriptions;
CREATE POLICY "push_subs_update"
  ON public.push_subscriptions
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() OR public.is_club_leadership(auth.uid()))
  WITH CHECK (user_id = auth.uid());

-- Not: resolve_student_email(text) ve verify_certificate(text) giriş/sertifika doğrulama ekranları için anon erişiminde kalır.

COMMIT;
