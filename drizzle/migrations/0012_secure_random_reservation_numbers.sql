-- 예약번호를 추측 불가능한 무작위 형식(NB + 8자)으로 변경합니다.
-- 헷갈리는 글자(0, O, 1, I, L)를 뺀 32개 문자 집합을 사용하고,
-- 난수는 암호학적 난수(gen_random_uuid 기반 바이트)로 만듭니다. 기존 예약 번호는 그대로 둡니다.

CREATE OR REPLACE FUNCTION public.generate_reservation_number()
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  alphabet CONSTANT TEXT := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_bytes bytea;
  v_number TEXT;
  i int;
BEGIN
  LOOP
    -- gen_random_uuid()는 CSPRNG 기반이며, 16바이트 중 앞 8바이트를 문자 집합에 대응시킵니다.
    v_bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    v_number := 'NB';
    FOR i IN 0..7 LOOP
      v_number := v_number || substr(alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
    END LOOP;
    -- 이미 있는 번호와 겹치면 다시 생성합니다.
    IF NOT EXISTS (SELECT 1 FROM public.reservations WHERE reservation_number = v_number) THEN
      RETURN v_number;
    END IF;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.generate_reservation_number() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_reservation_number() TO service_role;

CREATE OR REPLACE FUNCTION public.create_reservation(p_tour_id uuid, p_name text, p_phone text, p_headcount integer, p_boarding_point text, p_note text)
RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tour public.tours;
  v_number TEXT;
  v_res public.reservations;
BEGIN
  IF p_headcount IS NULL OR p_headcount < 1 OR p_headcount > 20 THEN
    RAISE EXCEPTION 'INVALID_HEADCOUNT';
  END IF;

  PERFORM public.expire_unpaid_reservations();

  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'TOUR_NOT_FOUND';
  END IF;
  IF v_tour.status <> 'open' THEN
    RAISE EXCEPTION 'TOUR_NOT_OPEN';
  END IF;
  IF v_tour.remaining_seats < p_headcount THEN
    RAISE EXCEPTION 'NOT_ENOUGH_SEATS';
  END IF;

  v_number := public.generate_reservation_number();

  UPDATE public.tours
     SET remaining_seats = remaining_seats - p_headcount,
         status = CASE WHEN remaining_seats - p_headcount = 0 THEN 'closed'::public.tour_status ELSE status END
   WHERE id = p_tour_id;

  INSERT INTO public.reservations (
    tour_id, reservation_number, customer_name, phone, headcount,
    boarding_point, note, total_price, status, hold_expires_at
  ) VALUES (
    p_tour_id, v_number, p_name, p_phone, p_headcount,
    p_boarding_point, coalesce(p_note, ''), v_tour.price * p_headcount, 'pending',
    now() + interval '30 minutes'
  ) RETURNING * INTO v_res;

  RETURN v_res;
END;
$$;