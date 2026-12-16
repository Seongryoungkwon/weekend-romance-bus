ALTER TABLE public.reward_codes ADD COLUMN IF NOT EXISTS owner_reservation_number text;
ALTER TABLE public.referral_links ADD COLUMN IF NOT EXISTS reservation_number text;
ALTER TABLE public.referrals ADD COLUMN IF NOT EXISTS referrer_reservation_number text;

COMMENT ON COLUMN public.reward_codes.owner_reservation_number IS 'Paid reservation that owns this code; the code is shown only to someone who proves that reservation.';
COMMENT ON COLUMN public.referral_links.reservation_number IS 'Paid reservation that owns this invite link. Links without it earn nothing.';

UPDATE public.reward_codes SET owner_reservation_number = source_reservation_number
 WHERE owner_reservation_number IS NULL AND source_reservation_number !~ '^(REF|INV)-';
UPDATE public.reward_codes SET owner_reservation_number = substr(source_reservation_number, 5)
 WHERE owner_reservation_number IS NULL AND source_reservation_number ~ '^INV-';

ALTER TABLE public.referral_links DROP CONSTRAINT IF EXISTS referral_links_phone_key;
CREATE UNIQUE INDEX IF NOT EXISTS referral_links_reservation_number_key
  ON public.referral_links (reservation_number) WHERE reservation_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS reward_codes_owner_reservation_idx ON public.reward_codes (owner_reservation_number);
CREATE INDEX IF NOT EXISTS referrals_referrer_reservation_idx ON public.referrals (referrer_reservation_number);

-- 추측할 수 없는 할인코드 (접두어 + 무작위 12자)
CREATE OR REPLACE FUNCTION public.generate_reward_code(p_prefix text)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  alphabet CONSTANT TEXT := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_bytes bytea;
  v_code TEXT;
  i int;
BEGIN
  LOOP
    v_bytes := extensions.gen_random_bytes(12);
    v_code := upper(coalesce(p_prefix, ''));
    FOR i IN 0..11 LOOP
      v_code := v_code || substr(alphabet, (get_byte(v_bytes, i) % length(alphabet)) + 1, 1);
    END LOOP;
    IF NOT EXISTS (SELECT 1 FROM public.reward_codes WHERE code = v_code) THEN
      RETURN v_code;
    END IF;
  END LOOP;
