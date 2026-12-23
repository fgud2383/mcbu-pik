-- ============================================================================
-- MCBÜ PİK Portalı v3.0 — 002_v3_features.sql
-- Kapsam:
--   1. 5 Katmanlı RBAC (role-atolye, has_workshop_access, is_club_staff, is_club_leadership)
--   2. Atölye Modülü (sessions, reservations >= 24h + purpose >= 10, keys, machines, certs, bookings, inventory, issues, cleaning)
--   3. Etkinlik Yedek Kontenjanı (Waitlist + atomik toggle_event_rsvp yükseltme), Katılım İstatistikleri RPC, Geri Bildirim, Canlı Anketler
--   4. Yarışma Milestone, Teknik Wiki, Proje Fikir Pazarı / MECHATHON, Mezun (Alumni) Ağı & Kariyer Panosu
--   5. Sadece Üst Yönetim: Mentorluk, Devir-Teslim, KVKK Self-Servis & Silme Talepleri, Rate Limit, Güvenlik Uyarıları, Retention Purge
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. BEŞ KATMANLI YETKİ MODELİ (RBAC) & PROFİL / AYAR GENİŞLETMELERİ
-- ----------------------------------------------------------------------------
INSERT INTO public.roles (id, name, color, is_system, full_access, permissions)
VALUES (
  'role-atolye',
  'Atölye Üyesi',
  'amber',
  true,
  false,
  ARRAY[]::text[]
)
ON CONFLICT (id) DO NOTHING;

-- Atölye erişimi: Yalnızca role-atolye veya Üst Yönetim (Takımlardan tamamen bağımsız)
CREATE OR REPLACE FUNCTION public.has_workshop_access(p_uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    public.is_club_leadership(COALESCE(p_uid, auth.uid()))
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = COALESCE(p_uid, auth.uid())
        AND 'role-atolye' = ANY(COALESCE(p.role_ids, '{}'))
    ),
    false
  );
$$;

-- Yetkili (Staff): Üst Yönetim VEYA manage_events / manage_tasks / manage_announcements yetkili roller
CREATE OR REPLACE FUNCTION public.is_club_staff(p_uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    public.is_club_leadership(COALESCE(p_uid, auth.uid()))
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      JOIN public.roles r ON r.id = ANY(COALESCE(p.role_ids, '{}'))
      WHERE p.id = COALESCE(p_uid, auth.uid())
        AND r.permissions && ARRAY['manage_events', 'manage_tasks', 'manage_announcements']::text[]
    ),
    false
  );
$$;

GRANT EXECUTE ON FUNCTION public.has_workshop_access(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_club_staff(uuid) TO authenticated;

-- Profil genişletmeleri (Bildirim tercihleri, Mezun/Alumni, KVKK rıza geçmişi)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notification_prefs jsonb NOT NULL DEFAULT '{"events":true,"announcements":true,"chat":true,"teams":true,"workshop":true,"polls":true,"quiet_start":"23:00","quiet_end":"08:00"}'::jsonb,
  ADD COLUMN IF NOT EXISTS is_alumni boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS graduation_year integer NULL,
  ADD COLUMN IF NOT EXISTS company text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS job_title text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS open_to_mentoring boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS kvkk_accepted_at timestamptz NULL DEFAULT now();

-- Standart kullanıcıların is_alumni alanını da tek başına değiştirmesini engelle
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_club_leadership(auth.uid()) THEN
    IF NEW.role_ids IS DISTINCT FROM OLD.role_ids THEN
      RAISE EXCEPTION 'Yetkisiz işlem: role_ids yalnızca Admin, Başkan veya Başkan Yardımcısı tarafından değiştirilebilir.';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Yetkisiz işlem: status yalnızca Admin, Başkan veya Başkan Yardımcısı tarafından değiştirilebilir.';
    END IF;
    IF NEW.is_alumni IS DISTINCT FROM OLD.is_alumni THEN
      RAISE EXCEPTION 'Yetkisiz işlem: Mezun statüsü yalnızca Üst Yönetim tarafından güncellenebilir.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Site ayarları genişletmeleri (KVKK saklama süreleri, atölye hatırlatma saati, son yedekleme)
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS workshop_reminder_hour text NOT NULL DEFAULT '22:00',
  ADD COLUMN IF NOT EXISTS workshop_qr_secret text NOT NULL DEFAULT encode(gen_random_bytes(8), 'hex'),
  ADD COLUMN IF NOT EXISTS retention_workshop_days integer NOT NULL DEFAULT 90,
  ADD COLUMN IF NOT EXISTS retention_waiver_days integer NOT NULL DEFAULT 365,
  ADD COLUMN IF NOT EXISTS last_backup_at timestamptz NULL;

-- ----------------------------------------------------------------------------
-- 2. ATÖLYE MODÜLÜ TABLOLARI, RLS & RPC'LER (role-atolye + Üst Yönetim)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.workshop_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  purpose text NOT NULL CHECK (length(trim(purpose)) >= 10),
  companion_ids uuid[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'completed')),
  cancel_reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_workshop_res_time ON public.workshop_reservations(start_time, end_time);
ALTER TABLE public.workshop_reservations ENABLE ROW LEVEL SECURITY;

