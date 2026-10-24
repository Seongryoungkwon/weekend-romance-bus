CREATE OR REPLACE FUNCTION public.apply_reward_code(p_reservation_number text, p_code text)
 RETURNS public.reservations
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_res public.reservations;
  v_code public.reward_codes;
  v_phone text;
  v_subtotal INTEGER;
  v_discount INTEGER;
BEGIN
  SELECT * INTO v_res FROM public.reservations
   WHERE reservation_number = p_reservation_number FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'RESERVATION_NOT_FOUND'; END IF;
  IF v_res.status = 'cancelled' THEN RAISE EXCEPTION 'RESERVATION_CANCELLED'; END IF;
  IF v_res.payment_status = 'paid' THEN RAISE EXCEPTION 'ALREADY_PAID'; END IF;
  IF v_res.discount_code <> '' THEN RAISE EXCEPTION 'DISCOUNT_ALREADY_APPLIED'; END IF;

  SELECT * INTO v_code FROM public.reward_codes
   WHERE code = upper(btrim(p_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'REWARD_CODE_NOT_FOUND'; END IF;

  v_phone := regexp_replace(coalesce(v_code.phone, ''), '[^0-9]', '', 'g');
  IF v_phone = '' OR NOT (
    v_phone = regexp_replace(coalesce(v_res.phone, ''), '[^0-9]', '', 'g') OR
    v_phone = regexp_replace(coalesce(v_res.traveler_phone, ''), '[^0-9]', '', 'g')
  ) THEN RAISE EXCEPTION 'REWARD_CODE_OWNER_MISMATCH'; END IF;

  IF v_code.used_at IS NOT NULL THEN RAISE EXCEPTION 'REWARD_CODE_USED'; END IF;
  IF v_code.expires_at < now() THEN RAISE EXCEPTION 'REWARD_CODE_EXPIRED'; END IF;

  v_subtotal := v_res.total_price + v_res.discount_amount;
  IF coalesce(v_code.discount_won, 0) > 0 THEN
    v_discount := LEAST(v_subtotal, v_code.discount_won);
  ELSE
    v_discount := LEAST(v_subtotal, round(v_subtotal * v_code.discount_percent / 100.0)::int);
  END IF;
  UPDATE public.reservations SET discount_code = v_code.code,
    discount_amount = v_discount, total_price = v_subtotal - v_discount
    WHERE id = v_res.id RETURNING * INTO v_res;
  RETURN v_res;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.apply_reward_code(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_reward_code(text, text) TO service_role;