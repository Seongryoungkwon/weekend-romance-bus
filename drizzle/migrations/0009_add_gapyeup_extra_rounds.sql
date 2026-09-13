-- 가평 투어에 다음 회차 2건 추가 (회차별 출발확정 상태 카드 시범용)
WITH src AS (
  SELECT * FROM public.tours WHERE id = '7712a8fe-c7c4-4332-a472-467e4b246414'
), ins AS (
  INSERT INTO public.tours (
    title, theme, region, summary, depart_date, meeting_place, meeting_points,
    course_description, itinerary, included, excluded, gallery, cover_image,
    price, total_seats, remaining_seats, status, meeting_time,
    dismissal_place, dismissal_time, min_departure_count, open_chat_url,
    is_special, list_price, special_limit_count, special_ends_at, is_social
  )
  SELECT
    title, theme, region, summary, d.depart_date, meeting_place, meeting_points,
    course_description, itinerary, included, excluded, gallery, cover_image,
    price, total_seats, total_seats, 'open'::public.tour_status, meeting_time,
    dismissal_place, dismissal_time, min_departure_count, open_chat_url,
    false, list_price, NULL, NULL, is_social
  FROM src
  CROSS JOIN (VALUES (DATE '2026-09-19'), (DATE '2026-09-26')) AS d(depart_date)
  RETURNING id
)
INSERT INTO public.tour_boarding_points (tour_id, sort_order, place, address, depart_time)
SELECT n.id, b.sort_order, b.place, b.address, b.depart_time
FROM ins n
CROSS JOIN public.tour_boarding_points b
WHERE b.tour_id = '7712a8fe-c7c4-4332-a472-467e4b246414';