-- En az 24 saat (1 gün) önceden rezervasyon kuralı trigger
CREATE OR REPLACE FUNCTION public.enforce_workshop_reservation_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.has_workshop_access(NEW.user_id) THEN
      RAISE EXCEPTION 'Atölye rezervasyonu için Atölye Üyesi rolü gereklidir.';
    END IF;
    IF NEW.start_time < (now() + interval '24 hours') THEN
      RAISE EXCEPTION 'Atölye rezervasyonu en az 1 gün (24 saat) önceden yapılmalıdır.';
    END IF;
    IF length(trim(COALESCE(NEW.purpose, ''))) < 10 THEN
      RAISE EXCEPTION 'Atölye kullanım amacı en az 10 karakter olarak belirtilmelidir.';
    END IF;
    IF NEW.end_time <= NEW.start_time THEN
      RAISE EXCEPTION 'Bitiş saati başlangıç saatinden sonra olmalıdır.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_workshop_reservation_rules ON public.workshop_reservations;
CREATE TRIGGER trg_workshop_reservation_rules
  BEFORE INSERT ON public.workshop_reservations
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_workshop_reservation_rules();

DROP POLICY IF EXISTS "workshop_res_select" ON public.workshop_reservations;
CREATE POLICY "workshop_res_select" ON public.workshop_reservations
  FOR SELECT TO authenticated
  USING (public.has_workshop_access(auth.uid()));

DROP POLICY IF EXISTS "workshop_res_insert" ON public.workshop_reservations;
CREATE POLICY "workshop_res_insert" ON public.workshop_reservations
  FOR INSERT TO authenticated
  WITH CHECK (public.has_workshop_access(auth.uid()) AND user_id = auth.uid());

DROP POLICY IF EXISTS "workshop_res_update" ON public.workshop_reservations;
CREATE POLICY "workshop_res_update" ON public.workshop_reservations
  FOR UPDATE TO authenticated
  USING (
    public.is_club_leadership(auth.uid())
    OR (public.has_workshop_access(auth.uid()) AND user_id = auth.uid())
  )
  WITH CHECK (
    public.is_club_leadership(auth.uid())
    OR (public.has_workshop_access(auth.uid()) AND user_id = auth.uid())
  );

DROP POLICY IF EXISTS "workshop_res_delete" ON public.workshop_reservations;
CREATE POLICY "workshop_res_delete" ON public.workshop_reservations
  FOR DELETE TO authenticated
  USING (public.is_club_leadership(auth.uid()));

-- 2.1 Atölye Giriş / Çıkış Oturumları
CREATE TABLE IF NOT EXISTS public.workshop_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reservation_id uuid NULL REFERENCES public.workshop_reservations(id) ON DELETE SET NULL,
  checkin_at timestamptz NOT NULL DEFAULT now(),
  checkin_photo_path text NOT NULL DEFAULT '',
  checkin_qr_verified boolean NOT NULL DEFAULT false,
  checkout_at timestamptz NULL,
  checkout_photo_path text NOT NULL DEFAULT '',
  checkout_qr_verified boolean NOT NULL DEFAULT false,
  checklist jsonb NOT NULL DEFAULT '{}'::jsonb,
  has_issue boolean NOT NULL DEFAULT false,
  issue_note text NOT NULL DEFAULT '',
  is_last_person boolean NOT NULL DEFAULT false,
  auto_reminded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_workshop_sessions_active ON public.workshop_sessions(checkout_at) WHERE checkout_at IS NULL;
ALTER TABLE public.workshop_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "workshop_sessions_select" ON public.workshop_sessions;
CREATE POLICY "workshop_sessions_select" ON public.workshop_sessions
  FOR SELECT TO authenticated
  USING (public.has_workshop_access(auth.uid()));

DROP POLICY IF EXISTS "workshop_sessions_insert" ON public.workshop_sessions;
CREATE POLICY "workshop_sessions_insert" ON public.workshop_sessions
  FOR INSERT TO authenticated
  WITH CHECK (public.has_workshop_access(auth.uid()) AND user_id = auth.uid());

DROP POLICY IF EXISTS "workshop_sessions_update" ON public.workshop_sessions;
CREATE POLICY "workshop_sessions_update" ON public.workshop_sessions
  FOR UPDATE TO authenticated
  USING (
    public.is_club_leadership(auth.uid())
    OR (public.has_workshop_access(auth.uid()) AND user_id = auth.uid())
  )
  WITH CHECK (
    public.is_club_leadership(auth.uid())
    OR (public.has_workshop_access(auth.uid()) AND user_id = auth.uid())
  );

-- 2.3 Anahtar Takipçisi
CREATE TABLE IF NOT EXISTS public.workshop_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_name text NOT NULL UNIQUE,
  holder_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  pending_transfer_to uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  transferred_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workshop_key_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id uuid NOT NULL REFERENCES public.workshop_keys(id) ON DELETE CASCADE,
  from_user uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  to_user uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  confirmed_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.workshop_keys (key_name) VALUES ('Ana Atölye Anahtarı #1') ON CONFLICT (key_name) DO NOTHING;

ALTER TABLE public.workshop_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workshop_key_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "workshop_keys_select" ON public.workshop_keys;
CREATE POLICY "workshop_keys_select" ON public.workshop_keys
  FOR SELECT TO authenticated USING (public.has_workshop_access(auth.uid()));