END;
$function$;
REVOKE ALL ON FUNCTION public.generate_reward_code(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_reward_code(text) TO service_role;

-- 전화번호만으로 초대 링크를 만드는 예전 경로는 닫습니다.
CREATE OR REPLACE FUNCTION public.get_or_create_referral_code(p_phone text, p_name text)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  RAISE EXCEPTION 'REFERRAL_LINK_REQUIRES_PAID_RESERVATION';
END;
$function$;
COMMENT ON FUNCTION public.get_or_create_referral_code(text, text) IS 'DEPRECATED: replaced by get_or_create_referral_code_for_reservation';
REVOKE ALL ON FUNCTION public.get_or_create_referral_code(text, text) FROM PUBLIC, anon, authenticated;

-- 초대 링크는 결제가 끝나고 취소되지 않은 예약 한 건에 하나씩 만들어집니다.
CREATE OR REPLACE FUNCTION public.get_or_create_referral_code_for_reservation(p_reservation_number text)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_res public.reservations;
  v_code TEXT;
BEGIN
  SELECT * INTO v_res FROM public.reservations WHERE reservation_number = p_reservation_number;
  IF NOT FOUND OR v_res.payment_status <> 'paid' OR v_res.status = 'cancelled' THEN
    RAISE EXCEPTION 'REFERRAL_LINK_REQUIRES_PAID_RESERVATION';
  END IF;

  SELECT code INTO v_code FROM public.referral_links WHERE reservation_number = v_res.reservation_number;
  IF v_code IS NOT NULL THEN RETURN v_code; END IF;

  INSERT INTO public.referral_links (phone, code, customer_name, reservation_number)
  VALUES (public.normalize_phone(v_res.phone), public.generate_referral_code(), v_res.customer_name, v_res.reservation_number)
  ON CONFLICT (reservation_number) WHERE reservation_number IS NOT NULL DO NOTHING;

  SELECT code INTO v_code FROM public.referral_links WHERE reservation_number = v_res.reservation_number;
  RETURN v_code;
END;
$function$;
REVOKE ALL ON FUNCTION public.get_or_create_referral_code_for_reservation(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_or_create_referral_code_for_reservation(text) TO service_role;

CREATE OR REPLACE FUNCTION public.record_referral(p_reservation_number text, p_code text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_link public.referral_links;
  v_owner_res public.reservations;
  v_res public.reservations;
  v_owner text;
BEGIN
  SELECT * INTO v_link FROM public.referral_links WHERE code = upper(btrim(p_code));
  IF NOT FOUND OR v_link.reservation_number IS NULL THEN
    RETURN;
  END IF;

  -- 초대한 사람은 결제가 끝나고 취소되지 않은 예약의 주인이어야 합니다.
  SELECT * INTO v_owner_res FROM public.reservations WHERE reservation_number = v_link.reservation_number;
  IF NOT FOUND OR v_owner_res.payment_status <> 'paid' OR v_owner_res.status = 'cancelled' THEN
    RETURN;
  END IF;
  v_owner := public.normalize_phone(v_owner_res.phone);

  SELECT * INTO v_res FROM public.reservations WHERE reservation_number = p_reservation_number;
  IF NOT FOUND
     OR v_res.reservation_number = v_owner_res.reservation_number
     OR public.normalize_phone(v_res.phone) = v_owner
     OR public.normalize_phone(v_res.traveler_phone) IS NOT DISTINCT FROM v_owner
     OR public.normalize_phone(v_res.phone) IS NOT DISTINCT FROM public.normalize_phone(v_owner_res.traveler_phone) THEN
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
    referrer_phone, referrer_code, referrer_reservation_number,
    invitee_reservation_number, invitee_phone, invitee_name
  ) VALUES (
    v_owner, v_link.code, v_owner_res.reservation_number,
    v_res.reservation_number, public.normalize_phone(v_res.phone), v_res.customer_name
  ) ON CONFLICT (invitee_reservation_number) DO NOTHING;
END;
$function$;
REVOKE ALL ON FUNCTION public.record_referral(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_referral(text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.issue_invite_rewards(p_amount integer, p_valid_days integer)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_row RECORD;
  v_count INTEGER := 0;
  v_amount INTEGER := GREATEST(1, coalesce(p_amount, 5000));
  v_expires TIMESTAMPTZ := now() + (GREATEST(1, coalesce(p_valid_days, 90)) || ' days')::interval;
BEGIN
  FOR v_row IN
    SELECT f.id, f.invitee_reservation_number, r.tour_id,
           r.customer_name AS invitee_name, r.phone AS invitee_phone,
           o.reservation_number AS owner_number, o.customer_name AS referrer_name, o.phone AS referrer_phone
      FROM public.referrals f
      JOIN public.reservations r ON r.reservation_number = f.invitee_reservation_number
      JOIN public.reservations o ON o.reservation_number = f.referrer_reservation_number
     WHERE f.rewarded_at IS NULL
       AND r.payment_status = 'paid' AND r.status <> 'cancelled'
       AND o.payment_status = 'paid' AND o.status <> 'cancelled'
     FOR UPDATE OF f
  LOOP
    INSERT INTO public.reward_codes (
      code, source_reservation_number, owner_reservation_number, source_tour_id, customer_name, phone,
      kind, discount_percent, discount_won, expires_at
    ) VALUES (
      public.generate_reward_code('NBINVITE'),
      'REF-' || v_row.invitee_reservation_number, v_row.owner_number, v_row.tour_id,
      v_row.referrer_name, public.normalize_phone(v_row.referrer_phone),
      'invite', 0, v_amount, v_expires
    ) ON CONFLICT DO NOTHING;

    INSERT INTO public.reward_codes (
      code, source_reservation_number, owner_reservation_number, source_tour_id, customer_name, phone,
      kind, discount_percent, discount_won, expires_at
    ) VALUES (
      public.generate_reward_code('NBWELCOME'),
      'INV-' || v_row.invitee_reservation_number, v_row.invitee_reservation_number, v_row.tour_id,
      v_row.invitee_name, public.normalize_phone(v_row.invitee_phone),
      'invite', 0, v_amount, v_expires
    ) ON CONFLICT DO NOTHING;

    UPDATE public.referrals SET rewarded_at = now() WHERE id = v_row.id;
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$function$;
REVOKE ALL ON FUNCTION public.issue_invite_rewards(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.issue_invite_rewards(integer, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.issue_reward_codes(p_percent integer, p_valid_days integer)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_row RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR v_row IN
    SELECT r.reservation_number, r.customer_name, r.phone, r.tour_id
      FROM public.reservations r
      JOIN public.tours t ON t.id = r.tour_id
     WHERE t.status = 'finished'
       AND r.status <> 'cancelled'
       AND r.payment_status = 'paid'
       AND NOT EXISTS (
         SELECT 1 FROM public.reward_codes c
          WHERE c.source_reservation_number = r.reservation_number
       )
  LOOP
    INSERT INTO public.reward_codes (
      code, source_reservation_number, owner_reservation_number, source_tour_id, customer_name, phone,
      discount_percent, expires_at
    ) VALUES (
      public.generate_reward_code('NBAGAIN'), v_row.reservation_number, v_row.reservation_number,
      v_row.tour_id, v_row.customer_name, v_row.phone,
      GREATEST(1, coalesce(p_percent, 10)),
      now() + (GREATEST(1, coalesce(p_valid_days, 90)) || ' days')::interval
    ) ON CONFLICT DO NOTHING;
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$function$;
REVOKE ALL ON FUNCTION public.issue_reward_codes(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.issue_reward_codes(integer, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.apply_reward_code(p_reservation_number text, p_code text)
 RETURNS reservations LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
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

  -- 코드의 주인 예약(결제 완료)이 없거나 취소·환불되었으면 사용할 수 없습니다.
  IF v_code.owner_reservation_number IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.reservations o
     WHERE o.reservation_number = v_code.owner_reservation_number
       AND o.payment_status = 'paid'
       AND o.status <> 'cancelled'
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
REVOKE ALL ON FUNCTION public.apply_reward_code(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_reward_code(text, text) TO service_role;