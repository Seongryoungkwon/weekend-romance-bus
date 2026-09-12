-- 1) 투어별 오픈채팅 링크
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS open_chat_url TEXT NOT NULL DEFAULT '';

-- 2) 예약에 적용된 할인 코드
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS discount_code TEXT NOT NULL DEFAULT '';
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS discount_amount INTEGER NOT NULL DEFAULT 0;

-- 3) 재참여 리워드 코드
CREATE TABLE IF NOT EXISTS public.reward_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  source_reservation_number TEXT NOT NULL UNIQUE,
  source_tour_id UUID NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  discount_percent INTEGER NOT NULL DEFAULT 10,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  used_reservation_number TEXT
);

GRANT ALL ON public.reward_codes TO service_role;
ALTER TABLE public.reward_codes ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS reward_codes_phone_idx ON public.reward_codes (phone);

-- 4) 종료된 투어의 결제 완료 예약에 리워드 코드 자동 발급
CREATE OR REPLACE FUNCTION public.issue_reward_codes(p_percent integer, p_valid_days integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_row RECORD;
  v_code TEXT;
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
    v_code := 'NBAGAIN' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    INSERT INTO public.reward_codes (
      code, source_reservation_number, source_tour_id, customer_name, phone,
      discount_percent, expires_at
    ) VALUES (
      v_code, v_row.reservation_number, v_row.tour_id, v_row.customer_name, v_row.phone,
      GREATEST(1, coalesce(p_percent, 10)),
      now() + (GREATEST(1, coalesce(p_valid_days, 90)) || ' days')::interval
    ) ON CONFLICT DO NOTHING;
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

-- 5) 예약에 리워드 코드 적용
CREATE OR REPLACE FUNCTION public.apply_reward_code(p_reservation_number text, p_code text)
RETURNS reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_res public.reservations;
  v_code public.reward_codes;
  v_subtotal INTEGER;
  v_discount INTEGER;
BEGIN
  SELECT * INTO v_res FROM public.reservations
   WHERE reservation_number = p_reservation_number FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'RESERVATION_NOT_FOUND';
  END IF;
  IF v_res.status = 'cancelled' THEN
    RAISE EXCEPTION 'RESERVATION_CANCELLED';
  END IF;
  IF v_res.payment_status = 'paid' THEN
    RAISE EXCEPTION 'ALREADY_PAID';
  END IF;
  IF v_res.discount_code <> '' THEN
    RAISE EXCEPTION 'DISCOUNT_ALREADY_APPLIED';
  END IF;

  SELECT * INTO v_code FROM public.reward_codes
   WHERE code = upper(btrim(p_code)) FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'REWARD_CODE_NOT_FOUND';
  END IF;
  IF v_code.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'REWARD_CODE_USED';
  END IF;
  IF v_code.expires_at < now() THEN
    RAISE EXCEPTION 'REWARD_CODE_EXPIRED';
  END IF;

  v_subtotal := v_res.total_price + v_res.discount_amount;
  v_discount := LEAST(v_subtotal, round(v_subtotal * v_code.discount_percent / 100.0)::int);

  UPDATE public.reservations
     SET discount_code = v_code.code,
         discount_amount = v_discount,
         total_price = v_subtotal - v_discount
   WHERE id = v_res.id
   RETURNING * INTO v_res;

  RETURN v_res;
END;
$$;

-- 6) 결제 완료 시 코드 사용 처리
CREATE OR REPLACE FUNCTION public.redeem_reward_code(p_reservation_number text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.reward_codes c
     SET used_at = now(), used_reservation_number = p_reservation_number
   FROM public.reservations r
   WHERE r.reservation_number = p_reservation_number
     AND c.code = r.discount_code
     AND c.used_at IS NULL;
END;
$$;

-- 7) 예약 취소 시 코드 사용 취소(재사용 가능)
CREATE OR REPLACE FUNCTION public.release_reward_code(p_reservation_number text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.reward_codes
     SET used_at = NULL, used_reservation_number = NULL
   WHERE used_reservation_number = p_reservation_number;
END;
$$;