DROP POLICY IF EXISTS "workshop_keys_update" ON public.workshop_keys;
CREATE POLICY "workshop_keys_update" ON public.workshop_keys
  FOR UPDATE TO authenticated
  USING (
    public.is_club_leadership(auth.uid())
    OR (public.has_workshop_access(auth.uid()) AND (holder_id = auth.uid() OR pending_transfer_to = auth.uid() OR holder_id IS NULL))
  )
  WITH CHECK (public.has_workshop_access(auth.uid()));

DROP POLICY IF EXISTS "workshop_key_logs_select" ON public.workshop_key_logs;
CREATE POLICY "workshop_key_logs_select" ON public.workshop_key_logs
  FOR SELECT TO authenticated USING (public.has_workshop_access(auth.uid()));

DROP POLICY IF EXISTS "workshop_key_logs_insert" ON public.workshop_key_logs;
CREATE POLICY "workshop_key_logs_insert" ON public.workshop_key_logs
  FOR INSERT TO authenticated WITH CHECK (public.has_workshop_access(auth.uid()));

-- 2.4 Cihaz Randevusu, İSG Rozeti & Filament Kaydı
CREATE TABLE IF NOT EXISTS public.workshop_machines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  machine_type text NOT NULL DEFAULT '3D Yazıcı',
  requires_cert boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'in_use', 'maintenance')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.workshop_machines (name, machine_type, requires_cert, status, notes)
VALUES
  ('Creality Ender 3 V2 Neo', '3D Yazıcı', true, 'available', 'PLA / PETG baskı istasyonu (220×220×250 mm)'),
  ('Havya & Lehim İstasyon Seti', 'Lehim İstasyonu', true, 'available', 'Sıcaklık kontrollü havya & lehim seti — çıkışta prizden çekilmelidir')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.machine_certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  machine_type text NOT NULL,
  safety_accepted_at timestamptz NOT NULL DEFAULT now(),
  approved_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at timestamptz NULL,
  UNIQUE (user_id, machine_type)
);

CREATE TABLE IF NOT EXISTS public.machine_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid NOT NULL REFERENCES public.workshop_machines(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  purpose text NOT NULL DEFAULT '',
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  filament_type text NOT NULL DEFAULT '',
  estimated_grams integer NOT NULL DEFAULT 0,
  actual_grams integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_machine_bookings_overlap ON public.machine_bookings(machine_id, start_time, end_time);

-- Cihaz çakışma ve İSG rozeti kontrol trigger'ı
CREATE OR REPLACE FUNCTION public.enforce_machine_booking_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_machine public.workshop_machines%ROWTYPE;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.has_workshop_access(NEW.user_id) THEN
      RAISE EXCEPTION 'Cihaz randevusu için Atölye Üyesi rolü gereklidir.';
    END IF;

    SELECT * INTO v_machine FROM public.workshop_machines WHERE id = NEW.machine_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Cihaz bulunamadı.';
    END IF;
    IF v_machine.status = 'maintenance' THEN
      RAISE EXCEPTION 'Bu cihaz şu anda bakımda olduğu için rezerve edilemez.';
    END IF;

    IF v_machine.requires_cert AND NOT public.is_club_leadership(NEW.user_id) THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.machine_certifications mc
        WHERE mc.user_id = NEW.user_id
          AND mc.machine_type = v_machine.machine_type
          AND mc.approved_at IS NOT NULL
      ) THEN
        RAISE EXCEPTION 'Bu cihaz için onaylı İSG yetkinlik rozetiniz bulunmuyor.';
      END IF;
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.machine_bookings mb
      WHERE mb.machine_id = NEW.machine_id
        AND mb.status = 'confirmed'
        AND mb.start_time < NEW.end_time
        AND mb.end_time > NEW.start_time
    ) THEN
      RAISE EXCEPTION 'Seçilen saat aralığında bu cihazda çakışan başka bir randevu bulunuyor.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_machine_booking_rules ON public.machine_bookings;
CREATE TRIGGER trg_machine_booking_rules
  BEFORE INSERT ON public.machine_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_machine_booking_rules();

ALTER TABLE public.workshop_machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "workshop_machines_select" ON public.workshop_machines;
CREATE POLICY "workshop_machines_select" ON public.workshop_machines
  FOR SELECT TO authenticated USING (public.has_workshop_access(auth.uid()));

DROP POLICY IF EXISTS "workshop_machines_admin" ON public.workshop_machines;
CREATE POLICY "workshop_machines_admin" ON public.workshop_machines
  FOR ALL TO authenticated USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "machine_certs_select" ON public.machine_certifications;
CREATE POLICY "machine_certs_select" ON public.machine_certifications
  FOR SELECT TO authenticated USING (public.has_workshop_access(auth.uid()));

DROP POLICY IF EXISTS "machine_certs_insert_own" ON public.machine_certifications;
CREATE POLICY "machine_certs_insert_own" ON public.machine_certifications
  FOR INSERT TO authenticated WITH CHECK (public.has_workshop_access(auth.uid()) AND user_id = auth.uid() AND approved_at IS NULL);

DROP POLICY IF EXISTS "machine_certs_admin_update" ON public.machine_certifications;
CREATE POLICY "machine_certs_admin_update" ON public.machine_certifications
  FOR UPDATE TO authenticated USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "machine_bookings_select" ON public.machine_bookings;
