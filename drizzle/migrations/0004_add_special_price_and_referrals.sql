-- 1) 투어 오픈특가 필드 (기본값: 특가 아님)
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS is_special BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS list_price INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS special_limit_count INTEGER;
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS special_ends_at TIMESTAMPTZ;

-- 2) 리워드 코드에 정액 할인 / 종류 추가
ALTER TABLE public.reward_codes ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'again';
ALTER TABLE public.reward_codes ADD COLUMN IF NOT EXISTS discount_won INTEGER NOT NULL DEFAULT 0;

-- 3) 연락처별 초대 코드
CREATE TABLE IF NOT EXISTS public.referral_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.referral_links TO service_role;
ALTER TABLE public.referral_links ENABLE ROW LEVEL SECURITY;

-- 4) 초대로 발생한 예약 기록
CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_phone TEXT NOT NULL,
  referrer_code TEXT NOT NULL,
  invitee_reservation_number TEXT NOT NULL UNIQUE,
  invitee_phone TEXT NOT NULL,
  invitee_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  rewarded_at TIMESTAMPTZ
);
GRANT ALL ON public.referrals TO service_role;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS referrals_referrer_phone_idx ON public.referrals (referrer_phone);
CREATE INDEX IF NOT EXISTS referrals_invitee_phone_idx ON public.referrals (invitee_phone);

-- 5) 연락처로 초대 코드 조회 · 생성
CREATE OR REPLACE FUNCTION public.get_or_create_referral_code(p_phone text, p_name text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_code TEXT;
BEGIN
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
$$;

-- 6) 초대 코드로 들어온 신규 예약 기록 (자기 초대는 무시)
CREATE OR REPLACE FUNCTION public.record_referral(p_reservation_number text, p_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_link public.referral_links;
  v_res public.reservations;
BEGIN
  SELECT * INTO v_link FROM public.referral_links WHERE code = upper(btrim(p_code));
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT * INTO v_res FROM public.reservations WHERE reservation_number = p_reservation_number;
  IF NOT FOUND OR v_res.phone = v_link.phone THEN
    RETURN;
  END IF;

  INSERT INTO public.referrals (
    referrer_phone, referrer_code, invitee_reservation_number, invitee_phone, invitee_name
  ) VALUES (
    v_link.phone, v_link.code, v_res.reservation_number, v_res.phone, v_res.customer_name
  ) ON CONFLICT (invitee_reservation_number) DO NOTHING;
END;
$$;

-- 7) 결제 완료된 초대 예약에 대해 추천인 · 신규 예약자 양쪽에 정액 할인 코드 발급
CREATE OR REPLACE FUNCTION public.issue_invite_rewards(p_amount integer, p_valid_days integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_row RECORD;
  v_count INTEGER := 0;
  v_amount INTEGER := GREATEST(1, coalesce(p_amount, 5000));
  v_expires TIMESTAMPTZ := now() + (GREATEST(1, coalesce(p_valid_days, 90)) || ' days')::interval;
BEGIN
  FOR v_row IN
    SELECT f.id, f.referrer_phone, f.referrer_code, f.invitee_reservation_number,
           f.invitee_phone, f.invitee_name, r.tour_id,
           l.customer_name AS referrer_name
      FROM public.referrals f
      JOIN public.reservations r ON r.reservation_number = f.invitee_reservation_number
      LEFT JOIN public.referral_links l ON l.phone = f.referrer_phone
     WHERE f.rewarded_at IS NULL
       AND r.payment_status = 'paid'
       AND r.status <> 'cancelled'
  LOOP
    INSERT INTO public.reward_codes (
      code, source_reservation_number, source_tour_id, customer_name, phone,
      kind, discount_percent, discount_won, expires_at
    ) VALUES (
      'NBINVITE' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
      'REF-' || v_row.invitee_reservation_number, v_row.tour_id,
      coalesce(v_row.referrer_name, ''), v_row.referrer_phone,
      'invite', 0, v_amount, v_expires
    ) ON CONFLICT DO NOTHING;

    INSERT INTO public.reward_codes (
      code, source_reservation_number, source_tour_id, customer_name, phone,
      kind, discount_percent, discount_won, expires_at
    ) VALUES (
      'NBWELCOME' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
      'INV-' || v_row.invitee_reservation_number, v_row.tour_id,
      v_row.invitee_name, v_row.invitee_phone,
      'invite', 0, v_amount, v_expires
    ) ON CONFLICT DO NOTHING;

    UPDATE public.referrals SET rewarded_at = now() WHERE id = v_row.id;
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

-- 8) 정액 할인 코드도 적용할 수 있도록 확장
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
  IF coalesce(v_code.discount_won, 0) > 0 THEN
    v_discount := LEAST(v_subtotal, v_code.discount_won);
  ELSE
    v_discount := LEAST(v_subtotal, round(v_subtotal * v_code.discount_percent / 100.0)::int);
  END IF;

  UPDATE public.reservations
     SET discount_code = v_code.code,
         discount_amount = v_discount,
         total_price = v_subtotal - v_discount
   WHERE id = v_res.id
   RETURNING * INTO v_res;

  RETURN v_res;
END;
$$;