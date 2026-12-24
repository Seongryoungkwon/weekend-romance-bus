import type { Leg } from "./group-travel";

/** 탑승자 명단 — 정렬·집계·CSV 생성 (순수 함수) */
export type RosterRow = {
  id: string;
  reservationNumber: string;
  travelerName: string;
  travelerPhone: string;
  customerName: string;
  customerPhone: string;
  headcount: number;
  /** 어린이 인원 (headcount에 포함). 성인 = headcount - childCount */
  childCount?: number;
  boardingPoint: string;
  note: string;
  checkedIn: boolean;
  legs?: Leg[];
  /** 지정석 투어의 좌석 번호 (자유석이면 빈 배열) */
  seats?: number[];
};

export type RosterStop = { place: string; departTime: string; sortOrder: number };

export type RosterGroup = {
  place: string;
  departTime: string;
  rows: RosterRow[];
  totalHeadcount: number;
  checkedHeadcount: number;
  /** 이 승차지에서 타는 어린이 합계 */
  childHeadcount: number;
};

/** 예약 한 건의 성인·어린이 인원 */
export function partyOf(row: Pick<RosterRow, "headcount" | "childCount">) {
  const children = Math.min(Math.max(row.childCount ?? 0, 0), row.headcount);
  return { adults: row.headcount - children, children };
}

/** 투어 전체 성인·어린이 합계 */
export function rosterPartyTotals(rows: Pick<RosterRow, "headcount" | "childCount">[]) {
  return rows.reduce(
    (sum, r) => {
      const p = partyOf(r);
      return { adults: sum.adults + p.adults, children: sum.children + p.children };
    },
    { adults: 0, children: 0 },
  );
}

/** 승차지 운행 순서대로 묶고, 각 그룹 안은 탑승자 이름순. 등록되지 않은 승차지는 맨 뒤. */
export function groupRoster(rows: RosterRow[], stops: RosterStop[]): RosterGroup[] {
  const ordered = [...stops].sort((a, b) => a.sortOrder - b.sortOrder);
  const groups = new Map<string, RosterGroup>();
  for (const s of ordered) {
    groups.set(s.place, { place: s.place, departTime: s.departTime, rows: [], totalHeadcount: 0, checkedHeadcount: 0, childHeadcount: 0 });
  }
  for (const r of rows) {
    let g = groups.get(r.boardingPoint);
    if (!g) {
      g = { place: r.boardingPoint, departTime: "", rows: [], totalHeadcount: 0, checkedHeadcount: 0, childHeadcount: 0 };
      groups.set(r.boardingPoint, g);
    }
    g.rows.push(r);
    g.totalHeadcount += r.headcount;
    g.childHeadcount += partyOf(r).children;
    if (r.checkedIn) g.checkedHeadcount += r.headcount;
  }
  const result = [...groups.values()].filter((g) => g.rows.length > 0);
  for (const g of result) g.rows.sort((a, b) => a.travelerName.localeCompare(b.travelerName, "ko"));
  return result;
}

function csvCell(value: string | number) {
  let s = String(value);
  // 엑셀 수식 주입 방지
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function phoneText(p: string) {
  const d = p.replace(/[^0-9]/g, "");
  if (d.length === 11) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return d;
}

export const ROSTER_CSV_HEADER = ["순번", "승차지", "출발시간", "탑승자명", "탑승자 연락처", "예약자명", "예약자 연락처", "인원", "성인", "어린이", "좌석", "예약번호", "탑승확인", "요청사항"];

/** UTF-8 BOM 포함 CSV (엑셀에서 한글이 깨지지 않음) */
export function buildRosterCsv(groups: RosterGroup[]): string {
  const lines = [ROSTER_CSV_HEADER.map(csvCell).join(",")];
  let n = 0;
  for (const g of groups) {
    for (const r of g.rows) {
      n += 1;
      lines.push(
        [n, g.place, g.departTime, r.travelerName, phoneText(r.travelerPhone), r.customerName, phoneText(r.customerPhone), r.headcount, partyOf(r).adults, partyOf(r).children, (r.seats ?? []).map((x) => `${x}번`).join(" "), r.reservationNumber, r.checkedIn ? "O" : "", r.note]
          .map(csvCell)
          .join(","),
      );
    }
  }
  return "\uFEFF" + lines.join("\r\n");
}

export function rosterFileName(departDate: string, title: string) {
  return `${departDate}_${title.replace(/[\\/:*?"<>|\s]+/g, "_")}_탑승자명단.csv`;
}