CREATE POLICY "machine_bookings_select" ON public.machine_bookings
  FOR SELECT TO authenticated USING (public.has_workshop_access(auth.uid()));

DROP POLICY IF EXISTS "machine_bookings_insert" ON public.machine_bookings;
CREATE POLICY "machine_bookings_insert" ON public.machine_bookings
  FOR INSERT TO authenticated WITH CHECK (public.has_workshop_access(auth.uid()) AND user_id = auth.uid());

DROP POLICY IF EXISTS "machine_bookings_update" ON public.machine_bookings;
CREATE POLICY "machine_bookings_update" ON public.machine_bookings
  FOR UPDATE TO authenticated
  USING (public.is_club_leadership(auth.uid()) OR (public.has_workshop_access(auth.uid()) AND user_id = auth.uid()))
  WITH CHECK (public.is_club_leadership(auth.uid()) OR (public.has_workshop_access(auth.uid()) AND user_id = auth.uid()));

-- 2.5 Envanter & Zimmet
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Elektronik',
  sku text NOT NULL DEFAULT '',
  total_qty integer NOT NULL DEFAULT 1 CHECK (total_qty >= 0),
  available_qty integer NOT NULL DEFAULT 1 CHECK (available_qty >= 0),
  location text NOT NULL DEFAULT 'Ana Atölye',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inventory_loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'checked_out', 'returned', 'overdue', 'rejected')),
  due_date date NULL,
  approved_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  returned_at timestamptz NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_loans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inv_items_select" ON public.inventory_items;
CREATE POLICY "inv_items_select" ON public.inventory_items FOR SELECT TO authenticated USING (public.has_workshop_access(auth.uid()));
DROP POLICY IF EXISTS "inv_items_admin" ON public.inventory_items;
CREATE POLICY "inv_items_admin" ON public.inventory_items FOR ALL TO authenticated USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "inv_loans_select" ON public.inventory_loans;
CREATE POLICY "inv_loans_select" ON public.inventory_loans FOR SELECT TO authenticated USING (public.has_workshop_access(auth.uid()));
DROP POLICY IF EXISTS "inv_loans_insert" ON public.inventory_loans;
CREATE POLICY "inv_loans_insert" ON public.inventory_loans FOR INSERT TO authenticated WITH CHECK (public.has_workshop_access(auth.uid()) AND user_id = auth.uid() AND status = 'requested');
DROP POLICY IF EXISTS "inv_loans_admin" ON public.inventory_loans;
CREATE POLICY "inv_loans_admin" ON public.inventory_loans FOR UPDATE TO authenticated USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));

-- 2.6 Arıza / Sarf & Haftalık Temizlik Nöbeti
CREATE TABLE IF NOT EXISTS public.workshop_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  issue_type text NOT NULL DEFAULT 'ariza' CHECK (issue_type IN ('ariza', 'sarf', 'guvenlik')),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  photo_url text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'ordered', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workshop_cleaning_roster (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start date NOT NULL,
  assigned_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'approved')),
  proof_photo_url text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  approved_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.workshop_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workshop_cleaning_roster ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ws_issues_select" ON public.workshop_issues;
CREATE POLICY "ws_issues_select" ON public.workshop_issues FOR SELECT TO authenticated USING (public.has_workshop_access(auth.uid()));
DROP POLICY IF EXISTS "ws_issues_insert" ON public.workshop_issues;
CREATE POLICY "ws_issues_insert" ON public.workshop_issues FOR INSERT TO authenticated WITH CHECK (public.has_workshop_access(auth.uid()) AND user_id = auth.uid());
DROP POLICY IF EXISTS "ws_issues_update" ON public.workshop_issues;
CREATE POLICY "ws_issues_update" ON public.workshop_issues FOR UPDATE TO authenticated USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "ws_clean_select" ON public.workshop_cleaning_roster;
CREATE POLICY "ws_clean_select" ON public.workshop_cleaning_roster FOR SELECT TO authenticated USING (public.has_workshop_access(auth.uid()));
DROP POLICY IF EXISTS "ws_clean_admin" ON public.workshop_cleaning_roster;
CREATE POLICY "ws_clean_admin" ON public.workshop_cleaning_roster FOR INSERT TO authenticated WITH CHECK (public.is_club_leadership(auth.uid()));
DROP POLICY IF EXISTS "ws_clean_update" ON public.workshop_cleaning_roster;
CREATE POLICY "ws_clean_update" ON public.workshop_cleaning_roster FOR UPDATE TO authenticated
  USING (public.is_club_leadership(auth.uid()) OR (public.has_workshop_access(auth.uid()) AND assigned_user_id = auth.uid()))
  WITH CHECK (public.is_club_leadership(auth.uid()) OR (public.has_workshop_access(auth.uid()) AND assigned_user_id = auth.uid()));

-- ----------------------------------------------------------------------------
-- 3. ETKİNLİK YEDEK KONTENJANI (WAITLIST), KATILIM İSTATİSTİKLERİ, GERİ BİLDİRİM & ANKETLER
-- ----------------------------------------------------------------------------
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS waitlist_capacity integer NOT NULL DEFAULT 0 CHECK (waitlist_capacity >= 0);

