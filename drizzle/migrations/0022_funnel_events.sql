CREATE TABLE public.funnel_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  tour_id uuid NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  step text NOT NULL CHECK (step IN ('seat_select_start','seat_select_complete','reservation_submitted','payment_completed')),
  reservation_number text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.funnel_events TO service_role;
ALTER TABLE public.funnel_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX funnel_events_created_idx ON public.funnel_events (created_at);
CREATE INDEX funnel_events_tour_idx ON public.funnel_events (tour_id, step);
CREATE INDEX funnel_events_rnum_idx ON public.funnel_events (reservation_number);