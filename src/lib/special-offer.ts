/** 오픈특가(선착순) 표시에 필요한 값만 추려냅니다. */
export type SpecialSource = {
  price: number;
  is_special?: boolean | null;
  list_price?: number | null;
  special_limit_count?: number | null;
  special_ends_at?: string | null;
};

export type SpecialInfo = {
  active: boolean;
  listPrice: number;
  discountPercent: number;
  limitCount: number | null;
  endsAt: string | null;
};

export function specialInfo(tour: SpecialSource): SpecialInfo {
  const active = Boolean(tour.is_special);
  const listPrice = tour.list_price ?? 0;
  const hasList = listPrice > tour.price;
  return {
    active,
    listPrice: hasList ? listPrice : 0,
    discountPercent: hasList ? Math.round(((listPrice - tour.price) / listPrice) * 100) : 0,
    limitCount: tour.special_limit_count ?? null,
    endsAt: tour.special_ends_at ?? null,
  };
}

/** 남은 시간을 HH:MM:SS 로 표시합니다. 이미 지났으면 null. */
export function countdownLabel(endsAt: string, now: number) {
  const diff = new Date(endsAt).getTime() - now;
  if (!Number.isFinite(diff) || diff <= 0) return null;
  const total = Math.floor(diff / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const clock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${days}일 ${clock}` : clock;
}
