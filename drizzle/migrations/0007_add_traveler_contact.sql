ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS traveler_name TEXT,
  ADD COLUMN IF NOT EXISTS traveler_phone TEXT;

COMMENT ON COLUMN public.reservations.traveler_phone IS '실제 탑승 대표자 연락처 (안내 문자 발송 대상 선택용, 본인확인/환불에는 사용하지 않음)';