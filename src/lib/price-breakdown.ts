import { isFrontSeat, isRearSeat, isSingleSeat, seatSurcharge, type AssignedSeatLayout } from "@/lib/seat-map";

/** 예약 화면의 예상 금액 명세. DB 함수 create_reservation_with_children 과 같은 규칙입니다. */
export type PriceLine = { label: string; amount: number };

export type PriceInput = {
  price: number;
  childPrice: number | null;
  adults: number;
  children: number;
  seats: number[];
  layout: AssignedSeatLayout | null;
  front: number;
  single: number;
  rear: number;
};

export function priceBreakdown(i: PriceInput): { lines: PriceLine[]; total: number } {
  const lines: PriceLine[] = [];
  if (i.adults > 0) lines.push({ label: `성인 ${i.adults}명 × ${won(i.price)}`, amount: i.adults * i.price });
  if (i.children > 0 && i.childPrice !== null)
    lines.push({ label: `어린이 ${i.children}명 × ${won(i.childPrice)}`, amount: i.children * i.childPrice });
  if (i.layout) {
    for (const seat of [...i.seats].sort((a, b) => a - b)) {
      const amount = seatSurcharge(seat, i.front, i.single, i.layout, i.rear);
      if (!amount) continue;
      const kind = isRearSeat(seat)
        ? "맨 뒷줄 할인"
        : [isFrontSeat(seat) && "앞좌석", isSingleSeat(seat, i.layout) && "1인석"].filter(Boolean).join("·");
      lines.push({ label: `${seat}번 좌석 (${kind})`, amount });
    }
  }
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0) };
}

function won(n: number) {
  return `${n.toLocaleString("ko-KR")}원`;
}
