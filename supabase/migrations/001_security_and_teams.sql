-- ============================================================================
-- MCBÜ PİK — 001 Security Hardening & Technology Teams Migration
-- Kapsam:
--   1. PII & KVKK Koruması (event_waivers, profiles trigger/RLS, public_profiles)
--   2. Mesajlaşma RLS & Atomik RPC'ler (toggle_event_rsvp, toggle_announcement_like, verify_certificate)
--   3. Kulüp Teknoloji Takımları (club_teams, team_applications, member_teams, seed verileri)
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 0. YARDIMCI YETKİ FONKSİYONLARI (Admin, Başkan & Başkan Yardımcısı)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_club_leadership(p_uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = COALESCE(p_uid, auth.uid())
      AND (
        p.role_ids && ARRAY['role-admin', 'role-baskan', 'role-baskan-yardimcisi']::text[]
        OR EXISTS (
          SELECT 1
          FROM public.roles r
          WHERE r.id = ANY(p.role_ids)
            AND (
              r.full_access = true
              OR lower(r.name) IN ('admin', 'başkan', 'baskan', 'başkan yardımcısı', 'baskan yardimcisi')
            )
        )
      )
  );
$$;

-- Varsayılan Liderlik ve Takım Rollerini Ekle (Mevcut kayıtları bozmadan)
INSERT INTO public.roles (id, name, color, is_system, full_access, permissions)
VALUES
  ('role-baskan-yardimcisi', 'Başkan Yardımcısı', 'purple', true, true, ARRAY['manage_events','manage_announcements','manage_tasks','manage_members','manage_roles']),
  ('role-takim-kaptani', 'Takım Kaptanı', 'amber', false, false, ARRAY['manage_tasks','manage_announcements']),
  ('role-takim-yardimcisi', 'Takım Kaptan Yardımcısı', 'blue', false, false, ARRAY['manage_tasks']),
  ('role-vorion-kaptan', 'Vorion Robotics Kaptanı', 'blue', false, false, ARRAY['manage_tasks','manage_announcements']),
  ('role-a2-stardust-kaptan', 'A2 Stardust Kaptanı', 'purple', false, false, ARRAY['manage_tasks','manage_announcements']),
  ('role-uartek-kaptan', 'UARTEK Rover Kaptanı', 'green', false, false, ARRAY['manage_tasks','manage_announcements']),
  ('role-takim-uyesi', 'Takım Üyesi', 'green', false, false, ARRAY[]::text[])
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 1. PROFILES: member_teams, Privilege Escalation Koruması & handle_new_user
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS member_teams text[] NOT NULL DEFAULT '{}';

-- Standart kullanıcıların kendi role_ids veya status alanlarını değiştirmesini engelle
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
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- Yeni kayıt olan kullanıcı için auth.users AFTER INSERT trigger (her zaman role-member)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_require_approval boolean := false;
  v_student_no text;
  v_email text;
