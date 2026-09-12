ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS is_social BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS age_group TEXT NOT NULL DEFAULT '';
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS gender TEXT NOT NULL DEFAULT '';

-- 소셜투어 참가자 구성 집계. 개인정보 추론을 막기 위해 5명 미만이면 통계를 반환하지 않습니다.
CREATE OR REPLACE FUNCTION public.social_tour_stats(p_tour_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_people INTEGER := 0;
  v_ages jsonb;
  v_male INTEGER := 0;
  v_female INTEGER := 0;
  v_na INTEGER := 0;
  v_is_social BOOLEAN := false;
BEGIN
  SELECT is_social INTO v_is_social FROM public.tours WHERE id = p_tour_id;
  IF NOT coalesce(v_is_social, false) THEN
    RETURN jsonb_build_object('social', false, 'ready', false, 'people', 0);
  END IF;

  SELECT coalesce(sum(headcount), 0) INTO v_people
    FROM public.reservations
   WHERE tour_id = p_tour_id AND status <> 'cancelled';

  IF v_people < 5 THEN
    RETURN jsonb_build_object('social', true, 'ready', false, 'people', v_people);
  END IF;

  SELECT coalesce(jsonb_object_agg(age_group, cnt), '{}'::jsonb) INTO v_ages
    FROM (
      SELECT age_group, count(*)::int AS cnt
        FROM public.reservations
       WHERE tour_id = p_tour_id AND status <> 'cancelled' AND age_group <> ''
       GROUP BY age_group
    ) a;

  SELECT
    count(*) FILTER (WHERE gender = 'male'),
    count(*) FILTER (WHERE gender = 'female'),
    count(*) FILTER (WHERE gender = 'na' OR gender = '')
  INTO v_male, v_female, v_na
    FROM public.reservations
   WHERE tour_id = p_tour_id AND status <> 'cancelled';

  RETURN jsonb_build_object(
    'social', true,
    'ready', true,
    'people', v_people,
    'ages', v_ages,
    'male', v_male,
    'female', v_female,
    'unknown', v_na
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.social_tour_stats(uuid) TO anon, authenticated, service_role;
