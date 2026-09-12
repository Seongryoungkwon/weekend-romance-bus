CREATE TABLE public.waitlist_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id UUID NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tour_id, phone)
);

GRANT ALL ON public.waitlist_notifications TO service_role;

ALTER TABLE public.waitlist_notifications ENABLE ROW LEVEL SECURITY;

CREATE INDEX waitlist_notifications_tour_idx ON public.waitlist_notifications (tour_id, created_at);