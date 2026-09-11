CREATE TYPE public.tour_status AS ENUM ('open', 'closed', 'finished');
CREATE TYPE public.reservation_status AS ENUM ('pending', 'confirmed', 'cancelled');

CREATE TABLE public.tours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  theme TEXT NOT NULL,
  region TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  depart_date DATE NOT NULL,
  meeting_place TEXT NOT NULL,
  meeting_points TEXT[] NOT NULL DEFAULT '{}',
  course_description TEXT NOT NULL DEFAULT '',
  itinerary JSONB NOT NULL DEFAULT '[]'::jsonb,
  included TEXT[] NOT NULL DEFAULT '{}',
  excluded TEXT[] NOT NULL DEFAULT '{}',
  gallery TEXT[] NOT NULL DEFAULT '{}',
  cover_image TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK (price >= 0),
  total_seats INTEGER NOT NULL CHECK (total_seats > 0),
  remaining_seats INTEGER NOT NULL CHECK (remaining_seats >= 0),
  status public.tour_status NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id UUID NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  reservation_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  headcount INTEGER NOT NULL CHECK (headcount > 0 AND headcount <= 20),
  boarding_point TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  total_price INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  status public.reservation_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX idx_reservations_lookup ON public.reservations (reservation_number, phone);
CREATE INDEX idx_tours_depart_date ON public.tours (depart_date);

GRANT SELECT ON public.tours TO anon, authenticated;
GRANT ALL ON public.tours TO service_role;
GRANT ALL ON public.reservations TO service_role;

ALTER TABLE public.tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tours are publicly readable"
  ON public.tours FOR SELECT TO anon, authenticated USING (true);

-- reservations: no anon/authenticated policies. All access goes through
-- server-side functions using the service role (number + phone verification).

CREATE OR REPLACE FUNCTION public.create_reservation(
  p_tour_id UUID,
  p_name TEXT,
  p_phone TEXT,
  p_headcount INTEGER,
  p_boarding_point TEXT,
  p_note TEXT
) RETURNS public.reservations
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

  v_number := 'NB' || to_char(now() AT TIME ZONE 'Asia/Seoul', 'YYMMDD')
              || lpad((floor(random() * 10000))::int::text, 4, '0');

  UPDATE public.tours
     SET remaining_seats = remaining_seats - p_headcount,
         status = CASE WHEN remaining_seats - p_headcount = 0 THEN 'closed'::public.tour_status ELSE status END
   WHERE id = p_tour_id;

  INSERT INTO public.reservations (
    tour_id, reservation_number, customer_name, phone, headcount,
    boarding_point, note, total_price, status
  ) VALUES (
    p_tour_id, v_number, p_name, p_phone, p_headcount,
    p_boarding_point, coalesce(p_note, ''), v_tour.price * p_headcount, 'pending'
  ) RETURNING * INTO v_res;

  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_reservation(
  p_reservation_number TEXT,
  p_phone TEXT
) RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_res public.reservations;
BEGIN
  SELECT * INTO v_res FROM public.reservations
   WHERE reservation_number = p_reservation_number AND phone = p_phone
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
$$;

REVOKE ALL ON FUNCTION public.create_reservation(UUID, TEXT, TEXT, INTEGER, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cancel_reservation(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_reservation(UUID, TEXT, TEXT, INTEGER, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.cancel_reservation(TEXT, TEXT) TO service_role;