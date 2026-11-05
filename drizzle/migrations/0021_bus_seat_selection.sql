ALTER TABLE public.tours
  ADD COLUMN seat_layout text NOT NULL DEFAULT 'free',
  ADD COLUMN seat_surcharge_front integer NOT NULL DEFAULT 0,
  ADD COLUMN seat_surcharge_single integer NOT NULL DEFAULT 0;
ALTER TABLE public.tours ADD CONSTRAINT tours_seat_layout_check CHECK (seat_layout IN ('free','premium28'));
ALTER TABLE public.tours ADD CONSTRAINT tours_seat_surcharge_check CHECK (seat_surcharge_front BETWEEN 0 AND 100000 AND seat_surcharge_single BETWEEN 0 AND 100000);

ALTER TABLE public.reservations ADD COLUMN seat_surcharge integer NOT NULL DEFAULT 0;

CREATE TABLE public.reservation_seats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id uuid NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  reservation_id uuid NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  seat_no integer NOT NULL CHECK (seat_no BETWEEN 1 AND 28),
  surcharge integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tour_id, seat_no)
);
CREATE INDEX reservation_seats_reservation_idx ON public.reservation_seats(reservation_id);
GRANT ALL ON public.reservation_seats TO service_role;
ALTER TABLE public.reservation_seats ENABLE ROW LEVEL SECURITY;

-- 28인승 우등: 1~8열은 [1인석 | 통로 | 2인석], 25~28번은 맨 뒷줄 4석. 맨 앞줄 = 1~3번.
CREATE OR REPLACE FUNCTION public.seat_surcharge_for(p_tour public.tours, p_seat integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN p_seat BETWEEN 1 AND 24 THEN
    (CASE WHEN p_seat <= 3 THEN p_tour.seat_surcharge_front ELSE 0 END)
    + (CASE WHEN p_seat % 3 = 1 THEN p_tour.seat_surcharge_single ELSE 0 END)
  ELSE 0 END
$$;
REVOKE ALL ON FUNCTION public.seat_surcharge_for(public.tours, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seat_surcharge_for(public.tours, integer) TO service_role;

-- 예약이 취소(만료·고객취소·관리자취소 모두)되면 좌석을 즉시 비웁니다.
CREATE OR REPLACE FUNCTION public.trg_release_reservation_seats()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    DELETE FROM public.reservation_seats WHERE reservation_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.trg_release_reservation_seats() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER release_reservation_seats AFTER UPDATE OF status ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.trg_release_reservation_seats();

CREATE OR REPLACE FUNCTION public.create_reservation_with_seats(
  p_tour_id uuid, p_name text, p_phone text, p_headcount integer,
  p_boarding_point text, p_note text, p_marketing_consent boolean, p_seats integer[]
) RETURNS public.reservations
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tour public.tours; v_res public.reservations; v_seat integer; v_sum integer := 0; v_seats integer[];
BEGIN
  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOUR_NOT_FOUND'; END IF;
  v_seats := coalesce(p_seats, '{}');
  IF v_tour.seat_layout = 'free' THEN
    IF cardinality(v_seats) > 0 THEN RAISE EXCEPTION 'SEATS_NOT_ALLOWED'; END IF;
    RETURN public.create_reservation_with_marketing(p_tour_id, p_name, p_phone, p_headcount, p_boarding_point, p_note, p_marketing_consent);
  END IF;
  IF cardinality(v_seats) <> p_headcount
     OR (SELECT count(DISTINCT s) FROM unnest(v_seats) s) <> p_headcount THEN
    RAISE EXCEPTION 'SEAT_COUNT_MISMATCH';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(v_seats) s WHERE s < 1 OR s > v_tour.total_seats OR s > 28) THEN
    RAISE EXCEPTION 'INVALID_SEAT';
  END IF;
  v_res := public.create_reservation_with_marketing(p_tour_id, p_name, p_phone, p_headcount, p_boarding_point, p_note, p_marketing_consent);
  FOREACH v_seat IN ARRAY v_seats LOOP
    BEGIN
      INSERT INTO public.reservation_seats (tour_id, reservation_id, seat_no, surcharge)
      VALUES (p_tour_id, v_res.id, v_seat, public.seat_surcharge_for(v_tour, v_seat));
    EXCEPTION WHEN unique_violation THEN
      RAISE EXCEPTION 'SEAT_TAKEN';
    END;
    v_sum := v_sum + public.seat_surcharge_for(v_tour, v_seat);
  END LOOP;
  UPDATE public.reservations SET seat_surcharge = v_sum, total_price = total_price + v_sum
   WHERE id = v_res.id RETURNING * INTO v_res;
  RETURN v_res;
END;
$$;
REVOKE ALL ON FUNCTION public.create_reservation_with_seats(uuid, text, text, integer, text, text, boolean, integer[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_reservation_with_seats(uuid, text, text, integer, text, text, boolean, integer[]) TO service_role;

CREATE OR REPLACE FUNCTION public.admin_set_seat_layout(p_tour_id uuid, p_layout text, p_front integer, p_single integer)
RETURNS public.tours LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tour public.tours; v_active integer;
BEGIN
  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOUR_NOT_FOUND'; END IF;
  IF p_layout NOT IN ('free','premium28') THEN RAISE EXCEPTION 'INVALID_LAYOUT'; END IF;
  IF coalesce(p_front,-1) < 0 OR coalesce(p_single,-1) < 0 OR p_front > 100000 OR p_single > 100000 THEN RAISE EXCEPTION 'INVALID_SURCHARGE'; END IF;
  SELECT count(*) INTO v_active FROM public.reservations WHERE tour_id = p_tour_id AND status <> 'cancelled';
  IF p_layout <> v_tour.seat_layout AND v_active > 0 THEN RAISE EXCEPTION 'LAYOUT_LOCKED'; END IF;
  IF p_layout = 'premium28' AND p_layout <> v_tour.seat_layout THEN
    UPDATE public.tours SET total_seats = 28, remaining_seats = 28 WHERE id = p_tour_id;
  END IF;
  UPDATE public.tours SET seat_layout = p_layout, seat_surcharge_front = p_front, seat_surcharge_single = p_single
   WHERE id = p_tour_id RETURNING * INTO v_tour;
  RETURN v_tour;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_seat_layout(uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_seat_layout(uuid, text, integer, integer) TO service_role;

-- 관리자 좌석 변경: 요금은 바꾸지 않고 좌석 번호만 옮깁니다.
CREATE OR REPLACE FUNCTION public.admin_move_seat(p_reservation_id uuid, p_from integer, p_to integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tour_id uuid; v_total integer;
BEGIN
  SELECT r.tour_id, t.total_seats INTO v_tour_id, v_total FROM public.reservations r JOIN public.tours t ON t.id = r.tour_id
   WHERE r.id = p_reservation_id AND r.status <> 'cancelled';
  IF NOT FOUND THEN RAISE EXCEPTION 'RESERVATION_NOT_FOUND'; END IF;
  IF p_to < 1 OR p_to > v_total OR p_to > 28 THEN RAISE EXCEPTION 'INVALID_SEAT'; END IF;
  IF EXISTS (SELECT 1 FROM public.reservation_seats WHERE tour_id = v_tour_id AND seat_no = p_to) THEN RAISE EXCEPTION 'SEAT_TAKEN'; END IF;
  UPDATE public.reservation_seats SET seat_no = p_to WHERE reservation_id = p_reservation_id AND seat_no = p_from;
  IF NOT FOUND THEN RAISE EXCEPTION 'SEAT_NOT_FOUND'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_move_seat(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_move_seat(uuid, integer, integer) TO service_role;