import { formatFullDate, formatPrice } from "./format";
import { z } from "zod";

export const channels = ["밴드", "카페", "교회", "지인", "기타"] as const;
const channel = z.enum(channels);
const id = z.string().uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
const cost = z.number().int().min(0).max(100_000_000);
const count = z.number().int().min(0).max(999);
const group = { groupId: id };
const round = { ...group, campaignId: id };
const nickname = text(16);
const code = z.string().regex(/^G[0-9]{2,5}$/);
export const roomSelection = z.object({ groupId: id.nullable(), campaignId: id.nullable() });
export const memberInput = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    name: text(36),
    size: z.number().int().min(1).max(100),
    channel,
    nickname,
    monthly: cost.max(10000000),
    preference: z.string().trim().max(80),
  }),
  z.object({ action: z.literal("join"), invite: id, nickname }),
  z.object({ action: z.literal("accept"), ...group, member: id }),
  z.object({ action: z.literal("reject"), ...group, member: id }),
  z.object({ action: z.literal("rotate"), ...group }),
  z.object({
    action: z.literal("vote"),
    ...round,
    days: count.max(3),
    pickup: z.enum(["부평", "송내", "미정"]),
  }),
  z.object({ action: z.literal("notice"), ...round, text: z.string().trim().max(300) }),
  z.object({ action: z.literal("post"), ...round, text: text(300) }),
  z.object({
    action: z.literal("fund"),
    ...round,
    prepared: cost,
    installments: count.min(1).max(24),
  }),
  z.object({
    action: z.literal("expense"),
    ...round,
    label: text(32),
    amount: cost.min(1),
    people: count.min(1).max(100),
  }),
  z.object({ action: z.literal("removeExpense"), ...round, id }),
  z.object({ action: z.literal("hold"), ...round, seats: count.min(1).max(6) }),
  z.object({ action: z.literal("release"), ...round }),
  z.object({ action: z.literal("remind"), ...round }),
  z.object({ action: z.literal("next"), ...round, city: z.enum(["가평", "공주"]) }),
]);
// Changes to who belongs to a group. They run in their own database function.
export const membershipInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancelJoin"), ...group }),
  z.object({ action: z.literal("leave"), ...group }),
  z.object({ action: z.literal("remove"), ...group, member: id }),
  z.object({ action: z.literal("transfer"), ...group, member: id }),
  z.object({ action: z.literal("disband"), ...group }),
  z.object({ action: z.literal("removePost"), ...group, id }),
]);
export const roundInput = z.object(round);
export const invitationInput = z.object({ invite: id, survey: id.nullable() });
const day = z.string().date();
const campaignId = id;
export const adminInput = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("campaign"),
    title: text(50),
    first: day,
    second: day,
    price: cost.min(1000).max(10000000),
  }),
  z.object({
    action: z.literal("budget"),
    campaignId,
    bus: cost.min(1),
    marketing: cost,
    overhead: cost,
    preparation: cost,
    perSeat: cost.max(1000000),
    feeBps: cost.max(10000),
  }),
  z.object({ action: z.literal("allow"), ...round, enable: z.boolean() }),
  z.object({
    action: z.literal("offline"),
    campaignId,
    code,
    channel,
    a: count,
    b: count,
    both: count,
  }),
  z.object({ action: z.literal("removeOffline"), campaignId, code }),
  z.object({ action: z.literal("announce"), campaignId, text: z.string().trim().max(300) }),
  z.object({ action: z.literal("link"), campaignId, tourId: id }),
  z.object({ action: z.literal("approve"), campaignId }),
  z.object({
    action: z.literal("reconcile"),
    campaignId,
    reservationId: id,
    result: z.enum(["cancelled", "paid"]),
  }),
]);
export type MemberAction = z.infer<typeof memberInput>;
export type MembershipAction = z.infer<typeof membershipInput>;
export type AdminAction = z.infer<typeof adminInput>;
export type GroupTab = "chat" | "money" | "members";
export type Channel = (typeof channels)[number];
type Demand = { a: number; b: number; both_days: number; channel: Channel };
export type GroupCounts = Demand & {
  group_id: string;
  name: string;
  responses: number;
  members: number;
  paid: number;
  pending: number;
  refunding: number;
  bupyeong: number;
  songnae: number;
  allowed: boolean;
  held: number;
  hold_until: string | null;
  stamps: number;
  gapyeong: number;
  gongju: number;
};
export type Campaign = {
  id: string;
  title: string;
  first: string;
  second: string;
  price: number;
  tourId: string | null;
};
export type Room = {
  leader: boolean;
  invite: string | null;
  size: number;
  preference: string;
  monthly: number | null;
  prepared: number | null;
  installments: number | null;
  notice: string;
  announcement: string;
  reminder: string | null;
  approved: boolean;
  date: string | null;
  status: string | null;
  counts: GroupCounts;
  vote: { days: number; pickup: "부평" | "송내" | "미정" } | null;
  members: { name: string; id: string | null; approved: boolean; me: boolean }[];
  expenses: { id: string; label: string; amount: number; people: number }[];
  posts: { id: string; nickname: string; body: string; sent_at: string; mine: boolean }[];
  mine: {
    number: string;
    state: "pending" | "paid" | "refunding";
    pickup: string;
    expiry: string | null;
    amount: number;
    stamp: boolean;
    city: string | null;
  } | null;
};
export type Workspace = {
  groups: { id: string; name: string; leader: boolean; approved: boolean }[];
  campaigns: Campaign[];
  room: Room | null;
  stamps: { id: string; title: string; region: string; date: string }[];
};
/** 초대 링크를 가진 사람에게 로그인 전에 보여 주는 내용. */
export type Invitation = {
  name: string;
  leader: string | null;
  members: number;
  trip: { title: string; first: string; second: string; price: number; date: string | null } | null;
};
export const tripSteps = ["모이기", "날짜 고르기", "각자 결제", "출발"] as const;
/** 지금 단계(0~3)와 맨 위에 보여 줄 안내. */
export function nextStep(
  r: Pick<Room, "leader" | "approved" | "date" | "status" | "vote" | "mine"> & { members: number },
  c: Pick<Campaign, "tourId" | "first">,
  today: string,
): { step: number; title: string; detail: string } {
  if (!c.tourId) {
    if (c.first <= today)
      return {
        step: 1,
        title: "날짜 고르기가 끝났어요",
        detail: "여행사가 출발일을 정하면 이 화면에 결제 버튼이 생겨요.",
      };
    if (r.leader && r.members <= 1)
      return {
        step: 0,
        title: "함께 갈 일행을 불러 주세요",
        detail: "초대 링크를 단체 대화방에 붙여 넣으면 돼요. 일행이 참여를 요청하면 승인해 주세요.",
      };
    return r.vote
      ? {
          step: 1,
          title: "답해 주셔서 고마워요",
          detail: "출발일이 정해지면 이 화면에 결제 버튼이 생겨요. 그 전에는 답을 바꿀 수 있어요.",
        }
      : {
          step: 1,
          title: "갈 수 있는 날을 골라 주세요",
          detail: "둘 다 골라도 돼요. 아직 결제하지 않아요.",
        };
  }
  if (r.status === "cancelled")
    return {
      step: 3,
      title: "이번 여행은 취소됐어요",
      detail: "결제한 여행비는 전액 환불돼요.",
    };
  if (r.status === "finished" || (r.date && r.date < today))
    return { step: 3, title: "여행을 마쳤어요", detail: "아래에서 다음 여행지를 골라 보세요." };
  if (r.mine?.state === "refunding")
    return {
      step: 2,
      title: "환불을 확인하고 있어요",
      detail: "여행사가 확인하고 있으니 다시 취소하지 않아도 돼요.",
    };
  if (r.mine?.state === "paid")
    return r.approved
      ? { step: 3, title: "출발이 확정됐어요", detail: "타는 곳과 시간을 확인해 주세요." }
      : {
          step: 3,
          title: "내 자리를 결제했어요",
          detail: "버스 전체 최소 인원이 모이면 출발이 확정돼요. 모자라면 전액 환불해 드려요.",
        };
  if (r.date && r.date <= today)
    return { step: 3, title: "오늘 출발하는 여행이에요", detail: "지금은 새로 예약할 수 없어요." };
  if (r.mine?.state === "pending")
    return {
      step: 2,
      title: "결제를 마쳐 주세요",
      detail: "기한이 지나면 잡아 둔 자리가 풀려요.",
    };
  return {
    step: 2,
    title: "출발일이 정해졌어요",
    detail: "함께 가려면 내 자리만 예약하고 결제해 주세요. 일행 몫은 각자 결제해요.",
  };
}
export type Budget = {
  price: number;
  bus: number;
  marketing: number;
  overhead: number;
  preparation: number;
  per_seat: number;
  fee_bps: number;
};
export type OpsCampaign = Budget & {
  id: string;
  title: string;
  first_day: string;
  second_day: string;
  tour_id: string | null;
  approved_at: string | null;
  announcement: string;
};
export type Ops = {
  campaigns: OpsCampaign[];
  groups: GroupCounts[];
  offline: (Demand & { code: string })[];
  tours: {
    id: string;
    title: string;
    date: string;
    price: number;
    seats: number;
    minimum: number;
  }[];
  stats: {
    approved?: boolean;
    paid: number;
    available: number;
    held: number;
    pending: number;
    refunding: number;
    boarded: number;
    balance: number;
    revenue: number;
    depart_date: string;
    status: string;
    min_departure_count: number;
  } | null;
  refunds: { id: string; number: string; amount: number; at: string }[];
};
export function tally(rows: Demand[]) {
  const first = rows.reduce((n, row) => n + row.a + row.both_days, 0);
  const second = rows.reduce((n, row) => n + row.b + row.both_days, 0);
  const firstTeams = rows.filter((r) => r.a + r.both_days > 0).length;
  const secondTeams = rows.filter((r) => r.b + r.both_days > 0).length;
  const a = first >= 18 && firstTeams >= 4,
    b = second >= 18 && secondTeams >= 4;
  return {
    first,
    second,
    firstTeams,
    secondTeams,
    unique: rows.reduce((n, r) => n + r.a + r.b + r.both_days, 0),
    preferred: a && (!b || first >= second) ? "first" : b ? "second" : null,
  };
}
export function forecast(c: Budget, people: number) {
  const gross = c.price * people;
  const balance =
    gross -
    Math.round((gross * c.fee_bps) / 10000) -
    c.per_seat * people -
    c.bus -
    c.marketing -
    c.overhead;
  return { gross, balance, afterSetup: balance - c.preparation };
}
export function funding(size: number, price: number, prepared: number, times: number) {
  const target = size * price,
    missing = Math.max(0, target - prepared);
  const each = Math.ceil(missing / (size * times));
  return { target, missing, each, extra: each * size * times - missing };
}
export function splitExpense(amount: number, people: number) {
  return { each: Math.floor(amount / people), extra: amount % people };
}
export const checkpoints = {
  outbound: "첫 탑승",
  south1: "남행 휴게소 1",
  south2: "남행 휴게소 2",
  return: "귀가 승차",
  north1: "북행 휴게소 1",
  north2: "북행 휴게소 2",
};
export type Leg = keyof typeof checkpoints;
export const legSchema = z.enum(["outbound", "south1", "south2", "return", "north1", "north2"]);
export const kst = (date: string) =>
  new Date(date).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? "").trim();
}

