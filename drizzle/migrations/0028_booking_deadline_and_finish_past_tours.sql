CREATE OR REPLACE FUNCTION public.create_reservation(p_tour_id uuid, p_name text, p_phone text, p_headcount integer, p_boarding_point text, p_note text)
 RETURNS reservations
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  -- 예약은 출발 전날 23:59(한국시간)까지만 받습니다.
  IF (now() AT TIME ZONE 'Asia/Seoul')::date >= v_tour.depart_date THEN
    RAISE EXCEPTION 'BOOKING_CLOSED';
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
$function$;

CREATE OR REPLACE FUNCTION public.finish_past_tours()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_count integer;
BEGIN
  UPDATE public.tours
     SET status = 'finished'
   WHERE depart_date < (now() AT TIME ZONE 'Asia/Seoul')::date
     AND status IN ('open', 'closed');
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

REVOKE ALL ON FUNCTION public.finish_past_tours() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_past_tours() TO service_role;

SELECT public.finish_past_tours();