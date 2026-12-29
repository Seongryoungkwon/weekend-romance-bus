import { ClubDirectory } from "./club-explore";
import { ClubPassport, TripPicker } from "./club-trips";
import { ClubWelcome } from "./club-welcome";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, Stamp, Users, CircleUserRound, LogOut, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "./ui/dropdown-menu";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getSurveyPreview } from "@/lib/survey-preview.functions";
import { formatFullDate, formatPrice } from "@/lib/format";
import { travelDb } from "@/lib/group-rpc";
import { startGoogleLogin } from "@/lib/google-login";
import { rememberAuthReturnPath, clearAuthReturnPath } from "@/lib/auth-return";
import {
  cancelMyTrip,
  changeMembership,
  getGroupRoom,
  updateGroup,
} from "@/lib/group-travel.functions";
import {
  str,
  memberInput,
  type GroupTab,
  type MemberAction,
  type MembershipAction,
} from "@/lib/group-travel";
import { Panel, FromChannel, field, action, ghost, note } from "@/components/group-ui";
import { GroupAccount } from "./group-account";
import { GroupWelcome } from "./group-welcome";
import { GroupIntro, InvitationCard } from "@/components/group-guide";
import { Confirm, GroupMenu } from "@/components/group-exit";
import { TravelRoom } from "@/components/travel-room";

import { ClubDashboard, ClubBenefits } from "./club-dashboard";
const optionalId = z.string().uuid().optional().catch(undefined);
const tabTitle: Record<GroupTab, string> = {
  chat: "모임 대화",
  money: "회비·정산",
  members: "멤버",
};
/** 휴대폰에서 앱 상단처럼 쓰는 줄. 왼쪽은 항상 한 단계 뒤로 갑니다. */
function GroupBar({
  title,
  back,
  contextual,
  children,
}: {
  title: string;
  back?: ReactNode;
  contextual?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={
        (contextual ? "" : "md:contents ") +
        "glass-surface sticky top-0 z-40 -mx-4 -mt-5 flex min-h-14 items-center gap-1 border-b px-2 md:static md:mx-0 md:mt-0 md:border-0 md:bg-transparent md:px-0 md:backdrop-blur-none"
      }
    >
      {back || (
        <Link to="/" aria-label="재미로여행 홈" className={backButton + " md:hidden"}>
          <ChevronLeft size={24} aria-hidden="true" />
        </Link>
      )}
      <h1
        className={"min-w-0 flex-1 truncate text-lg font-bold " + (contextual ? "" : "md:sr-only")}
      >
        {title}
      </h1>
      {children}
    </div>
  );
}
const backButton =
  "flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-secondary";