CREATE TABLE IF NOT EXISTS public.event_waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_event_waitlist_fifo ON public.event_waitlist(event_id, joined_at ASC);
ALTER TABLE public.event_waitlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "waitlist_select" ON public.event_waitlist;
CREATE POLICY "waitlist_select" ON public.event_waitlist FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_staff(auth.uid()));

DROP POLICY IF EXISTS "waitlist_manage_staff" ON public.event_waitlist;
CREATE POLICY "waitlist_manage_staff" ON public.event_waitlist FOR ALL TO authenticated
  USING (public.is_club_staff(auth.uid())) WITH CHECK (public.is_club_staff(auth.uid()));

-- Atomik Waitlist destekli toggle_event_rsvp RPC
CREATE OR REPLACE FUNCTION public.toggle_event_rsvp(p_event_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ev public.events%ROWTYPE;
  v_joined boolean;
  v_in_waitlist boolean;
  v_next uuid[];
  v_promoted_uid uuid;
  v_waitlist_count integer;
  v_pos integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Oturum açmanız gerekiyor.';
  END IF;

  SELECT * INTO v_ev FROM public.events WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Etkinlik bulunamadı.';
  END IF;

  v_joined := v_uid = ANY(COALESCE(v_ev.attendees, '{}'));
  SELECT EXISTS (SELECT 1 FROM public.event_waitlist WHERE event_id = p_event_id AND user_id = v_uid) INTO v_in_waitlist;

  IF v_joined THEN
    v_next := array_remove(COALESCE(v_ev.attendees, '{}'), v_uid);
    -- Yedek listede bekleyen ilk kişiyi otomatik asıl listeye yükselt (FIFO)
    SELECT user_id INTO v_promoted_uid
    FROM public.event_waitlist
    WHERE event_id = p_event_id
    ORDER BY joined_at ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED;

    IF v_promoted_uid IS NOT NULL THEN
      DELETE FROM public.event_waitlist WHERE event_id = p_event_id AND user_id = v_promoted_uid;
      IF NOT (v_promoted_uid = ANY(v_next)) THEN
        v_next := array_append(v_next, v_promoted_uid);
      END IF;
    END IF;

    UPDATE public.events SET attendees = v_next WHERE id = p_event_id;
    RETURN jsonb_build_object('event_id', p_event_id, 'status', 'cancelled', 'promoted_user_id', v_promoted_uid, 'attendee_count', COALESCE(array_length(v_next, 1), 0));
  ELSIF v_in_waitlist THEN
    DELETE FROM public.event_waitlist WHERE event_id = p_event_id AND user_id = v_uid;
    RETURN jsonb_build_object('event_id', p_event_id, 'status', 'waitlist_left');
  ELSE
    IF COALESCE(array_length(v_ev.attendees, 1), 0) < COALESCE(v_ev.capacity, 50) THEN
      v_next := array_append(COALESCE(v_ev.attendees, '{}'), v_uid);
      UPDATE public.events SET attendees = v_next WHERE id = p_event_id;
      RETURN jsonb_build_object('event_id', p_event_id, 'status', 'joined', 'attendee_count', COALESCE(array_length(v_next, 1), 0));
    ELSIF COALESCE(v_ev.waitlist_capacity, 0) > 0 THEN
      SELECT count(*) INTO v_waitlist_count FROM public.event_waitlist WHERE event_id = p_event_id;
      IF v_waitlist_count >= v_ev.waitlist_capacity THEN
        RAISE EXCEPTION 'Asıl ve yedek kontenjan tamamen dolu.';
      END IF;
      INSERT INTO public.event_waitlist (event_id, user_id) VALUES (p_event_id, v_uid) ON CONFLICT DO NOTHING;
      SELECT count(*) INTO v_pos FROM public.event_waitlist WHERE event_id = p_event_id AND joined_at <= now();
      RETURN jsonb_build_object('event_id', p_event_id, 'status', 'waitlisted', 'waitlist_position', v_pos);
    ELSE
      RAISE EXCEPTION 'Etkinlik kontenjanı dolu.';
    END IF;
  END IF;
END;
$$;

-- Üye Etkinlik Katılım İstatistikleri (Yalnızca Yetkili ve Üst Yönetim)
CREATE OR REPLACE FUNCTION public.get_member_attendance_stats()
RETURNS TABLE (
  user_id uuid,
  total_events bigint,
  qr_verified_events bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_club_staff(auth.uid()) THEN
    RAISE EXCEPTION 'Bu verileri yalnızca Yetkili ve Üst Yönetim görüntüleyebilir.';
  END IF;
  RETURN QUERY
  SELECT
    p.id AS user_id,
    (SELECT count(*) FROM public.events e WHERE p.id = ANY(COALESCE(e.attendees, '{}'))) AS total_events,
    (SELECT count(*) FROM public.event_waivers w WHERE w.user_id = p.id) AS qr_verified_events
  FROM public.profiles p;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_member_attendance_stats() TO authenticated;

-- 3.3 Etkinlik Geri Bildirim Formu (1-5 Yıldız + Artı/Eksi)
CREATE TABLE IF NOT EXISTS public.event_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  pros text NOT NULL DEFAULT '',
  cons text NOT NULL DEFAULT '',
  is_anonymous boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);

ALTER TABLE public.event_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ev_fb_select" ON public.event_feedback;
CREATE POLICY "ev_fb_select" ON public.event_feedback FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_staff(auth.uid()));

