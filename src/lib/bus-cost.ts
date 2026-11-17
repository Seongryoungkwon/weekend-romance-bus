/** 관리자용 버스 운행 원가 간이 계산 (예상치). */
export type BusCostInput = {
  /** 편도 구간 거리(km): 첫 승차지 → 경유 승차지들 → 목적지 순서 */
  legsKm: number[];
  /** 왕복이면 같은 경로로 돌아온다고 보고 2배 */
  roundTrip: boolean;
  kmPerLiter: number;
  dieselPrice: number;
  /** 편도 통행료 합계(대형 승합 기준) */
  tollOneWay: number;
  /** 기사 일당·대절 기본료 등 고정비 */
  fixedCost: number;
  seats: number;
  price: number;
};

export function busCost(i: BusCostInput) {
  const oneWayKm = i.legsKm.reduce((s, k) => s + (k > 0 ? k : 0), 0);
  const factor = i.roundTrip ? 2 : 1;
  const totalKm = oneWayKm * factor;
  const fuelLiters = i.kmPerLiter > 0 ? totalKm / i.kmPerLiter : 0;
  const fuel = Math.round(fuelLiters * i.dieselPrice);
  const toll = i.tollOneWay * factor;
  const total = fuel + toll + i.fixedCost;
  const perSeat = i.seats > 0 ? Math.ceil(total / i.seats) : 0;
  const breakEven = i.price > 0 ? Math.ceil(total / i.price) : null;
  return { totalKm, fuelLiters: Math.round(fuelLiters * 10) / 10, fuel, toll, total, perSeat, breakEven };
}
