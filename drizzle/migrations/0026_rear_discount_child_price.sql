ALTER TABLE public.tours ADD COLUMN seat_discount_rear integer NOT NULL DEFAULT 0 CHECK (seat_discount_rear >= 0 AND seat_discount_rear <= 100000);
ALTER TABLE public.tours ADD COLUMN child_price integer CHECK (child_price IS NULL OR child_price > 0);
ALTER TABLE public.reservations ADD COLUMN child_count integer NOT NULL DEFAULT 0 CHECK (child_count >= 0);
ALTER TABLE public.reservations ADD COLUMN child_discount integer NOT NULL DEFAULT 0 CHECK (child_discount >= 0);

CREATE OR REPLACE FUNCTION public.seat_surcharge_for(p_tour tours, p_seat integer)
 RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN p_seat BETWEEN 1 AND 24 THEN
      (CASE WHEN p_seat <= 3 THEN p_tour.seat_surcharge_front ELSE 0 END)
      + (CASE
          WHEN p_tour.seat_layout = 'premium28_21' AND p_seat % 3 = 0 THEN p_tour.seat_surcharge_single
          WHEN p_tour.seat_layout = 'premium28' AND p_seat % 3 = 1 THEN p_tour.seat_surcharge_single
          ELSE 0 END)
    WHEN p_seat BETWEEN 25 AND 28 THEN -least(coalesce(p_tour.seat_discount_rear, 0), greatest(coalesce(p_tour.child_price, p_tour.price), 0) - 1)
    ELSE 0 END
$function$;

CREATE OR REPLACE FUNCTION public.admin_set_seat_layout(p_tour_id uuid, p_layout text, p_front integer, p_single integer, p_rear integer)
 RETURNS tours LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_tour public.tours;
BEGIN
  IF coalesce(p_rear, -1) < 0 OR p_rear > 100000 THEN RAISE EXCEPTION 'INVALID_SURCHARGE'; END IF;
  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id;
  IF FOUND AND p_rear >= least(v_tour.price, coalesce(v_tour.child_price, v_tour.price)) THEN RAISE EXCEPTION 'REAR_TOO_LARGE'; END IF;
  v_tour := public.admin_set_seat_layout(p_tour_id, p_layout, p_front, p_single);
  UPDATE public.tours SET seat_discount_rear = p_rear WHERE id = p_tour_id RETURNING * INTO v_tour;
  RETURN v_tour;
END $function$;

CREATE OR REPLACE FUNCTION public.admin_set_child_price(p_tour_id uuid, p_child_price integer)
 RETURNS tours LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_tour public.tours;
BEGIN
  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOUR_NOT_FOUND'; END IF;
  IF p_child_price IS NOT NULL AND (p_child_price <= 0 OR p_child_price > v_tour.price) THEN RAISE EXCEPTION 'INVALID_CHILD_PRICE'; END IF;
  UPDATE public.tours SET child_price = p_child_price WHERE id = p_tour_id RETURNING * INTO v_tour;
  RETURN v_tour;
END $function$;

CREATE OR REPLACE FUNCTION public.create_reservation_with_children(p_tour_id uuid, p_name text, p_phone text, p_headcount integer, p_boarding_point text, p_note text, p_marketing_consent boolean, p_seats integer[], p_child_count integer)
 RETURNS reservations LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_tour public.tours; v_res public.reservations; v_child integer; v_disc integer;
BEGIN
  SELECT * INTO v_tour FROM public.tours WHERE id = p_tour_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'TOUR_NOT_FOUND'; END IF;
  v_child := coalesce(p_child_count, 0);
  IF v_child < 0 OR v_child >= p_headcount THEN RAISE EXCEPTION 'INVALID_CHILD_COUNT'; END IF;
  IF v_child > 0 AND v_tour.child_price IS NULL THEN RAISE EXCEPTION 'CHILD_NOT_ALLOWED'; END IF;
  v_res := public.create_reservation_with_seats(p_tour_id, p_name, p_phone, p_headcount, p_boarding_point, p_note, p_marketing_consent, p_seats);
  IF v_child > 0 THEN
    v_disc := v_child * greatest(v_tour.price - v_tour.child_price, 0);
    UPDATE public.reservations SET child_count = v_child, child_discount = v_disc, total_price = total_price - v_disc
      WHERE id = v_res.id RETURNING * INTO v_res;
  END IF;
  RETURN v_res;
END $function$;

REVOKE ALL ON FUNCTION public.admin_set_seat_layout(uuid, text, integer, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_set_child_price(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_reservation_with_children(uuid, text, text, integer, text, text, boolean, integer[], integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_seat_layout(uuid, text, integer, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_child_price(uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.create_reservation_with_children(uuid, text, text, integer, text, text, boolean, integer[], integer) TO service_role;