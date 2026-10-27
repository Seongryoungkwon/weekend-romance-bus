-- 1. 숫자만 남기는 정규화 함수 (빈 결과는 NULL — nullable 컬럼과 NOT NULL 컬럼 모두에 맞음)
CREATE OR REPLACE FUNCTION public.normalize_phone(p_phone text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $function$
  SELECT NULLIF(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), '');
$function$;

-- 트리거 안에서 어떤 역할이 INSERT/UPDATE하더라도 호출될 수 있도록 공개 실행 권한 부여 (순수 문자열 함수)
GRANT EXECUTE ON FUNCTION public.normalize_phone(text) TO anon, authenticated, service_role;

-- 2. 트리거 함수들
CREATE OR REPLACE FUNCTION public.trg_normalize_reservation_phones()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.phone := public.normalize_phone(NEW.phone);
  NEW.traveler_phone := public.normalize_phone(NEW.traveler_phone);
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_normalize_phone()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.phone := public.normalize_phone(NEW.phone);
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_normalize_referral_phones()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  NEW.referrer_phone := public.normalize_phone(NEW.referrer_phone);
  NEW.invitee_phone := public.normalize_phone(NEW.invitee_phone);
  RETURN NEW;
END;
$function$;

-- 3. 기존 데이터 일괄 정규화 (트리거 생성 전에 실행해 충돌 여부를 먼저 검사)
UPDATE public.reservations
   SET phone = public.normalize_phone(phone),
       traveler_phone = public.normalize_phone(traveler_phone);
UPDATE public.waitlist_notifications SET phone = public.normalize_phone(phone);
UPDATE public.reward_codes SET phone = public.normalize_phone(phone);
UPDATE public.referral_links SET phone = public.normalize_phone(phone);
UPDATE public.referrals
   SET referrer_phone = public.normalize_phone(referrer_phone),
       invitee_phone = public.normalize_phone(invitee_phone);

-- 4. BEFORE INSERT OR UPDATE 트리거로 정규화 강제
CREATE TRIGGER normalize_reservation_phones
  BEFORE INSERT OR UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.trg_normalize_reservation_phones();

CREATE TRIGGER normalize_waitlist_phone
  BEFORE INSERT OR UPDATE ON public.waitlist_notifications
  FOR EACH ROW EXECUTE FUNCTION public.trg_normalize_phone();

CREATE TRIGGER normalize_reward_code_phone
  BEFORE INSERT OR UPDATE ON public.reward_codes
  FOR EACH ROW EXECUTE FUNCTION public.trg_normalize_phone();

CREATE TRIGGER normalize_referral_link_phone
  BEFORE INSERT OR UPDATE ON public.referral_links
  FOR EACH ROW EXECUTE FUNCTION public.trg_normalize_phone();

CREATE TRIGGER normalize_referral_phones
  BEFORE INSERT OR UPDATE ON public.referrals
  FOR EACH ROW EXECUTE FUNCTION public.trg_normalize_referral_phones();

-- 5. 연락처 파라미터를 받는 함수들: 파라미터를 정규화해서 비교
CREATE OR REPLACE FUNCTION public.cancel_reservation(p_reservation_number text, p_phone text)
RETURNS reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_res public.reservations;
BEGIN
  SELECT * INTO v_res FROM public.reservations
   WHERE reservation_number = p_reservation_number AND phone = public.normalize_phone(p_phone)
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'RESERVATION_NOT_FOUND';
  END IF;
  IF v_res.status = 'cancelled' THEN
    RETURN v_res;
  END IF;

  UPDATE public.tours
     SET remaining_seats = LEAST(total_seats, remaining_seats + v_res.headcount),
         status = CASE WHEN status = 'closed' THEN 'open'::public.tour_status ELSE status END
   WHERE id = v_res.tour_id;

  UPDATE public.reservations
     SET status = 'cancelled', cancelled_at = now()
   WHERE id = v_res.id
   RETURNING * INTO v_res;

  RETURN v_res;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cancel_reservation_with_refund(p_reservation_number text, p_phone text, p_refund_amount integer, p_refund_rate integer, p_reason text)
RETURNS reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_res public.reservations;
BEGIN
  SELECT * INTO v_res FROM public.reservations
   WHERE reservation_number = p_reservation_number
     AND (p_phone IS NULL OR phone = public.normalize_phone(p_phone))
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'RESERVATION_NOT_FOUND';
  END IF;
  IF v_res.status = 'cancelled' THEN
    RETURN v_res;
  END IF;

  UPDATE public.tours
     SET remaining_seats = LEAST(total_seats, remaining_seats + v_res.headcount),
         status = CASE WHEN status = 'closed' THEN 'open'::public.tour_status ELSE status END
   WHERE id = v_res.tour_id;

  UPDATE public.reservations
     SET status = 'cancelled',
         cancelled_at = now(),
         refund_amount = GREATEST(0, coalesce(p_refund_amount, 0)),
         refund_rate = GREATEST(0, coalesce(p_refund_rate, 0)),
         cancel_reason = coalesce(p_reason, ''),
         payment_status = CASE
           WHEN payment_status = 'paid' AND coalesce(p_refund_amount, 0) > 0 THEN 'refunded'
           WHEN payment_status = 'paid' THEN 'paid'
           ELSE payment_status
         END
   WHERE id = v_res.id
   RETURNING * INTO v_res;

  UPDATE public.payments
     SET status = CASE WHEN coalesce(p_refund_amount, 0) > 0 THEN 'cancelled' ELSE status END,
         cancelled_at = CASE WHEN coalesce(p_refund_amount, 0) > 0 THEN now() ELSE cancelled_at END
   WHERE reservation_number = p_reservation_number
     AND status = 'paid';

  RETURN v_res;
END;
$function$;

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

  LOOP
    v_code := 'NBFRIEND' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.referral_links WHERE code = v_code);
  END LOOP;

  INSERT INTO public.referral_links (phone, code, customer_name)
  VALUES (p_phone, v_code, coalesce(p_name, ''))
  ON CONFLICT (phone) DO UPDATE SET customer_name = EXCLUDED.customer_name
  RETURNING code INTO v_code;

  RETURN v_code;
END;
$function$;

CREATE OR REPLACE FUNCTION public.record_referral(p_reservation_number text, p_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_link public.referral_links;
  v_res public.reservations;
BEGIN
  SELECT * INTO v_link FROM public.referral_links WHERE code = upper(btrim(p_code));
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT * INTO v_res FROM public.reservations WHERE reservation_number = p_reservation_number;
  -- 자기초대 차단: 하이픈 등 형식이 달라도 숫자만 비교합니다.
  IF NOT FOUND OR public.normalize_phone(v_res.phone) = public.normalize_phone(v_link.phone) THEN
    RETURN;
  END IF;

  INSERT INTO public.referrals (
    referrer_phone, referrer_code, invitee_reservation_number, invitee_phone, invitee_name
  ) VALUES (
    v_link.phone, v_link.code, v_res.reservation_number, v_res.phone, v_res.customer_name
  ) ON CONFLICT (invitee_reservation_number) DO NOTHING;
END;
$function$;