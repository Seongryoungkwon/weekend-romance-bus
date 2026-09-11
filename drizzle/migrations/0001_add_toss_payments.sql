ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS payment_key TEXT,
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS hold_expires_at TIMESTAMPTZ;

UPDATE public.reservations
   SET hold_expires_at = created_at + interval '30 minutes'
 WHERE hold_expires_at IS NULL
   AND status = 'pending'
   AND payment_status <> 'paid';

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id UUID NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  reservation_number TEXT NOT NULL,
  order_id TEXT NOT NULL,
  payment_key TEXT NOT NULL UNIQUE,
  method TEXT NOT NULL DEFAULT '',
  amount INTEGER NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL DEFAULT 'paid',
  approved_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT ALL ON public.payments TO service_role;

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
-- payments: no anon/authenticated policies. Server-side (service role) access only.

CREATE INDEX IF NOT EXISTS idx_payments_reservation ON public.payments (reservation_id);
CREATE INDEX IF NOT EXISTS idx_reservations_hold ON public.reservations (hold_expires_at)
  WHERE status = 'pending';

-- Reservations hold seats for 30 minutes; unpaid holds are released automatically.
CREATE OR REPLACE FUNCTION public.expire_unpaid_reservations()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_res public.reservations;
  v_count INTEGER := 0;
BEGIN
  FOR v_res IN
    SELECT * FROM public.reservations
     WHERE status = 'pending'
       AND payment_status <> 'paid'
       AND hold_expires_at IS NOT NULL
       AND hold_expires_at < now()
     FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.tours
       SET remaining_seats = LEAST(total_seats, remaining_seats + v_res.headcount),
           status = CASE WHEN status = 'closed' THEN 'open'::public.tour_status ELSE status END
     WHERE id = v_res.tour_id;

    UPDATE public.reservations
       SET status = 'cancelled',
           payment_status = 'expired',
           cancelled_at = now()
     WHERE id = v_res.id;

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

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

  v_number := 'NB' || to_char(now() AT TIME ZONE 'Asia/Seoul', 'YYMMDD')
              || lpad((floor(random() * 10000))::int::text, 4, '0');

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

-- Called only after the TossPayments confirm API approved the payment server-side.
CREATE OR REPLACE FUNCTION public.mark_reservation_paid(
  p_reservation_number TEXT,
  p_payment_key TEXT,
  p_order_id TEXT,
  p_amount INTEGER,
  p_method TEXT,
  p_approved_at TIMESTAMPTZ
) RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_res public.reservations;
BEGIN
  SELECT * INTO v_res FROM public.reservations
   WHERE reservation_number = p_reservation_number
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'RESERVATION_NOT_FOUND';
  END IF;
  IF v_res.status = 'cancelled' THEN
    RAISE EXCEPTION 'RESERVATION_CANCELLED';
  END IF;
  IF v_res.total_price <> p_amount THEN
    RAISE EXCEPTION 'AMOUNT_MISMATCH';
  END IF;

  INSERT INTO public.payments (
    reservation_id, reservation_number, order_id, payment_key,
    method, amount, status, approved_at
  ) VALUES (
    v_res.id, v_res.reservation_number, p_order_id, p_payment_key,
    coalesce(p_method, ''), p_amount, 'paid', coalesce(p_approved_at, now())
  )
  ON CONFLICT (payment_key) DO UPDATE
    SET status = 'paid', approved_at = coalesce(EXCLUDED.approved_at, now());

  UPDATE public.reservations
     SET payment_status = 'paid',
         status = 'confirmed',
         payment_key = p_payment_key,
         paid_at = coalesce(p_approved_at, now()),
         hold_expires_at = NULL
   WHERE id = v_res.id
   RETURNING * INTO v_res;

  RETURN v_res;
END;
$$;

-- Called after a successful TossPayments cancel (refund) call, or for unpaid reservations.
CREATE OR REPLACE FUNCTION public.mark_reservation_refunded(p_reservation_number TEXT)
RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_res public.reservations;
BEGIN
  UPDATE public.reservations
     SET payment_status = 'refunded'
   WHERE reservation_number = p_reservation_number
   RETURNING * INTO v_res;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'RESERVATION_NOT_FOUND';
  END IF;

  UPDATE public.payments
     SET status = 'cancelled', cancelled_at = now()
   WHERE reservation_number = p_reservation_number
     AND status = 'paid';

  RETURN v_res;
END;
$$;