DROP POLICY IF EXISTS "ev_fb_insert_attendee" ON public.event_feedback;
CREATE POLICY "ev_fb_insert_attendee" ON public.event_feedback FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND auth.uid() = ANY(COALESCE(e.attendees, '{}')))
      OR EXISTS (SELECT 1 FROM public.event_waivers w WHERE w.event_id = event_feedback.event_id AND w.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "ev_fb_delete_leadership" ON public.event_feedback;
CREATE POLICY "ev_fb_delete_leadership" ON public.event_feedback FOR DELETE TO authenticated
  USING (public.is_club_leadership(auth.uid()));

-- Canlı Kulüp Anketleri
CREATE TABLE IF NOT EXISTS public.polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_closed boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  option_index integer NOT NULL CHECK (option_index >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (poll_id, user_id)
);

ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "polls_select" ON public.polls;
CREATE POLICY "polls_select" ON public.polls FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "polls_insert_staff" ON public.polls;
CREATE POLICY "polls_insert_staff" ON public.polls FOR INSERT TO authenticated WITH CHECK (public.is_club_staff(auth.uid()) AND created_by = auth.uid());
DROP POLICY IF EXISTS "polls_update_staff" ON public.polls;
CREATE POLICY "polls_update_staff" ON public.polls FOR UPDATE TO authenticated USING (public.is_club_staff(auth.uid())) WITH CHECK (public.is_club_staff(auth.uid()));
DROP POLICY IF EXISTS "polls_delete_leadership" ON public.polls;
CREATE POLICY "polls_delete_leadership" ON public.polls FOR DELETE TO authenticated USING (public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "poll_votes_select" ON public.poll_votes;
CREATE POLICY "poll_votes_select" ON public.poll_votes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "poll_votes_insert_own" ON public.poll_votes;
CREATE POLICY "poll_votes_insert_own" ON public.poll_votes FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.polls p WHERE p.id = poll_id AND NOT p.is_closed));
DROP POLICY IF EXISTS "poll_votes_update_own" ON public.poll_votes;
CREATE POLICY "poll_votes_update_own" ON public.poll_votes FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. YARIŞMA MİLESTONE, WİKİ, FİKİR PAZARI / MECHATHON & MEZUN (ALUMNİ) AĞI
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.competition_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_slug text NOT NULL DEFAULT 'a2-stardust',
  competition_name text NOT NULL,
  title text NOT NULL,
  stage text NOT NULL DEFAULT 'ÖTR',
  due_date date NOT NULL,
  assignee_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'submitted', 'approved')),
  doc_url text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.competition_milestones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "milestones_select" ON public.competition_milestones;
CREATE POLICY "milestones_select" ON public.competition_milestones FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "milestones_write_staff" ON public.competition_milestones;
CREATE POLICY "milestones_write_staff" ON public.competition_milestones FOR INSERT TO authenticated WITH CHECK (public.is_club_staff(auth.uid()));
DROP POLICY IF EXISTS "milestones_update_staff" ON public.competition_milestones;
CREATE POLICY "milestones_update_staff" ON public.competition_milestones FOR UPDATE TO authenticated USING (public.is_club_staff(auth.uid())) WITH CHECK (public.is_club_staff(auth.uid()));
DROP POLICY IF EXISTS "milestones_delete_leadership" ON public.competition_milestones;
CREATE POLICY "milestones_delete_leadership" ON public.competition_milestones FOR DELETE TO authenticated USING (public.is_club_leadership(auth.uid()));

-- Teknik Eğitim Kütüphanesi / Wiki
CREATE TABLE IF NOT EXISTS public.knowledge_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'Genel',
  team_slug text NOT NULL DEFAULT '',
  resource_type text NOT NULL DEFAULT 'doc' CHECK (resource_type IN ('doc', 'video', 'template', 'link')),
  summary text NOT NULL DEFAULT '',
  content_md text NOT NULL DEFAULT '',
  external_url text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  is_pinned boolean NOT NULL DEFAULT false,
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.knowledge_resources ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "wiki_select" ON public.knowledge_resources;
CREATE POLICY "wiki_select" ON public.knowledge_resources FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "wiki_insert_staff" ON public.knowledge_resources;
CREATE POLICY "wiki_insert_staff" ON public.knowledge_resources FOR INSERT TO authenticated WITH CHECK (public.is_club_staff(auth.uid()));
DROP POLICY IF EXISTS "wiki_update_staff" ON public.knowledge_resources;
CREATE POLICY "wiki_update_staff" ON public.knowledge_resources FOR UPDATE TO authenticated USING (public.is_club_staff(auth.uid())) WITH CHECK (public.is_club_staff(auth.uid()));
DROP POLICY IF EXISTS "wiki_delete_leadership" ON public.knowledge_resources;
CREATE POLICY "wiki_delete_leadership" ON public.knowledge_resources FOR DELETE TO authenticated USING (public.is_club_leadership(auth.uid()));

