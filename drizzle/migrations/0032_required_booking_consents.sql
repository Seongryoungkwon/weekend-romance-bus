ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS privacy_agreed_at timestamptz;

COMMENT ON COLUMN public.reservations.policy_agreed_at IS '이용약관 및 취소·환불 규정 동의 시각 (DB 시간)';
COMMENT ON COLUMN public.reservations.privacy_agreed_at IS '개인정보 수집·이용 동의 시각 (DB 시간)';

CREATE OR REPLACE FUNCTION public.create_reservation_with_consents(
  p_tour_id uuid, p_name text, p_phone text, p_headcount integer, p_boarding_point text, p_note text,
  p_marketing_consent boolean, p_seats integer[], p_age_group text, p_gender text, p_child_count integer,
  p_terms_agreed boolean, p_privacy_agreed boolean)
RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE v_res public.reservations;
BEGIN
  IF p_terms_agreed IS NOT TRUE OR p_privacy_agreed IS NOT TRUE THEN
    RAISE EXCEPTION 'REQUIRED_CONSENT_MISSING';
  END IF;
  v_res := public.create_reservation_full(p_tour_id, p_name, p_phone, p_headcount, p_boarding_point, p_note,
    p_marketing_consent, p_seats, p_age_group, p_gender, p_child_count);
  UPDATE public.reservations
     SET policy_agreed_at = now(), privacy_agreed_at = now()
   WHERE id = v_res.id
   RETURNING * INTO v_res;
  RETURN v_res;
END $function$;

REVOKE ALL ON FUNCTION public.create_reservation_with_consents(uuid, text, text, integer, text, text, boolean, integer[], text, text, integer, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_reservation_with_consents(uuid, text, text, integer, text, text, boolean, integer[], text, text, integer, boolean, boolean) TO service_role;