BEGIN
  SELECT COALESCE(require_approval, false) INTO v_require_approval
  FROM public.site_settings
  WHERE id = 1;

  v_student_no := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data->>'student_no'), ''),
    left(replace(NEW.id::text, '-', ''), 10)
  );
  v_email := lower(btrim(COALESCE(NEW.email, '')));

  INSERT INTO public.profiles (
    id,
    student_no,
    name,
    email,
    department,
    grade,
    team,
    role_ids,
    member_teams,
    status,
    email_verified,
    joined_at
  )
  VALUES (
    NEW.id,
    v_student_no,
    COALESCE(NULLIF(btrim(NEW.raw_user_meta_data->>'name'), ''), split_part(COALESCE(NULLIF(v_email, ''), 'Üye'), '@', 1)),
    v_email,
    COALESCE(NULLIF(btrim(NEW.raw_user_meta_data->>'department'), ''), 'Belirtilmedi'),
    COALESCE(btrim(NEW.raw_user_meta_data->>'grade'), ''),
    'Üye',
    ARRAY['role-member']::text[],
    '{}'::text[],
    CASE WHEN v_require_approval THEN 'pending' ELSE 'active' END,
    NEW.email_confirmed_at IS NOT NULL,
    CURRENT_DATE
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Maskelenmiş herkese açık üye görünümü (KVKK / PII koruması)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT
  p.id,
  p.name,
  p.department,
  p.grade,
  p.team,
  p.role_ids,
  p.member_teams,
  p.status,
  p.avatar_url,
  p.bio,
  p.cover_theme,
  p.instagram_handle,
  p.linkedin_url,
  p.github_url,
  p.skills,
  p.joined_at,
  CASE
    WHEN p.id = auth.uid() OR public.is_club_leadership(auth.uid()) THEN p.student_no
    WHEN length(COALESCE(p.student_no, '')) > 4 THEN left(p.student_no, 2) || repeat('*', GREATEST(length(p.student_no) - 4, 2)) || right(p.student_no, 2)
    ELSE '****'
  END AS student_no,
  CASE
    WHEN p.id = auth.uid() OR public.is_club_leadership(auth.uid()) THEN p.email
    WHEN position('@' in COALESCE(p.email, '')) > 2 THEN left(p.email, 2) || '***@' || split_part(p.email, '@', 2)
    ELSE '***'
  END AS email,
  CASE
    WHEN p.id = auth.uid() OR public.is_club_leadership(auth.uid()) THEN p.phone
    ELSE ''
  END AS phone
FROM public.profiles p;

GRANT SELECT ON public.public_profiles TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. EVENT WAIVERS (Gezi İmza & Acil Durum PII Koruması)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_waivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  emergency_name text NOT NULL DEFAULT '',
  emergency_phone text NOT NULL DEFAULT '',
  sig_data text NOT NULL DEFAULT '',
  returned_at timestamptz NULL,
  signed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_event_waivers_event_id ON public.event_waivers(event_id);
CREATE INDEX IF NOT EXISTS idx_event_waivers_user_id ON public.event_waivers(user_id);

ALTER TABLE public.event_waivers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "event_waivers_select_own_or_leadership" ON public.event_waivers;
CREATE POLICY "event_waivers_select_own_or_leadership"
  ON public.event_waivers
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "event_waivers_insert_own" ON public.event_waivers;
CREATE POLICY "event_waivers_insert_own"
  ON public.event_waivers
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "event_waivers_update_leadership" ON public.event_waivers;
CREATE POLICY "event_waivers_update_leadership"
  ON public.event_waivers
  FOR UPDATE
  TO authenticated
  USING (public.is_club_leadership(auth.uid()))
  WITH CHECK (public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "event_waivers_delete_leadership" ON public.event_waivers;
CREATE POLICY "event_waivers_delete_leadership"
  ON public.event_waivers
  FOR DELETE
  TO authenticated
  USING (public.is_club_leadership(auth.uid()));

-- ----------------------------------------------------------------------------
-- 3. MESAJLAŞMA RLS SERTLEŞTİRMESİ
-- ----------------------------------------------------------------------------
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "messages_select_secure" ON public.messages;
CREATE POLICY "messages_select_secure"
  ON public.messages
  FOR SELECT
  TO authenticated
  USING (
    -- Onaylanmamış fotoğrafı yalnızca gönderen veya yönetim görebilir
    (
      COALESCE(image_approved, true) = true
      OR sender_id = auth.uid()
      OR public.is_club_leadership(auth.uid())
    )
    AND (
      -- Genel kulüp sohbeti
      (recipient_id IS NULL AND group_id IS NULL)
      -- Birebir DM
      OR (recipient_id IS NOT NULL AND (sender_id = auth.uid() OR recipient_id = auth.uid()))
      -- Grup sohbeti
      OR (
        group_id IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.chat_groups cg
          WHERE cg.id = messages.group_id
            AND (auth.uid() = ANY(cg.member_ids) OR cg.created_by = auth.uid() OR public.is_club_leadership(auth.uid()))
        )
      )
    )
  );

DROP POLICY IF EXISTS "messages_insert_own" ON public.messages;
CREATE POLICY "messages_insert_own"
  ON public.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND (
      group_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.chat_groups cg
        WHERE cg.id = messages.group_id
          AND (auth.uid() = ANY(cg.member_ids) OR cg.created_by = auth.uid() OR public.is_club_leadership(auth.uid()))
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 4. ATOMİK RPC'LER & SERTİFİKA DOĞRULAMA
-- ----------------------------------------------------------------------------
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS checkin_secret text NOT NULL DEFAULT encode(gen_random_bytes(12), 'hex');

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
  v_next uuid[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Oturum açmanız gerekiyor.';
  END IF;

  SELECT * INTO v_ev FROM public.events WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Etkinlik bulunamadı.';
  END IF;

  v_joined := v_uid = ANY(COALESCE(v_ev.attendees, '{}'));

  IF v_joined THEN
    v_next := array_remove(COALESCE(v_ev.attendees, '{}'), v_uid);
  ELSE
    IF COALESCE(array_length(v_ev.attendees, 1), 0) >= COALESCE(v_ev.capacity, 50) THEN
      RAISE EXCEPTION 'Etkinlik kontenjanı dolu.';
    END IF;
    v_next := array_append(COALESCE(v_ev.attendees, '{}'), v_uid);
  END IF;

  UPDATE public.events SET attendees = v_next WHERE id = p_event_id;

  RETURN jsonb_build_object(
    'event_id', p_event_id,
    'joined', NOT v_joined,
    'attendee_count', COALESCE(array_length(v_next, 1), 0)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_announcement_like(p_ann_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_likes uuid[];
  v_liked boolean;
  v_next uuid[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Oturum açmanız gerekiyor.';
  END IF;

  SELECT COALESCE(likes, '{}') INTO v_likes
  FROM public.announcements
  WHERE id = p_ann_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Duyuru bulunamadı.';
  END IF;

  v_liked := v_uid = ANY(v_likes);
  v_next := CASE WHEN v_liked THEN array_remove(v_likes, v_uid) ELSE array_append(v_likes, v_uid) END;

  UPDATE public.announcements SET likes = v_next WHERE id = p_ann_id;

  RETURN jsonb_build_object(
    'announcement_id', p_ann_id,
    'liked', NOT v_liked,
    'like_count', COALESCE(array_length(v_next, 1), 0)
  );
END;
$$;

-- Herkese açık Katılım Belgesi doğrulama RPC'si (?dogrula=ETK-<YIL>-<evPrefix>-<userPrefix> veya eski PIK-<evPrefix>-<userPrefix>)
CREATE OR REPLACE FUNCTION public.verify_certificate(p_cert_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean text := upper(trim(COALESCE(p_cert_code, '')));
  v_parts text[];
  v_ev_prefix text;
  v_user_prefix text;
  v_ev record;
  v_prof record;
  v_has_waiver boolean := false;
BEGIN
  v_parts := string_to_array(v_clean, '-');
  IF array_length(v_parts, 1) >= 4 AND v_parts[1] = 'ETK' THEN
    v_ev_prefix := lower(v_parts[3]);
    v_user_prefix := lower(v_parts[4]);
  ELSIF array_length(v_parts, 1) >= 3 AND v_parts[1] = 'PIK' THEN
    v_ev_prefix := lower(v_parts[2]);
    v_user_prefix := lower(v_parts[3]);
  ELSE
    RETURN jsonb_build_object('valid', false, 'reason', 'Geçersiz katılım belgesi seri numarası formatı.');
  END IF;

  SELECT id, title, category, event_date, location, attendees
  INTO v_ev
  FROM public.events
  WHERE replace(id::text, '-', '') LIKE v_ev_prefix || '%'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Seri numarası ile eşleşen etkinlik bulunamadı.');
  END IF;

  SELECT id, name, department
  INTO v_prof
  FROM public.profiles
  WHERE replace(id::text, '-', '') LIKE v_user_prefix || '%'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Seri numarası ile eşleşen katılımcı bulunamadı.');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.event_waivers ew WHERE ew.event_id = v_ev.id AND ew.user_id = v_prof.id
  ) INTO v_has_waiver;

  IF NOT (v_prof.id = ANY(COALESCE(v_ev.attendees, '{}')) OR v_has_waiver) THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Bu üyenin ilgili etkinlikte katılım kaydı bulunmuyor.');
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'cert_code', v_clean,
    'member_name', v_prof.name,
    'department', v_prof.department,
    'event_title', v_ev.title,
    'event_category', v_ev.category,
    'event_date', v_ev.event_date,
    'event_location', v_ev.location,
    'qr_verified', v_has_waiver
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.toggle_event_rsvp(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_announcement_like(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_certificate(text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. KULÜP TEKNOLOJİ TAKIMLARI (club_teams & team_applications)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.club_teams (
  id text PRIMARY KEY,
  name text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Teknoloji Takımı',
  description text NOT NULL DEFAULT '',
  competitions text[] NOT NULL DEFAULT '{}',
  subteams jsonb NOT NULL DEFAULT '[]'::jsonb,
  tech_specs jsonb NOT NULL DEFAULT '[]'::jsonb,
  sponsorship_needs text[] NOT NULL DEFAULT '{}',
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  captain_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  accent_color text NOT NULL DEFAULT 'blue',
  recruiting_open boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.club_teams ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_teams_public_read" ON public.club_teams;
CREATE POLICY "club_teams_public_read"
  ON public.club_teams
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "club_teams_manage_leadership_or_captain" ON public.club_teams;
CREATE POLICY "club_teams_manage_leadership_or_captain"
  ON public.club_teams
  FOR ALL
  TO authenticated
  USING (public.is_club_leadership(auth.uid()) OR captain_id = auth.uid())
  WITH CHECK (public.is_club_leadership(auth.uid()) OR captain_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.team_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id text NOT NULL REFERENCES public.club_teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subteam text NOT NULL DEFAULT '',
  experience_note text NOT NULL DEFAULT '',
  portfolio_url text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'interview', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_team_applications_team_id ON public.team_applications(team_id);
CREATE INDEX IF NOT EXISTS idx_team_applications_user_id ON public.team_applications(user_id);

ALTER TABLE public.team_applications ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_team_captain(p_team_id text, p_uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.club_teams ct
    WHERE ct.id = p_team_id AND ct.captain_id = COALESCE(p_uid, auth.uid())
  ) OR EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = COALESCE(p_uid, auth.uid())
      AND (
        (p_team_id = 'vorion-robotics' AND p.role_ids && ARRAY['role-vorion-kaptan', 'role-takim-kaptani']::text[])
        OR (p_team_id = 'a2-stardust' AND p.role_ids && ARRAY['role-a2-stardust-kaptan', 'role-takim-kaptani']::text[])
        OR (p_team_id = 'uartek-rover' AND p.role_ids && ARRAY['role-uartek-kaptan', 'role-takim-kaptani']::text[])
      )
  );
$$;

DROP POLICY IF EXISTS "team_applications_select" ON public.team_applications;
CREATE POLICY "team_applications_select"
  ON public.team_applications
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_club_leadership(auth.uid())
    OR public.is_team_captain(team_id, auth.uid())
  );

DROP POLICY IF EXISTS "team_applications_insert_own" ON public.team_applications;
CREATE POLICY "team_applications_insert_own"
  ON public.team_applications
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS "team_applications_update_manage" ON public.team_applications;
CREATE POLICY "team_applications_update_manage"
  ON public.team_applications
  FOR UPDATE
  TO authenticated
  USING (public.is_club_leadership(auth.uid()) OR public.is_team_captain(team_id, auth.uid()))
  WITH CHECK (public.is_club_leadership(auth.uid()) OR public.is_team_captain(team_id, auth.uid()));

DROP POLICY IF EXISTS "team_applications_delete_own_or_manage" ON public.team_applications;
CREATE POLICY "team_applications_delete_own_or_manage"
  ON public.team_applications
  FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_club_leadership(auth.uid())
    OR public.is_team_captain(team_id, auth.uid())
  );

-- Başvuru kabul edildiğinde üyenin member_teams listesine takımı otomatik ekle
CREATE OR REPLACE FUNCTION public.sync_member_teams_on_accept()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'accepted' AND (OLD.status IS DISTINCT FROM 'accepted') THEN
    UPDATE public.profiles
    SET member_teams = CASE
      WHEN NEW.team_id = ANY(COALESCE(member_teams, '{}')) THEN member_teams
      ELSE array_append(COALESCE(member_teams, '{}'), NEW.team_id)
    END
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_member_teams_on_accept ON public.team_applications;
CREATE TRIGGER trg_sync_member_teams_on_accept
  AFTER UPDATE ON public.team_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_member_teams_on_accept();

-- ----------------------------------------------------------------------------
-- 6. VARSAYILAN KULÜP TEKNOLOJİ TAKIMLARI SEED VERİLERİ
-- ----------------------------------------------------------------------------
INSERT INTO public.club_teams (
  id, name, tagline, category, description, competitions, subteams, tech_specs, sponsorship_needs, social_links, accent_color, recruiting_open
)
VALUES
  (
    'vorion-robotics',
    'Vorion Robotics',
    'TEKNOFEST İHA Yarışması, Otonom Hava Araçları & Teknik Eğitim Takımı',
    'İHA, Robotik & Gömülü Sistemler',
    'TEKNOFEST Uluslararası İnsansız Hava Araçları (İHA) Yarışması hedefiyle özgün İHA prototipleri geliştiren; mekanik tasarım, aviyonik, uçuş kontrol ve otonom görev yazılımlarını kendi bünyesinde üreten teknoloji takımı. İlk İHA prototiplerini tamamlayarak test ve paylaşım aşamasına geçen ekip, aynı zamanda üyelerine AutoCAD, SolidWorks, Arduino ve Altium Designer (PCB) eğitimleri sunar.',
    ARRAY['TEKNOFEST Uluslararası İHA', 'Otonom Uçuş & Görev Yükü', 'Ulusal Robot Yarışmaları'],
    '[
      {"name":"Mekanik & Gövde Tasarımı","focus":"SolidWorks & AutoCAD ile İHA gövde, kanat/şasi ve mekanik prototip üretimi"},
      {"name":"Aviyonik, Elektronik & PCB","focus":"Uçuş kontrolcü entegrasyonu, güç dağıtımı, telemetri ve Altium Designer ile PCB tasarımı"},
      {"name":"Otonom & Gömülü Yazılım","focus":"Otonom uçuş görevleri, görüntü işleme, yer kontrol istasyonu ve Arduino/C++ kontrol algoritmaları"},
      {"name":"Sponsorluk & Organizasyon","focus":"TEKNOFEST İHA süreç yönetimi, malzeme tedariki ve teknik eğitim programları"}
    ]'::jsonb,
    '[
      {"label":"Hedef Yarışma","value":"TEKNOFEST Uluslararası İnsansız Hava Araçları (İHA) Yarışması"},
      {"label":"Proje Durumu","value":"İHA prototipleri üretildi — test ve görsel/video paylaşımları yakında!"},
      {"label":"Eğitim Programları","value":"AutoCAD, SolidWorks, Arduino, Altium Designer (PCB)"},
      {"label":"Odak Alanı","value":"İHA gövde & prototipleme, otonom uçuş, aviyonik ve uygulamalı eğitim"}
    ]'::jsonb,
    ARRAY['Fırçasız İHA motorları, ESC ve pervane setleri', 'Uçuş kontrol kartı (Pixhawk/Cube), GPS ve telemetri modülleri', 'LiPo batarya, şarj cihazları ve karbon/kompozit gövde malzemeleri', 'PCB üretim, SMD komponent ve 3D yazıcı filament desteği'],
    '{}'::jsonb,
    'blue',
    true
  ),
  (
    'a2-stardust',
    'A2 Stardust',
    'Stardust Roket Takımı • Yerli ve Milli Yüksek İrtifa Havacılık Teknolojileri (2023)',
    'Havacılık & Uzay',
    '2023 yılında Manisa Celal Bayar Üniversitesi bünyesinde kurulan Stardust Roket Takımı; teorik mühendislik bilgisini saha tecrübesiyle birleştirerek TEKNOFEST A2 Orta İrtifa Roket Yarışması için yerli suborbital roket sistemleri, çift yedekli aviyonik ve otonom kurtarma çözümleri geliştirir. Ekip ayrıca GREENTECH (COP31) başarı sertifikalı sürdürülebilir teknoloji projeleri yürütmektedir.',
    ARRAY['TEKNOFEST A2 Orta İrtifa Roket', 'GREENTECH (COP31)', '2000m İleri Düzey Roket'],
    '[
      {"name":"Yönetim ve Sistem Entegrasyonu","focus":"Proje yönetimi, şartname kontrolü, koordinasyon ve 3D CAD montaj entegrasyonu"},
      {"name":"Aerodinamik ve Mekanik Tasarım","focus":"Gövde kompozit sarımı, OpenRocket & ANSYS analizleri, motor kundağı ve burun konisi"},
      {"name":"Aviyonik ve Gömülü Yazılım","focus":"STM32/ATmega2560 özgün PCB, Kalman Filtresi ve E32 LoRa telemetri entegrasyonu"},
      {"name":"Kurtarma ve Piroteknik Sistemler","focus":"2 aşamalı kara barut ateşleme, paraşüt boyutlandırma ve şok kordonu testleri"},
      {"name":"Sosyal Medya ve Tanıtım","focus":"Sosyal medya yönetimi, içerik/görsel üretimi ve takım tanıtımı"}
    ]'::jsonb,
    '[
      {"label":"Apollonia / A2 Roket","value":"2745 mm boy • 140 mm çap • 27.132 g kalkış / 18.783 g kuru • Cesaroni 8429-M2020"},
      {"label":"Uçuş & Görev Yükü","value":"3028 m apogee • 272 m/s (0,81 Mach) • 4000 g yük (BF350-3AA & HX711)"},
      {"label":"Aviyonik & Telemetri","value":"STM32/ATmega2560 PCB, BMP390/BMI088 + Kalman, RRC3 yedek, LoRa 433/868 MHz (5+ km)"},
      {"label":"Kurtarma Sistemi","value":"2 aşamalı kara barut; 90 cm Marş, 300 cm Ana ve 120 cm Bağımsız Uydu Paraşütü"}
    ]'::jsonb,
    ARRAY['Fiberglas ve epoksi (kompozit gövde üretimi)', 'Alüminyum levha (mekanik parçalar)', 'Aviyonik sensörler & telemetri bileşenleri', 'Çok katmanlı PCB üretimi ve dizgi'],
    '{"website":"https://stardustroket.com.tr","instagram":"https://instagram.com/STARDUST_ROKET"}'::jsonb,
    'purple',
    true
  ),
  (
    'uartek-rover',
    'UARTEK Rover Team',
    'ERC, ARC & TEKNOFEST Gezegen Keşif Aracı (Planetary Rover) Takımı',
    'Uzay Robotik & Astrobiyoloji',
    'European Rover Challenge (ERC), Anatolian Rover Challenge (ARC) ve TEKNOFEST standartlarında engebeli arazi gezegen keşif aracı (planetary rover) geliştiren disiplinlerarası uzay robotiği takımı. Astrobiyoloji bilim görevinde nükleik asit ve organik analizler, toprakta NPK (azot-fosfor-potasyum) ölçümü ve basınç/sıcaklık/nem atmosferik izleme gerçekleştirir.',
    ARRAY['European Rover Challenge (ERC)', 'Anatolian Rover Challenge (ARC)', 'TEKNOFEST'],
    '[
      {"name":"Mekanik (Şasi & Robotik Kol)","focus":"Engebeli arazi süspansiyon şasisi ve çok eksenli robotik kol (manipülatör)"},
      {"name":"Elektronik & Güç Sistemleri","focus":"Batarya yönetim sistemi (BMS), güç dağıtımı ve motor kontrol kartları"},
      {"name":"Otonom Yazılım & Yer İstasyonu","focus":"Otonom sürüş, navigasyon, görüntü işleme ve yer kontrol istasyonu"},
      {"name":"Bilim (Astrobiyoloji & Toprak Analizi)","focus":"Nükleik asit/mikrobiyal analiz, toprakta NPK sensörleri ve atmosferik ölçüm"},
      {"name":"Organizasyon & Sponsorluk","focus":"Uluslararası yarışma başvuruları, kurumsal iş birlikleri ve bütçe yönetimi"}
    ]'::jsonb,
    '[
      {"label":"Mobilite & Kol","value":"Engebeli arazi şasi/süspansiyon + robotik kol (manipülatör)"},
      {"label":"Otonom Sürüş","value":"Otonom navigasyon, engel aşma ve yer istasyonu telemetri"},
      {"label":"Astrobiyoloji Bilim","value":"Nükleik asit & mikrobiyal analiz + toprakta NPK (Azot-Fosfor-Potasyum) ölçümü"},
      {"label":"Atmosferik İzleme","value":"Basınç, sıcaklık ve nem sensör dizisi ile hava/ortam izleme"}
    ]'::jsonb,
    ARRAY['Yüksek torklu tekerlek/eklem aktüatörleri', 'LiDAR, stereo kamera ve NVIDIA/SBC işlem kartları', 'NPK toprak & atmosferik bilim sensörleri', 'Karbon fiber / alüminyum profil ve uluslararası yarışma lojistiği'],
    '{"instagram":"https://instagram.com/uartekrover","youtube":"https://www.youtube.com/@uartekrover"}'::jsonb,
    'green',
    true
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  tagline = EXCLUDED.tagline,
  category = EXCLUDED.category,
  description = EXCLUDED.description,
  competitions = EXCLUDED.competitions,
  subteams = EXCLUDED.subteams,
  tech_specs = EXCLUDED.tech_specs,
  sponsorship_needs = EXCLUDED.sponsorship_needs,
  social_links = EXCLUDED.social_links,
  accent_color = EXCLUDED.accent_color;

COMMIT;