const params = z.object({ invite: optionalId, survey: optionalId, group: optionalId });
const keyFor = (club: boolean) => (club ? "jaemiro.club-invitation" : "jaemiro.group-invitation");
export function GroupSpace({ club = false }: { club?: boolean }) {
  const inviteKey = keyFor(club);
  const { invite, survey, group } = useSearch({ strict: false });
  const [uid, setUid] = useState<string | null>();
  const [joining, setJoining] = useState(false);
  const availability = useQuery({
    queryKey: ["travel-availability"],
    queryFn: async () => {
      // Probe the public aggregate with no tour IDs. No login or customer data is needed.
      const { error } = await travelDb(supabase).rpc("travel_inventory", { p_tours: [] });
      if (error?.code === "PGRST202") return false;
      if (error) throw new Error("모임 연결 상태를 확인할 수 없어요.");
      return true;
    },
    retry: false,
    refetchInterval: (q) => (q.state.data === false ? 60_000 : false),
  });
  const navigate = useNavigate();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setUid(s?.user.id ?? null);
      if (event === "SIGNED_OUT") {
        setJoining(false);
        sessionStorage.removeItem(inviteKey);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [inviteKey]);
  useEffect(() => {
    if (!uid) return;
    const pending = sessionStorage.getItem(inviteKey);
    sessionStorage.removeItem(inviteKey);
    if (!invite && !survey && !group && pending) {
      const query = params.parse(Object.fromEntries(new URLSearchParams(pending)));
      if (query.invite || query.survey || query.group)
        void navigate({ to: club ? "/club" : "/groups", search: query, replace: true });
    }
  }, [uid, invite, survey, group, navigate, club, inviteKey]);
  if (!club && !uid && !invite && !survey && !group) {
    return <GroupWelcome login={<SignIn club={false} invite={undefined} />} />;
  }
  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 pt-5 pb-24 md:pt-6">
      {!club ? (
        !(uid && availability.data) && <GroupBar title={invite ? "모임 초대" : "모임여행"} />
      ) : uid || !invite ? (
        <div className="flex items-center justify-between md:contents">
          <h1 className="flex items-center gap-2 text-xl font-bold md:sr-only">
            <Users size={21} className="text-primary" />
            재미로클럽
          </h1>
          <GroupAccount>
            {uid ? (
              <AccountMenu />
            ) : (
              !invite &&
              !survey &&
              !group && (
                <button
                  className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 font-semibold text-primary-foreground"
                  onClick={() => {
                    setJoining(!joining);
                    window.scrollTo({ top: 0 });
                  }}
                >
                  {joining ? "둘러보기" : "로그인"}
                </button>
              )
            )}
          </GroupAccount>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-3xl bg-navy px-6 py-7 text-navy-foreground sm:p-9">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-200">
            <Users size={19} />
            재미로클럽 · 우리 모임 관리
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            {invite ? "우리 모임에 초대받았어요" : "총무도 모임을 즐길 수 있게"}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-navy-foreground/85">
            매달 걷는 회비부터 다음 모임의 출석과 식비 정산까지, 회원들과 한곳에서 관리하세요. 여행
            예약 없이 바로 시작할 수 있어요.
          </p>
        </div>
      )}
      {club && !uid && !invite && !survey && !group && !joining ? (
        <>
          <ClubWelcome
            guest
            form={null}
            open={() => {
              setJoining(true);
              window.scrollTo({ top: 0 });
            }}
            close={() => setJoining(false)}
          />
          <h2 className="text-xl font-bold">날짜가 맞으면 일반 투어도 살펴보세요</h2>
          <p>아래는 일반 예약용 상품이에요. 모임여행과 별도로 예약해요.</p>
          <TripPicker members={4} />
          <div className="flex flex-wrap justify-between gap-3 text-sm font-semibold text-primary">
            <Link to="/groups">모임여행과 여행여권 보기 →</Link>
            <Link to="/privacy">개인정보 처리방침</Link>
          </div>
        </>
      ) : availability.isPending || uid === undefined ? (
        <p role="status">모임 연결 확인 중…</p>
      ) : !availability.data ? (
        <div className="grid gap-5 md:grid-cols-2">
          <Panel
            title={availability.isError ? "연결을 확인해 주세요" : "모임여행을 준비하고 있어요"}
          >
            <p className={note}>
              {availability.isError
                ? "모임 연결 상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요."
                : "지금은 모임을 만들거나 여행 투표에 참여할 수 없어요. 기존 예약은 예약번호와 연락처로 조회할 수 있어요."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/lookup" className={action}>
                기존 예약 조회
              </Link>
              <button
                className={ghost}
                disabled={availability.isFetching}
                onClick={() => void availability.refetch()}
              >
                다시 확인
              </button>
            </div>
          </Panel>
          {club ? <ClubBenefits /> : <GroupIntro />}
        </div>
      ) : uid ? (
        <Workspace
          key={uid + (survey ?? "") + (group ?? "")}
          club={club}
          uid={uid}
          invite={invite}
        />
      ) : (
        <>
          {survey && !invite && <SurveyPreview id={survey} />}
          <div className="grid items-start gap-6 md:grid-cols-2">
            <div className={joining ? "hidden md:block" : ""}>
              {invite ? (
                <InvitationCard invite={invite} survey={survey} club={club}>
                  <button
                    className={action + " min-h-13 w-full text-base md:hidden"}
                    onClick={() => setJoining(true)}
                  >
                    참여하기
                  </button>
                </InvitationCard>
              ) : club ? (
                <ClubBenefits />
              ) : (
                <GroupIntro />
              )}
            </div>
            <div
              className={joining || (club && !invite) ? "max-md:order-first" : "hidden md:block"}
            >
              {joining && (
                <button
                  className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold md:hidden"
                  onClick={() => setJoining(false)}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                  {invite ? "초대 내용 다시 보기" : "설명 다시 보기"}
                </button>
              )}
              <SignIn club={club} invite={invite} />
            </div>
          </div>
          {!club && !invite && !joining && (
            <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 border-t bg-card px-4 py-3 md:hidden">
              <button
                className={action + " min-h-13 w-full text-base"}
                onClick={() => {
                  setJoining(true);
                  window.scrollTo({ top: 0 });
                }}
              >
                모임 만들기 · 내 모임 열기
              </button>
              <p className={note + " mt-2 text-center"}>초대받았다면 받은 링크를 눌러 주세요</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
function SurveyPreview({ id }: { id: string }) {
  const read = useServerFn(getSurveyPreview);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["survey-preview", id],
    queryFn: () => read({ data: id }),
    retry: false,
    gcTime: 0,
    refetchInterval: 60_000,
  });
  if (isPending) return <p role="status">사전 조사 일정을 확인하고 있어요…</p>;
  if (isError)
    return (
      <p role="alert">
        조사 일정을 불러오지 못했어요.{" "}
        <button className={ghost} onClick={() => void refetch()}>
          다시 확인
        </button>
      </p>
    );
  if (!data)
    return (
      <p role="status">종료됐거나 유효하지 않은 조사예요. 모임에서 최신 일정을 확인해 주세요.</p>
    );
  return (
    <Panel
      title={data.title}
      extra={<span className="text-sm font-bold text-primary">사전 수요조사</span>}
    >
      <div className="flex flex-wrap gap-2">
        {[data.first, data.second].map((date) => (
          <time key={date} dateTime={date} className="rounded-lg bg-accent px-3 py-2 font-semibold">
            {formatFullDate(date)}
          </time>
        ))}
      </div>
      <p className="break-keep font-semibold">
        예상 여행비 1인 {formatPrice(data.price)}
        {data.first === "2027-01-23" && data.title.includes("군산") && (
          <span className="block mt-1 text-sm font-medium">
            부평·송내 출발 예정 · 점심 별도 1만~1만 5천 원 예상
          </span>
        )}
      </p>
      <p className={note}>
        두 날짜 모두 선택할 수 있어요. 지금은 예약금 없이 의견만 받으며 좌석과 출발은 확정되지
        않아요. 총무님은 로그인 후 모임을 만들고, 일행은 총무님의 초대 링크로 참여해 주세요.
      </p>
    </Panel>
  );
}

function SignIn({ invite, club }: { invite: string | undefined; club: boolean }) {
  const inviteKey = keyFor(club);
  const { survey, group } = useSearch({ strict: false });
  const [email, setEmail] = useState(""),
    [code, setCode] = useState(""),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false);
  async function login(google = false) {
    setBusy(true);
    try {
      if (google) {
        if (invite || survey || group) {
          const query = new URLSearchParams();
          if (group) query.set("group", group);
          if (invite) query.set("invite", invite);
          if (survey) query.set("survey", survey);
          sessionStorage.setItem(inviteKey, query.toString());
        } else sessionStorage.removeItem(inviteKey);
        rememberAuthReturnPath(club ? "/club" : "/groups");
        const r = await startGoogleLogin();
        if (r.error) throw r.error;
      } else if (!sent) {
        const r = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: location.href },
        });
        if (r.error) throw r.error;
        setSent(true);
      } else {
        const r = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: code.trim(),
          type: "email",
        });
        if (r.error) throw r.error;
      }
    } catch {
      if (google) {
        clearAuthReturnPath();
        sessionStorage.removeItem(inviteKey);
      }
      toast.error("로그인을 마치지 못했어요. 이메일 주소와 인증 번호를 다시 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title={invite ? "로그인하고 참여하기" : "로그인하고 시작하기"}>
      <p className={note}>
        {invite
          ? "로그인한 뒤 모임에서 쓸 별명을 적으면 참여 요청이 총무에게 전해져요."
          : "모임을 만들거나 내 모임을 열 때만 로그인해요. 일반 투어는 로그인 없이 예약할 수 있어요."}
      </p>
      <button className={ghost + " w-full"} disabled={busy} onClick={() => login(true)}>
        Google로 계속하기
      </button>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void login();
        }}
      >
        <label className="block text-sm font-semibold">
          이메일
          <input
            className={field}
            type="email"
            required
            value={email}
            disabled={sent}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />
        </label>
        {sent && (
          <label className="block text-sm font-semibold">
            이메일로 받은 인증번호
            <input
              className={field}
              autoComplete="one-time-code"
              inputMode="numeric"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <span className={note}>메일에 로그인 링크가 오면 해당 링크를 열어 주세요.</span>
          </label>
        )}
        <button disabled={busy} className={action + " w-full"}>
          {sent ? "인증하고 들어가기" : "이메일 인증 받기"}
        </button>
        {sent && (
          <button
            type="button"
            className={ghost}
            onClick={() => {
              setSent(false);
              setCode("");
            }}
          >
            다른 주소로 다시 받기
          </button>
        )}
      </form>
    </Panel>
  );
}

