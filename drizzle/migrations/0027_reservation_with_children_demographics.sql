CREATE OR REPLACE FUNCTION public.create_reservation_full(p_tour_id uuid, p_name text, p_phone text, p_headcount integer, p_boarding_point text, p_note text, p_marketing_consent boolean, p_seats integer[], p_age_group text, p_gender text, p_child_count integer)
 RETURNS reservations LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_tour public.tours; v_res public.reservations; v_child integer; v_disc integer;
BEGIN
  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOUR_NOT_FOUND'; END IF;
  v_child := coalesce(p_child_count, 0);
  IF v_child < 0 OR v_child >= p_headcount THEN RAISE EXCEPTION 'INVALID_CHILD_COUNT'; END IF;
  IF v_child > 0 AND v_tour.child_price IS NULL THEN RAISE EXCEPTION 'CHILD_NOT_ALLOWED'; END IF;
  v_res := public.create_reservation_with_demographics(p_tour_id, p_name, p_phone, p_headcount, p_boarding_point, p_note, p_marketing_consent, p_seats, p_age_group, p_gender);
  IF v_child > 0 THEN
    v_disc := v_child * greatest(v_tour.price - v_tour.child_price, 0);
    UPDATE public.reservations SET child_count = v_child, child_discount = v_disc, total_price = total_price - v_disc
      WHERE id = v_res.id RETURNING * INTO v_res;
  END IF;
  RETURN v_res;
END $function$;
REVOKE ALL ON FUNCTION public.create_reservation_full(uuid, text, text, integer, text, text, boolean, integer[], text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_reservation_full(uuid, text, text, integer, text, text, boolean, integer[], text, text, integer) TO service_role;
COMMENT ON FUNCTION public.create_reservation_with_children(uuid, text, text, integer, text, text, boolean, integer[], integer) IS 'DEPRECATED: replaced by create_reservation_full';