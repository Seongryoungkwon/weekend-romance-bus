CREATE OR REPLACE FUNCTION public.admin_update_tour(
  p_tour_id uuid, p_title text, p_price integer, p_total_seats integer,
  p_depart_date date, p_min_departure_count integer, p_status public.tour_status
) RETURNS public.tours
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tour public.tours; v_booked integer;
BEGIN
  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOUR_NOT_FOUND'; END IF;
  IF v_tour.status IN ('cancelled','finished') THEN RAISE EXCEPTION 'TOUR_LOCKED'; END IF;
  IF p_status NOT IN ('open','closed') THEN RAISE EXCEPTION 'INVALID_STATUS'; END IF;
  v_booked := v_tour.total_seats - v_tour.remaining_seats;
  IF p_total_seats < v_booked THEN RAISE EXCEPTION 'SEATS_BELOW_BOOKED:%', v_booked; END IF;
  UPDATE public.tours SET
    title = p_title, price = p_price, total_seats = p_total_seats,
    remaining_seats = p_total_seats - v_booked, depart_date = p_depart_date,
    min_departure_count = p_min_departure_count, status = p_status
  WHERE id = p_tour_id RETURNING * INTO v_tour;
  RETURN v_tour;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_update_tour(uuid,text,integer,integer,date,integer,public.tour_status) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_tour(uuid,text,integer,integer,date,integer,public.tour_status) TO service_role;