-- Proje Fikir Pazarı & MECHATHON
CREATE TABLE IF NOT EXISTS public.project_pitches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  track text NOT NULL DEFAULT 'MECHATHON',
  needed_roles text[] NOT NULL DEFAULT '{}',
  summary text NOT NULL DEFAULT '',
  is_mechathon boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_pitch_applicants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pitch_id uuid NOT NULL REFERENCES public.project_pitches(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_applied text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (pitch_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.mechathon_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pitch_id uuid NOT NULL REFERENCES public.project_pitches(id) ON DELETE CASCADE,
  judge_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  innovation integer NOT NULL CHECK (innovation BETWEEN 1 AND 10),
  feasibility integer NOT NULL CHECK (feasibility BETWEEN 1 AND 10),
  presentation integer NOT NULL CHECK (presentation BETWEEN 1 AND 10),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (pitch_id, judge_id)
);

ALTER TABLE public.project_pitches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_pitch_applicants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mechathon_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pitches_select" ON public.project_pitches;
CREATE POLICY "pitches_select" ON public.project_pitches FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "pitches_insert" ON public.project_pitches;
CREATE POLICY "pitches_insert" ON public.project_pitches FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS "pitches_manage" ON public.project_pitches;
CREATE POLICY "pitches_manage" ON public.project_pitches FOR ALL TO authenticated USING (author_id = auth.uid() OR public.is_club_leadership(auth.uid())) WITH CHECK (author_id = auth.uid() OR public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "pitch_apps_select" ON public.project_pitch_applicants;
CREATE POLICY "pitch_apps_select" ON public.project_pitch_applicants FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "pitch_apps_insert" ON public.project_pitch_applicants;
CREATE POLICY "pitch_apps_insert" ON public.project_pitch_applicants FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "pitch_apps_update" ON public.project_pitch_applicants;
CREATE POLICY "pitch_apps_update" ON public.project_pitch_applicants FOR UPDATE TO authenticated
  USING (public.is_club_leadership(auth.uid()) OR EXISTS (SELECT 1 FROM public.project_pitches pp WHERE pp.id = pitch_id AND pp.author_id = auth.uid()));

DROP POLICY IF EXISTS "mech_scores_select" ON public.mechathon_scores;
CREATE POLICY "mech_scores_select" ON public.mechathon_scores FOR SELECT TO authenticated USING (public.is_club_staff(auth.uid()));
DROP POLICY IF EXISTS "mech_scores_write" ON public.mechathon_scores;
CREATE POLICY "mech_scores_write" ON public.mechathon_scores FOR ALL TO authenticated USING (public.is_club_staff(auth.uid()) AND judge_id = auth.uid()) WITH CHECK (public.is_club_staff(auth.uid()) AND judge_id = auth.uid());

-- Mezunlar (Alumni) & Kariyer Panosu
CREATE TABLE IF NOT EXISTS public.career_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  post_type text NOT NULL DEFAULT 'internship' CHECK (post_type IN ('internship', 'job', 'advisory')),
  company text NOT NULL,
  title text NOT NULL,
  location text NOT NULL DEFAULT 'Manisa / Uzaktan',
  apply_url text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.career_posts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "career_select" ON public.career_posts;
CREATE POLICY "career_select" ON public.career_posts FOR SELECT TO authenticated
  USING (approved = true OR author_id = auth.uid() OR public.is_club_leadership(auth.uid()));
DROP POLICY IF EXISTS "career_insert" ON public.career_posts;
CREATE POLICY "career_insert" ON public.career_posts FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND (approved = false OR public.is_club_leadership(auth.uid())));
DROP POLICY IF EXISTS "career_leadership" ON public.career_posts;
CREATE POLICY "career_leadership" ON public.career_posts FOR UPDATE TO authenticated
  USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));
DROP POLICY IF EXISTS "career_delete" ON public.career_posts;
CREATE POLICY "career_delete" ON public.career_posts FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_club_leadership(auth.uid()));

-- ----------------------------------------------------------------------------
-- 5. SADECE ÜST YÖNETİM MODÜLLERİ & İLERİ GÜVENLİK / KVKK SELF-SERVİS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mentorship_pairs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mentee_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  focus_area text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  notes text NOT NULL DEFAULT '',
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.mentorship_pairs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "mentorship_leadership_only" ON public.mentorship_pairs;
CREATE POLICY "mentorship_leadership_only" ON public.mentorship_pairs FOR ALL TO authenticated
  USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));

CREATE TABLE IF NOT EXISTS public.handover_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term_name text NOT NULL,
  summary text NOT NULL DEFAULT '',
  active_sponsors jsonb NOT NULL DEFAULT '[]'::jsonb,
  official_docs jsonb NOT NULL DEFAULT '[]'::jsonb,
  passwords_checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes_for_next_term text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed')),
  created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  handed_over_to uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.handover_packages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "handover_leadership_only" ON public.handover_packages;
CREATE POLICY "handover_leadership_only" ON public.handover_packages FOR ALL TO authenticated
  USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));

-- KVKK Hesap Silme / Anonimleştirme Talepleri
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "del_req_select" ON public.account_deletion_requests;
CREATE POLICY "del_req_select" ON public.account_deletion_requests FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_leadership(auth.uid()));
DROP POLICY IF EXISTS "del_req_insert" ON public.account_deletion_requests;
CREATE POLICY "del_req_insert" ON public.account_deletion_requests FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending');
DROP POLICY IF EXISTS "del_req_update" ON public.account_deletion_requests;
CREATE POLICY "del_req_update" ON public.account_deletion_requests FOR UPDATE TO authenticated
  USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));

