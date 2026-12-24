-- ============================================================================
-- MCBÜ PİK Portalı v4.0 — Canlı Takım Galerisi, Sponsorluk CRM,
-- Kütüphane PDF & İlerleme, Filament Stok & Baskı Kuyruğu, Web Push (VAPID)
-- ============================================================================

BEGIN;

-- 1. TAKIM YÖNETİM YETKİSİ YARDIMCI FONKSİYONU
CREATE OR REPLACE FUNCTION public.can_manage_team_slug(p_team_id text, p_uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    public.is_club_leadership(p_uid)
    OR EXISTS (
      SELECT 1 FROM public.club_teams ct
      WHERE ct.id = p_team_id AND ct.captain_id = p_uid
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = p_uid AND (
        (p_team_id = 'vorion-robotics' AND 'role-vorion-kaptan' = ANY(p.role_ids))
        OR (p_team_id = 'a2-stardust' AND 'role-a2-stardust-kaptan' = ANY(p.role_ids))
        OR (p_team_id = 'uartek-rover' AND 'role-uartek-kaptan' = ANY(p.role_ids))
        OR ('role-takim-kaptani' = ANY(p.role_ids) AND p_team_id = ANY(COALESCE(p.member_teams, '{}')))
      )
    ),
    false
  );
$$;

-- 2. TAKIM KAPTANLARI İÇİN CANLI GALERİ YÜKLEME TABLOSU
CREATE TABLE IF NOT EXISTS public.team_gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id text NOT NULL,
  image_url text NOT NULL,
  caption text NOT NULL DEFAULT '',
  uploaded_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_team_gallery_team ON public.team_gallery_photos (team_id, created_at DESC);

ALTER TABLE public.team_gallery_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "team_gallery_select" ON public.team_gallery_photos;
CREATE POLICY "team_gallery_select" ON public.team_gallery_photos
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "team_gallery_insert" ON public.team_gallery_photos;
CREATE POLICY "team_gallery_insert" ON public.team_gallery_photos
  FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_team_slug(team_id, auth.uid()));

DROP POLICY IF EXISTS "team_gallery_update" ON public.team_gallery_photos;
CREATE POLICY "team_gallery_update" ON public.team_gallery_photos
  FOR UPDATE TO authenticated
  USING (public.can_manage_team_slug(team_id, auth.uid()))
  WITH CHECK (public.can_manage_team_slug(team_id, auth.uid()));

DROP POLICY IF EXISTS "team_gallery_delete" ON public.team_gallery_photos;
CREATE POLICY "team_gallery_delete" ON public.team_gallery_photos
  FOR DELETE TO authenticated
  USING (public.can_manage_team_slug(team_id, auth.uid()));

-- 3. KURUMSAL SPONSORLUK & TEKLİF MODÜLÜ (CRM)
CREATE TABLE IF NOT EXISTS public.sponsorship_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL CHECK (length(trim(company_name)) >= 2),
  contact_name text NOT NULL CHECK (length(trim(contact_name)) >= 2),
  contact_email text NOT NULL CHECK (length(trim(contact_email)) >= 5),
  contact_phone text NOT NULL DEFAULT '',
  support_type text NOT NULL DEFAULT 'malzeme' CHECK (support_type IN ('nakdi', 'malzeme', 'egitim', 'karma')),
  target_team text NOT NULL DEFAULT 'Genel Kulüp',
  offer_details text NOT NULL CHECK (length(trim(offer_details)) >= 5),
  estimated_value text NOT NULL DEFAULT '',
  stage text NOT NULL DEFAULT 'ilk_temas' CHECK (stage IN ('ilk_temas', 'gorusme', 'onaylandi', 'reddedildi')),
  internal_notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sponsorship_stage ON public.sponsorship_offers (stage, created_at DESC);

ALTER TABLE public.sponsorship_offers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sponsorship_insert_public" ON public.sponsorship_offers;
CREATE POLICY "sponsorship_insert_public" ON public.sponsorship_offers
  FOR INSERT TO anon, authenticated
  WITH CHECK (length(trim(company_name)) >= 2 AND length(trim(offer_details)) >= 5);

