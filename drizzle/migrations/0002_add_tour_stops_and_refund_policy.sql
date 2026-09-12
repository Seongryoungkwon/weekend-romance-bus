-- 1) 투어에 집합/해산 정보와 최소출발인원 추가
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS meeting_time text NOT NULL DEFAULT '';
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS dismissal_place text NOT NULL DEFAULT '';
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS dismissal_time text NOT NULL DEFAULT '';
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS min_departure_count integer NOT NULL DEFAULT 10;

-- 2) 투어 취소 상태 추가 (최소출발인원 미달 등)
ALTER TYPE public.tour_status ADD VALUE IF NOT EXISTS 'cancelled';

-- 3) 코스 스팟 테이블
CREATE TABLE IF NOT EXISTS public.tour_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id uuid NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  place text NOT NULL,
  start_time text NOT NULL DEFAULT '',
  end_time text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tour_stops_tour_id_order_idx ON public.tour_stops (tour_id, sort_order);

GRANT SELECT ON public.tour_stops TO anon;
GRANT SELECT ON public.tour_stops TO authenticated;
GRANT ALL ON public.tour_stops TO service_role;

ALTER TABLE public.tour_stops ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tour stops are publicly readable" ON public.tour_stops;
CREATE POLICY "Tour stops are publicly readable"
  ON public.tour_stops FOR SELECT
  TO anon, authenticated
  USING (true);

-- 4) 환불 기록 컬럼
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS refund_amount integer NOT NULL DEFAULT 0;
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS refund_rate integer NOT NULL DEFAULT 0;
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS cancel_reason text NOT NULL DEFAULT '';
ALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS policy_agreed_at timestamptz;

-- 5) 환불 금액/사유를 함께 기록하는 취소 처리
CREATE OR REPLACE FUNCTION public.cancel_reservation_with_refund(
  p_reservation_number text,
  p_phone text,
  p_refund_amount integer,
  p_refund_rate integer,
  p_reason text
) RETURNS public.reservations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_res public.reservations;
BEGIN
  SELECT * INTO v_res FROM public.reservations
   WHERE reservation_number = p_reservation_number
     AND (p_phone IS NULL OR phone = p_phone)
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
     SET status = 'cancelled',
         cancelled_at = now(),
         refund_amount = GREATEST(0, coalesce(p_refund_amount, 0)),
         refund_rate = GREATEST(0, coalesce(p_refund_rate, 0)),
         cancel_reason = coalesce(p_reason, ''),
         payment_status = CASE
           WHEN payment_status = 'paid' AND coalesce(p_refund_amount, 0) > 0 THEN 'refunded'
           WHEN payment_status = 'paid' THEN 'paid'
           ELSE payment_status
         END
   WHERE id = v_res.id
   RETURNING * INTO v_res;

  UPDATE public.payments
     SET status = CASE WHEN coalesce(p_refund_amount, 0) > 0 THEN 'cancelled' ELSE status END,
         cancelled_at = CASE WHEN coalesce(p_refund_amount, 0) > 0 THEN now() ELSE cancelled_at END
   WHERE reservation_number = p_reservation_number
     AND status = 'paid';

  RETURN v_res;
END;
$function$;
