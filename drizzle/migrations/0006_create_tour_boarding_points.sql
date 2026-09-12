CREATE TABLE public.tour_boarding_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id UUID NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  place TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  depart_time TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX tour_boarding_points_tour_id_idx ON public.tour_boarding_points (tour_id, sort_order);

GRANT SELECT ON public.tour_boarding_points TO anon;
GRANT SELECT ON public.tour_boarding_points TO authenticated;
GRANT ALL ON public.tour_boarding_points TO service_role;

ALTER TABLE public.tour_boarding_points ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Boarding points are publicly readable"
ON public.tour_boarding_points
FOR SELECT
TO anon, authenticated
USING (true);

INSERT INTO public.tour_boarding_points (tour_id, sort_order, place, address, depart_time)
SELECT t.id, 0, t.meeting_place, '', t.meeting_time
  FROM public.tours t
 WHERE coalesce(btrim(t.meeting_place), '') <> '';