DROP POLICY IF EXISTS "sponsorship_select_lead" ON public.sponsorship_offers;
CREATE POLICY "sponsorship_select_lead" ON public.sponsorship_offers
  FOR SELECT TO authenticated
  USING (public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "sponsorship_update_lead" ON public.sponsorship_offers;
CREATE POLICY "sponsorship_update_lead" ON public.sponsorship_offers
  FOR UPDATE TO authenticated
  USING (public.is_club_leadership(auth.uid()))
  WITH CHECK (public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "sponsorship_delete_lead" ON public.sponsorship_offers;
CREATE POLICY "sponsorship_delete_lead" ON public.sponsorship_offers
  FOR DELETE TO authenticated
  USING (public.is_club_leadership(auth.uid()));

-- 4. KÜTÜPHANE FAVORİ & TAMAMLADIM İLERLEME TAKİBİ
CREATE TABLE IF NOT EXISTS public.knowledge_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id uuid NOT NULL REFERENCES public.knowledge_resources(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_favorite boolean NOT NULL DEFAULT false,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (resource_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_knowledge_progress_user ON public.knowledge_progress (user_id);

ALTER TABLE public.knowledge_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "kp_select" ON public.knowledge_progress;
CREATE POLICY "kp_select" ON public.knowledge_progress
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "kp_insert" ON public.knowledge_progress;
CREATE POLICY "kp_insert" ON public.knowledge_progress
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "kp_update" ON public.knowledge_progress;
CREATE POLICY "kp_update" ON public.knowledge_progress
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "kp_delete" ON public.knowledge_progress;
CREATE POLICY "kp_delete" ON public.knowledge_progress
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- 5. GERÇEK MOBİL WEB PUSH ABONELİKLERİ (VAPID)
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS vapid_public_key text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth_key text NOT NULL,
  user_agent text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_push_subs_user ON public.push_subscriptions (user_id);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "push_subs_select" ON public.push_subscriptions;
CREATE POLICY "push_subs_select" ON public.push_subscriptions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_leadership(auth.uid()));

DROP POLICY IF EXISTS "push_subs_insert" ON public.push_subscriptions;
CREATE POLICY "push_subs_insert" ON public.push_subscriptions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "push_subs_delete" ON public.push_subscriptions;
CREATE POLICY "push_subs_delete" ON public.push_subscriptions
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.is_club_leadership(auth.uid()));

-- 6. ENDER 3 V2 NEO FİLAMENT MAKARA STOĞU & OTOMATİK DÜŞÜM
CREATE TABLE IF NOT EXISTS public.filament_spools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  material text NOT NULL DEFAULT 'PLA+',
  color text NOT NULL DEFAULT 'Siyah',
  initial_grams integer NOT NULL DEFAULT 1000 CHECK (initial_grams > 0),
  remaining_grams integer NOT NULL DEFAULT 1000 CHECK (remaining_grams >= 0),
  cost_per_kg numeric(8,2) NOT NULL DEFAULT 650.00,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'empty', 'archived')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.filament_spools (name, material, color, initial_grams, remaining_grams, cost_per_kg, status)
VALUES
  ('PLA+ Siyah Makara #1', 'PLA+', 'Siyah', 1000, 1000, 650.00, 'active'),
  ('PETG Kobalt Mavi Makara #1', 'PETG', 'Kobalt Mavi', 1000, 1000, 720.00, 'active')
ON CONFLICT (name) DO NOTHING;

ALTER TABLE public.machine_bookings
  ADD COLUMN IF NOT EXISTS spool_id uuid NULL REFERENCES public.filament_spools(id) ON DELETE SET NULL;

ALTER TABLE public.filament_spools ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "spools_select_ws" ON public.filament_spools;
CREATE POLICY "spools_select_ws" ON public.filament_spools
  FOR SELECT TO authenticated
  USING (public.has_workshop_access(auth.uid()));

DROP POLICY IF EXISTS "spools_manage_lead" ON public.filament_spools;
CREATE POLICY "spools_manage_lead" ON public.filament_spools
  FOR ALL TO authenticated
  USING (public.is_club_leadership(auth.uid()))
  WITH CHECK (public.is_club_leadership(auth.uid()));

CREATE OR REPLACE FUNCTION public.deduct_filament_on_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_grams integer := GREATEST(0, COALESCE(NEW.estimated_grams, 0));
  v_rem integer;
BEGIN
  IF NEW.spool_id IS NOT NULL AND v_grams > 0 THEN
    UPDATE public.filament_spools
    SET remaining_grams = GREATEST(0, remaining_grams - v_grams),
        status = CASE WHEN remaining_grams - v_grams <= 0 THEN 'empty' ELSE status END,
        updated_at = now()
    WHERE id = NEW.spool_id
    RETURNING remaining_grams INTO v_rem;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_deduct_filament_on_booking ON public.machine_bookings;
CREATE TRIGGER trg_deduct_filament_on_booking
  AFTER INSERT ON public.machine_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.deduct_filament_on_booking();

-- 7. VORION ROBOTICS INSTAGRAM LİNKİ
UPDATE public.club_teams
SET social_links = jsonb_set(COALESCE(social_links, '{}'::jsonb), '{instagram}', '"https://www.instagram.com/vorionrobotics/"'::jsonb)
WHERE id = 'vorion-robotics';

-- 8. TABLO VE FONKSİYON İZİNLERİ (RLS İLE KORUNUR)
GRANT SELECT ON public.team_gallery_photos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.team_gallery_photos TO authenticated;

GRANT INSERT ON public.sponsorship_offers TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.sponsorship_offers TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.knowledge_progress TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.push_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.filament_spools TO authenticated;

GRANT EXECUTE ON FUNCTION public.can_manage_team_slug(text, uuid) TO authenticated;

COMMIT;
