-- ============================================================================
-- MCBÜ PİK — 006 Explicit KVKK Consent Recording in handle_new_user()
-- ============================================================================

BEGIN;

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
  v_kvkk_at timestamptz;
BEGIN
  SELECT COALESCE(require_approval, false) INTO v_require_approval
  FROM public.site_settings
  WHERE id = 1;

  v_student_no := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data->>'student_no'), ''),
    left(replace(NEW.id::text, '-', ''), 10)
  );
  v_email := lower(btrim(COALESCE(NEW.email, '')));

  BEGIN
    v_kvkk_at := NULLIF(btrim(NEW.raw_user_meta_data->>'kvkk_accepted_at'), '')::timestamptz;
  EXCEPTION WHEN OTHERS THEN
    v_kvkk_at := NULL;
  END;

  IF v_kvkk_at IS NULL AND COALESCE((NEW.raw_user_meta_data->>'kvkk_accepted')::boolean, false) THEN
    v_kvkk_at := now();
  END IF;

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
    joined_at,
    kvkk_accepted_at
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
    CURRENT_DATE,
    COALESCE(v_kvkk_at, now())
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

COMMIT;