export function surveyMessage(
  c: Pick<OpsCampaign, "id" | "first_day" | "second_day" | "price" | "title">,
  origin: string,
) {
  const pilot = c.first_day === "2027-01-23" && c.title.includes("군산");
  return [
    "[유료여행 사전 조사] " + c.title,
    "재미로여행 담당자입니다. 일행과 함께하실 수 있는 날짜를 여쭙습니다.",
    formatFullDate(c.first_day) + " 또는 " + formatFullDate(c.second_day),
    "예상 여행비 1인 " +
      formatPrice(c.price) +
      (pilot ? " · 부평·송내 출발 · 점심 별도 1만~1만 5천 원 예상" : ""),
    pilot
      ? "근대역사박물관을 둘러보고 원도심에서 점심을 드신 뒤 초원사진관과 근대건축관에 들르는 일정입니다."
      : "",
    "예약금 없이 의견만 받습니다. 판매 일정과 출발 여부는 추후 안내합니다.",
    "총무님은 아래에서 모임을 만들고 일행에게만 초대 링크를 보내 주세요. 이미 초대받은 분은 받으신 링크로 참여해 주세요.",
    origin + "/groups?survey=" + c.id,
    "웹 투표가 어려우시면 모임 대표 한 분이 첫날만, 둘째 날만, 양일 가능 인원을 나눠 알려 주세요. 이미 투표한 분은 빼고 이름과 연락처는 댓글에 적지 마세요.",
  ]
    .filter(Boolean)
    .join("\n");
}
