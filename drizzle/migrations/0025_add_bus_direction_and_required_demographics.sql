ALTER TABLE public.tours DROP CONSTRAINT tours_seat_layout_check;
ALTER TABLE public.tours ADD CONSTRAINT tours_seat_layout_check CHECK (seat_layout IN ('free', 'premium28', 'premium28_21'));

CREATE OR REPLACE FUNCTION public.seat_surcharge_for(p_tour public.tours, p_seat integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN p_seat BETWEEN 1 AND 24 THEN
    (CASE WHEN p_seat <= 3 THEN p_tour.seat_surcharge_front ELSE 0 END)
    + (CASE
        WHEN p_tour.seat_layout = 'premium28_21' AND p_seat % 3 = 0 THEN p_tour.seat_surcharge_single
        WHEN p_tour.seat_layout = 'premium28' AND p_seat % 3 = 1 THEN p_tour.seat_surcharge_single
        ELSE 0
      END)
  ELSE 0 END
$$;
REVOKE ALL ON FUNCTION public.seat_surcharge_for(public.tours, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.seat_surcharge_for(public.tours, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.admin_set_seat_layout(p_tour_id uuid, p_layout text, p_front integer, p_single integer)
RETURNS public.tours LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tour public.tours; v_active integer;
BEGIN
  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOUR_NOT_FOUND'; END IF;
  IF p_layout NOT IN ('free', 'premium28', 'premium28_21') THEN RAISE EXCEPTION 'INVALID_LAYOUT'; END IF;
  IF coalesce(p_front, -1) < 0 OR coalesce(p_single, -1) < 0 OR p_front > 100000 OR p_single > 100000 THEN
    RAISE EXCEPTION 'INVALID_SURCHARGE';
  END IF;
  SELECT count(*) INTO v_active FROM public.reservations WHERE tour_id = p_tour_id AND status <> 'cancelled';
  IF p_layout <> v_tour.seat_layout AND v_active > 0 THEN RAISE EXCEPTION 'LAYOUT_LOCKED'; END IF;
  IF p_layout IN ('premium28', 'premium28_21') AND v_tour.seat_layout = 'free' THEN
    UPDATE public.tours SET total_seats = 28, remaining_seats = 28 WHERE id = p_tour_id;
  END IF;
  UPDATE public.tours
  SET seat_layout = p_layout, seat_surcharge_front = p_front, seat_surcharge_single = p_single
  WHERE id = p_tour_id RETURNING * INTO v_tour;
  RETURN v_tour;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_seat_layout(uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_seat_layout(uuid, text, integer, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.create_reservation_with_demographics(
  p_tour_id uuid,
  p_name text,
  p_phone text,
  p_headcount integer,
  p_boarding_point text,
  p_note text,
  p_marketing_consent boolean,
  p_seats integer[],
  p_age_group text,
  p_gender text
) RETURNS public.reservations
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_res public.reservations;
BEGIN
  IF p_age_group IS NULL OR p_age_group NOT IN ('10s', '20s', '30s', '40s', '50s', '60s+') THEN
    RAISE EXCEPTION 'AGE_GROUP_REQUIRED';
  END IF;
  IF p_gender IS NULL OR p_gender NOT IN ('male', 'female', 'na') THEN
    RAISE EXCEPTION 'GENDER_REQUIRED';
  END IF;
  v_res := public.create_reservation_with_seats(
    p_tour_id, p_name, p_phone, p_headcount, p_boarding_point, p_note, p_marketing_consent, p_seats
  );
  UPDATE public.reservations
  SET age_group = p_age_group, gender = p_gender
  WHERE id = v_res.id
  RETURNING * INTO v_res;
  RETURN v_res;
END;
$$;
REVOKE ALL ON FUNCTION public.create_reservation_with_demographics(uuid, text, text, integer, text, text, boolean, integer[], text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_reservation_with_demographics(uuid, text, text, integer, text, text, boolean, integer[], text, text) TO service_role;