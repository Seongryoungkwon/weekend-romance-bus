-- 1) 추측하기 어려운 초대 코드 (암호학적 난수 12자, 약 59비트)
CREATE OR REPLACE FUNCTION public.generate_referral_code()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  alphabet CONSTANT TEXT := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_bytes bytea;
  v_code TEXT;
  i int;
BEGIN
  LOOP
    v_bytes := extensions.gen_random_bytes(12);
    v_code := 'NBFRIEND';
    FOR i IN 0..11 LOOP
      v_code := v_code || substr(alphabet, (get_byte(v_bytes, i) % length(alphabet)) + 1, 1);
    END LOOP;
    IF NOT EXISTS (SELECT 1 FROM public.referral_links WHERE code = v_code) THEN
      RETURN v_code;
    END IF;
  END LOOP;
END;
$function$;

REVOKE ALL ON FUNCTION public.generate_referral_code() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_referral_code() TO service_role;

CREATE OR REPLACE FUNCTION public.get_or_create_referral_code(p_phone text, p_name text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_code TEXT;
BEGIN
  p_phone := public.normalize_phone(p_phone);

  SELECT code INTO v_code FROM public.referral_links WHERE phone = p_phone;
  IF v_code IS NOT NULL THEN
    IF coalesce(p_name, '') <> '' THEN
      UPDATE public.referral_links SET customer_name = p_name WHERE phone = p_phone;
    END IF;
    RETURN v_code;
  END IF;

  v_code := public.generate_referral_code();

  INSERT INTO public.referral_links (phone, code, customer_name)
  VALUES (p_phone, v_code, coalesce(p_name, ''))
  ON CONFLICT (phone) DO UPDATE SET customer_name = EXCLUDED.customer_name
  RETURNING code INTO v_code;

  RETURN v_code;
END;
$function$;

-- 기존의 짧은 초대 코드는 새 형식으로 교체합니다.
UPDATE public.referral_links SET code = public.generate_referral_code()
 WHERE length(code) < 20;

-- 2) 초대 기록: 예약자·탑승자 연락처가 초대한 사람과 같거나 이미 초대된 연락처면 기록하지 않습니다.
CREATE OR REPLACE FUNCTION public.record_referral(p_reservation_number text, p_code text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_link public.referral_links;
  v_res public.reservations;
  v_owner text;
BEGIN
  SELECT * INTO v_link FROM public.referral_links WHERE code = upper(btrim(p_code));
  IF NOT FOUND THEN
    RETURN;
  END IF;
  v_owner := public.normalize_phone(v_link.phone);

  SELECT * INTO v_res FROM public.reservations WHERE reservation_number = p_reservation_number;
  IF NOT FOUND
     OR public.normalize_phone(v_res.phone) = v_owner
     OR public.normalize_phone(v_res.traveler_phone) IS NOT DISTINCT FROM v_owner THEN
    RETURN;
  END IF;

  -- 같은 연락처로는 초대 혜택을 한 번만 받을 수 있습니다.
  IF EXISTS (
    SELECT 1 FROM public.referrals
     WHERE invitee_phone = public.normalize_phone(v_res.phone)
  ) THEN
    RETURN;
  END IF;

  INSERT INTO public.referrals (
    referrer_phone, referrer_code, invitee_reservation_number, invitee_phone, invitee_name
  ) VALUES (
    v_link.phone, v_link.code, v_res.reservation_number, v_res.phone, v_res.customer_name
  ) ON CONFLICT (invitee_reservation_number) DO NOTHING;
END;
$function$;

-- 3) 할인코드 적용: 코드의 근거가 된 예약이 여전히 결제 완료 상태인지 확인합니다.
CREATE OR REPLACE FUNCTION public.apply_reward_code(p_reservation_number text, p_code text)
 RETURNS reservations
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

  -- 코드가 발급된 근거 예약이 취소·환불되었으면 사용할 수 없습니다.
  IF NOT EXISTS (
    SELECT 1 FROM public.reservations s
     WHERE s.reservation_number = regexp_replace(v_code.source_reservation_number, '^(REF|INV)-', '')
       AND s.payment_status = 'paid'
       AND s.status <> 'cancelled'
  ) THEN RAISE EXCEPTION 'REWARD_CODE_REVOKED'; END IF;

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

-- 4) 예약이 취소되면 그 예약으로 발급된 미사용 할인코드를 회수합니다.
CREATE OR REPLACE FUNCTION public.trg_revoke_rewards_on_cancel()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    -- 아직 결제하지 않은 예약에 걸어둔 할인은 되돌립니다.
    UPDATE public.reservations r
       SET total_price = r.total_price + r.discount_amount,
           discount_amount = 0,
           discount_code = ''
     WHERE r.status = 'pending'
       AND r.payment_status <> 'paid'
       AND r.discount_code <> ''
       AND r.discount_code IN (
         SELECT c.code FROM public.reward_codes c
          WHERE c.used_at IS NULL
            AND c.source_reservation_number IN (
              NEW.reservation_number, 'REF-' || NEW.reservation_number, 'INV-' || NEW.reservation_number
            )
       );

    UPDATE public.reward_codes
       SET expires_at = LEAST(expires_at, now())
     WHERE used_at IS NULL
       AND source_reservation_number IN (
         NEW.reservation_number, 'REF-' || NEW.reservation_number, 'INV-' || NEW.reservation_number
       );
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.trg_revoke_rewards_on_cancel() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS revoke_rewards_on_cancel ON public.reservations;
CREATE TRIGGER revoke_rewards_on_cancel
  AFTER UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.trg_revoke_rewards_on_cancel();