function Workspace({
  uid,
  invite,
  club,
}: {
  uid: string;
  invite: string | undefined;
  club: boolean;
}) {
  const navigate = useNavigate(),
    qc = useQueryClient();
  const { survey, group, tab } = useSearch({ strict: false });
  const [groupId, setGroup] = useState<string | null>(null),
    [campaignId, setCampaign] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const read = useServerFn(getGroupRoom),
    write = useServerFn(updateGroup),
    writeMembership = useServerFn(changeMembership),
    cancelBooking = useServerFn(cancelMyTrip);
  const query = useQuery({
    queryKey: ["travel", uid, groupId, campaignId],
    queryFn: () => read({ data: { groupId, campaignId } }),
    gcTime: 0,
    retry: false,
    refetchInterval: 20000,
  });
  const data = query.data;
  const current = data?.groups.find((g) => g.id === groupId);
  const campaign = data?.campaigns.find((c) => c.id === campaignId);
  useEffect(() => {
    if (!data) return;
    if (!club && !campaignId)
      setCampaign(data.campaigns.find((c) => c.id === survey)?.id ?? data.campaigns[0]?.id ?? null);
    if (!groupId)
      setGroup(
        data.groups.find((g) => g.approved && g.id === group)?.id ??
          data.groups.find((g) => g.approved)?.id ??
          null,
      );
  }, [campaignId, groupId, data, survey, club, group]);
  const mutation = useMutation({
    mutationFn: (input: MemberAction) => write({ data: memberInput.parse(input) }),
    onSuccess: async (id, input) => {
      if (input.action === "create") {
        setGroup(id);
        setCreating(false);
      }
      if (input.action === "join") {
        void navigate({ to: club ? "/club" : "/groups", search: { survey }, replace: true });
        toast.success("참여 요청을 보냈어요. 총무 승인 후 모임에 들어갈 수 있어요.");
      } else if (input.action !== "post") toast.success("반영했어요.", { duration: 1500 });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["travel", uid] }),
        qc.invalidateQueries({ queryKey: ["club", uid] }),
      ]);
    },
    onError: (e) => toast.error(e instanceof z.ZodError ? "입력한 값을 확인해 주세요." : e.message),
  });
  const send = async (v: MemberAction) => {
    try {
      await mutation.mutateAsync(v);
      return true;
    } catch {
      return false;
    }
  };
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["travel", uid] }),
      qc.invalidateQueries({ queryKey: ["club", uid] }),
    ]);
  const membership = useMutation({
    mutationFn: (input: MembershipAction) => writeMembership({ data: input }),
    onSuccess: async (_, input) => {
      if (input.action === "leave" || input.action === "disband") {
        // Close the room before refreshing. It can no longer be read.
        setGroup(null);
        void navigate({ to: club ? "/club" : "/groups", search: {}, replace: true });
      }
      toast.success(membershipDone[input.action]);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const change = (input: MembershipAction) =>
    membership.mutateAsync(input).then(
      () => true,
      () => false,
    );
  const cancellation = useMutation({
    mutationFn: (round: { groupId: string; campaignId: string }) => cancelBooking({ data: round }),
    onSuccess: ({ refund, transfer }) =>
      toast.success(
        refund > 0
          ? `예약을 취소했어요. 환불 금액은 ${formatPrice(refund)}이에요.${transfer ? " 환불받을 계좌를 화면 맨 아래 문의처로 알려 주세요." : ""}`
          : "예약을 취소했어요.",
      ),
    onError: (e) => toast.error(e.message),
    onSettled: refresh,
  });
  const cancelTrip = async () => {
    if (!groupId || !campaignId) return false;
    return cancellation.mutateAsync({ groupId, campaignId }).then(
      () => true,
      () => false,
    );
  };
  const busy = mutation.isPending || membership.isPending || cancellation.isPending;
  const bar = !club && <GroupBar title="모임여행" />;
  if (query.isError)
    return (
      <>
        {bar}
        <Panel title="모임을 열지 못했어요">
          <button
            className={ghost}
            onClick={() => {
              setCampaign(null);
              setGroup(null);
              void query.refetch();
            }}
          >
            다시 불러오기
          </button>
        </Panel>
      </>
    );
  if (data && survey && !invite && !data.campaigns.some((c) => c.id === survey))
    return (
      <>
        {bar}
        <Panel title="조사 링크를 찾을 수 없어요">
          <Link to="/groups" search={{}} className={ghost}>
            내 모임으로 이동
          </Link>
        </Panel>
      </>
    );
  if (
    !data ||
    (!club && !campaignId && data.campaigns.length > 0) ||
    (!groupId && data.groups.some((g) => g.approved))
  )
    return (
      <>
        {bar}
        <p role="status">모임을 불러오는 중…</p>
      </>
    );
  const waiting = data.groups.filter((g) => !g.approved);
  const list = data.groups.filter((g) => g.approved);
  const menu = current && !invite && (
    <GroupMenu
      key={current.id}
      groupId={current.id}
      name={current.name}
      leader={current.leader}
      room={data.room}
      campaign={campaign}
      busy={busy}
      send={send}
      change={change}
      cancelTrip={cancelTrip}
    />
  );
  const inRoom = !club && !invite && !!tab && !!current;

  const roomFirst = !club && !invite && !!current;
  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <button className={ghost} onClick={() => setCreating(!creating)}>
        {creating ? "닫기" : "+ 모임 만들기"}
      </button>
      <button
        className={ghost}
        onClick={() => {
          void query.refetch();
          void qc.invalidateQueries({ queryKey: ["club", uid] });
        }}
      >
        새로고침
      </button>

      {club && menu}
    </div>
  );
  const createForm = (creating || (!club && !invite && !data.groups.length)) && (
    <Panel title="새 모임 만들기">
      <form
        className="grid gap-4 text-sm font-semibold sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void send({
            action: "create",
            name: str(f, "name"),
            nickname: str(f, "nickname"),
            channel: str(f, "channel") as MemberActionChannel,
            size: Number(f.get("size")),
            monthly: Number(f.get("monthly")),
            preference: str(f, "preference"),
          });
        }}
      >
        <label>
          모임 이름
          <input
            className={field}
            required
            maxLength={36}
            name="name"
            placeholder="예) 행복한 여섯 친구"
          />
        </label>
        <label>
          내 별명
          <input
            className={field}
            required
            maxLength={16}
            name="nickname"
            placeholder="모임장 별명"
          />
        </label>
        <label>
          평소 모임 인원
          <input
            className={field}
            name="size"
            type="number"
            min={1}
            max={100}
            defaultValue={6}
            required
          />
        </label>
        <FromChannel />
        <label>
          월 회비 (원) · 선택
          <input
            className={field}
            name="monthly"
            type="number"
            min={0}
            max={10000000}
            defaultValue={0}
          />
        </label>
        <label>
          {club ? "모임 소개 · 선택" : "선호하는 여행 · 선택"}
          <input
            className={field}
            name="preference"
            placeholder={
              club ? "매월 둘째 주 토요일 · 사진 모임" : "부평 출발 · 2개월마다 · 사진과 맛집"
            }
            maxLength={80}
          />
        </label>
        <button className={action + " sm:col-span-2"} disabled={mutation.isPending}>
          무료 모임 만들기
        </button>
      </form>
    </Panel>
  );
  const directory = club && !invite && (
    <>
      <ClubDirectory uid={uid} groups={data.groups} current={current} choose={setGroup} />
      <ClubPassport stamps={data.stamps} />
    </>
  );
  if (club && !invite && data.groups.length === 0) {
    return (
      <>
        <ClubWelcome
          form={createForm}
          open={() => setCreating(true)}
          close={() => setCreating(false)}
        />
        {!creating && directory}
        <div className="flex justify-between text-sm text-muted-foreground">
          <button className="min-h-11" onClick={() => void refresh()}>
            새로고침
          </button>
        </div>
      </>
    );
  }
  return (
    <div className="space-y-5">
      {!club && (
        <GroupBar
          contextual={!!current || !!invite}
          title={invite ? "모임 초대" : inRoom ? tabTitle[tab] : (current?.name ?? "모임여행")}
          back={
            inRoom && (
              <Link
                to="/groups"
                search={{ survey, group }}
                replace
                aria-label="모임 일정으로 돌아가기"
                className={backButton}
              >
                <ChevronLeft size={24} aria-hidden="true" />
              </Link>
            )
          }
        >
          {menu}
          <GroupAccount>
            <AccountMenu />
          </GroupAccount>
        </GroupBar>
      )}
      {!roomFirst && !invite && toolbar}
      {invite && (
        <InvitationCard invite={invite} survey={survey} club={club}>
          <form
            className="flex flex-wrap gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send({
                action: "join",
                invite,
                nickname: str(new FormData(e.currentTarget), "nickname"),
              });
            }}
          >
            <input
              className={field + " mt-0 flex-1 basis-40"}
              name="nickname"
              required
              maxLength={16}
              aria-label="모임에서 쓸 별명"
              placeholder="모임에서 쓸 별명"
            />
            <button className={action} disabled={mutation.isPending}>
              참여 요청하기
            </button>
            <Link className={ghost} to={club ? "/club" : "/groups"} search={{}}>
              참여하지 않기
            </Link>
          </form>
        </InvitationCard>
      )}
      {waiting.map((g) => (
        <div key={g.id} className="space-y-3 rounded-xl bg-accent p-4 text-sm">
          <p className="font-bold">{g.name} · 총무 승인을 기다리고 있어요</p>
          <p className={note}>
            승인되면 이 화면에 모임이 열려요. 오래 걸리면 총무에게 직접 알려 주세요.
          </p>
          <Confirm
            title="참여 요청을 취소할까요?"
            detail="다시 참여하려면 초대 링크로 새로 요청하면 돼요."
            label="요청 취소하기"
            className={ghost}
            disabled={busy}
            run={() => void change({ action: "cancelJoin", groupId: g.id })}
          >
            참여 요청 취소
          </Confirm>
        </div>
      ))}
      {!roomFirst && createForm}
      {directory}
      {!club && list.length > 0 && (list.length > 1 || data.campaigns.length > 1) && (
        <div className="grid grid-cols-1 gap-3 text-sm font-bold sm:grid-cols-2">
          {list.length > 1 && (
            <label>
              내 모임
              <select
                className={field}
                value={groupId ?? ""}
                onChange={(e) => setGroup(e.target.value)}
              >
                {list.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                    {g.leader ? " · 총무" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!club && data.campaigns.length > 1 && (
            <label>
              여행 선택
              <select
                className={field}
                value={campaignId ?? ""}
                onChange={(e) => setCampaign(e.target.value)}
              >
                {data.campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.first.slice(0, 7)} · {c.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      {club && current && (
        <ClubDashboard
          key={current.id}
          groupId={current.id}
          uid={uid}
          send={send}
          pending={mutation.isPending}
        />
      )}
      {!club && current && campaign && data.room && (
        <TravelRoom
          key={current.id + campaign.id}
          groupId={current.id}
          room={data.room}
          campaign={campaign}
          send={send}
          change={change}
          busy={busy}
          tab={tab}
        />
      )}
      {!club && !current && !invite && <GroupIntro />}
      {roomFirst && !inRoom && (
        <>
          <Link className={ghost + " w-full md:w-auto"} to="/club" search={{ group: current.id }}>
            재미로클럽 · 회원과 회비 관리 →
          </Link>
          {toolbar}
          {createForm}
        </>
      )}
      {!club && !inRoom && (
        <Panel
          title="나의 여행여권"
          extra={
            <strong className="text-primary">
              {data.stamps.length}회 · {new Set(data.stamps.map((s) => s.region)).size}개 지역
            </strong>
          }
        >
          {!data.stamps.length ? (
            <p className={note}>
              모임에서 본인 이름으로 결제하고 출발과 귀가 탑승 확인을 마치면 여기에 기록돼요.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.stamps.map((s) => (
                <div key={s.id} className="flex items-center gap-4 rounded-2xl bg-accent p-4">
                  <Stamp className="size-12 -rotate-12 rounded-full border-2 border-current p-2 text-primary" />
                  <div>
                    <b>
                      {s.region} · {s.date}
                    </b>
                    <p className={note}>{s.title}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
const membershipDone: Record<MembershipAction["action"], string> = {
  cancelJoin: "참여 요청을 취소했어요.",
  leave: "모임에서 나왔어요.",
  remove: "모임에서 내보냈어요.",
  transfer: "총무를 넘겼어요.",
  disband: "모임을 없앴어요.",
  removePost: "글을 지웠어요.",
};
type MemberActionChannel = Extract<MemberAction, { action: "create" }>["channel"];

function AccountMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full px-2 text-sm font-semibold hover:bg-secondary lg:text-base">
        <CircleUserRound size={19} />내 계정
        <ChevronDown size={15} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          className="min-h-11"
          onSelect={async () => {
            const { error } = await supabase.auth.signOut();
            if (error) toast.error("로그아웃하지 못했어요. 다시 시도해 주세요.");
          }}
        >
          <LogOut size={16} />
          로그아웃
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
