REVOKE SELECT ON public.tour_reviews FROM anon, authenticated;
GRANT SELECT (id, tour_id, reviewer_name, rating, content, is_hidden, created_at) ON public.tour_reviews TO anon, authenticated;