-- Rate Limiting & Güvenlik Anomali Uyarıları
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  action_key text NOT NULL,
  window_start timestamptz NOT NULL DEFAULT now(),
  hit_count integer NOT NULL DEFAULT 1,
  UNIQUE (user_id, action_key)
);

CREATE TABLE IF NOT EXISTS public.security_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  alert_type text NOT NULL,
  message text NOT NULL,
  actor_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sec_alerts_leadership_only" ON public.security_alerts;
CREATE POLICY "sec_alerts_leadership_only" ON public.security_alerts FOR ALL TO authenticated
  USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));

CREATE OR REPLACE FUNCTION public.check_rate_limit(p_action text, p_max_hits integer DEFAULT 20, p_window_seconds integer DEFAULT 60)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.rate_limits%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RETURN false; END IF;
  SELECT * INTO v_row FROM public.rate_limits WHERE user_id = v_uid AND action_key = p_action FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.rate_limits (user_id, action_key, window_start, hit_count) VALUES (v_uid, p_action, now(), 1);
    RETURN true;
  END IF;
  IF v_row.window_start < (now() - make_interval(secs => p_window_seconds)) THEN
    UPDATE public.rate_limits SET window_start = now(), hit_count = 1 WHERE id = v_row.id;
    RETURN true;
  ELSIF v_row.hit_count >= p_max_hits THEN
    INSERT INTO public.security_alerts (severity, alert_type, message, actor_id)
    VALUES ('medium', 'rate_limit', 'Kısa sürede aşırı işlem denemesi: ' || p_action, v_uid);
    RETURN false;
  ELSE
    UPDATE public.rate_limits SET hit_count = hit_count + 1 WHERE id = v_row.id;
    RETURN true;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO authenticated;

-- KVKK Veri Saklama Süresi Otomatik İmha Fonksiyonu (Yalnızca Üst Yönetim veya pg_cron)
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
  IF auth.uid() IS NOT NULL AND NOT public.is_club_leadership(auth.uid()) THEN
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

GRANT EXECUTE ON FUNCTION public.purge_expired_retention_data() TO authenticated;

-- Tablo, sekans ve fonksiyon izinleri (satır düzeyinde erişim RLS politikalarıyla korunur)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.event_waivers,
  public.club_teams,
  public.team_applications,
  public.workshop_sessions,
  public.workshop_reservations,
  public.workshop_keys,
  public.workshop_key_logs,
  public.workshop_machines,
  public.machine_certifications,
  public.machine_bookings,
  public.inventory_items,
  public.inventory_loans,
  public.workshop_issues,
  public.workshop_cleaning_roster,
  public.event_waitlist,
  public.event_feedback,
  public.polls,
  public.poll_votes,
  public.competition_milestones,
  public.knowledge_resources,
  public.project_pitches,
  public.project_pitch_applicants,
  public.mechathon_scores,
  public.career_posts,
  public.mentorship_pairs,
  public.handover_packages,
  public.account_deletion_requests,
  public.rate_limits,
  public.security_alerts
TO authenticated;
GRANT SELECT ON public.club_teams, public.site_settings TO anon;
GRANT SELECT ON public.public_profiles TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_workshop_access(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_club_staff(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_club_leadership(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_event_rsvp(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_member_attendance_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_certificate(text) TO anon, authenticated;

-- Sağ alt site tavsiye & yorum kutusu (ziyaretçi + üye + yönetim yanıtı)
CREATE TABLE IF NOT EXISTS public.site_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_name text NOT NULL DEFAULT 'Anonim Ziyaretçi',
  category text NOT NULL DEFAULT 'tavsiye' CHECK (category IN ('tavsiye', 'yorum', 'ozellik', 'hata')),
  message text NOT NULL CHECK (length(trim(message)) >= 5 AND length(message) <= 1000),
  is_public boolean NOT NULL DEFAULT true,
  admin_reply text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_site_feedback_created ON public.site_feedback (created_at DESC);
ALTER TABLE public.site_feedback ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "site_feedback_select" ON public.site_feedback;
CREATE POLICY "site_feedback_select" ON public.site_feedback FOR SELECT TO anon, authenticated USING (is_public = true OR (auth.uid() IS NOT NULL AND (user_id = auth.uid() OR public.is_club_leadership(auth.uid()))));
DROP POLICY IF EXISTS "site_feedback_insert" ON public.site_feedback;
CREATE POLICY "site_feedback_insert" ON public.site_feedback FOR INSERT TO anon, authenticated WITH CHECK (length(trim(message)) >= 5 AND length(message) <= 1000);
DROP POLICY IF EXISTS "site_feedback_update_lead" ON public.site_feedback;
CREATE POLICY "site_feedback_update_lead" ON public.site_feedback FOR UPDATE TO authenticated USING (public.is_club_leadership(auth.uid())) WITH CHECK (public.is_club_leadership(auth.uid()));
DROP POLICY IF EXISTS "site_feedback_delete" ON public.site_feedback;
CREATE POLICY "site_feedback_delete" ON public.site_feedback FOR DELETE TO authenticated USING (public.is_club_leadership(auth.uid()) OR user_id = auth.uid());
GRANT SELECT, INSERT ON public.site_feedback TO anon, authenticated;
GRANT UPDATE, DELETE ON public.site_feedback TO authenticated;

COMMIT;
