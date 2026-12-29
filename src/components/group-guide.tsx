import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { formatFullDate, formatPrice } from "@/lib/format";
import { tripSteps } from "@/lib/group-travel";
import { getInvitation } from "@/lib/group-travel.functions";
import { REFUND_POLICY_RULES } from "@/lib/refund-policy";
import { cn } from "@/lib/utils";
import { ghost, note } from "./group-ui";

const steps = [
  ["한 명이 모임을 만들어요", "만든 사람이 총무예요. 만드는 건 무료예요.", "bg-primary text-white"],
  ["초대 링크로 일행을 불러요", "총무가 승인하면 모임에 들어와요.", "bg-stage-likely text-white"],
  [
    "갈 수 있는 날을 골라요",
    "이때는 돈을 내지 않아요.",
    "bg-stage-recruiting text-stage-recruiting-foreground",
  ],
  [
    "날짜가 정해지면 각자 결제해요",
    "총무가 여행비를 걷지 않아도 돼요.",
    "bg-stage-confirmed text-white",
  ],
] as const;

export function GroupIntro({ className }: { className?: string }) {
  return (
    <section className={cn("space-y-5 break-keep", className)}>
      <div>
        <h2 className="text-2xl leading-snug font-extrabold tracking-tight">
          아는 사람끼리 모여
          <br />
          버스로 떠나는 당일 여행
        </h2>
        <p className={cn(note, "mt-2 text-base")}>
          친구, 동호회, 교회 모임이 한 팀이 되고 버스는 다른 팀과 함께 타요.
        </p>
      </div>
      <ol className="space-y-4">
        {steps.map(([title, detail, color], i) => (
          <li key={title} className="flex gap-3">
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full font-extrabold",
                color,
              )}
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <div>
              <b>{title}</b>
              <p className={note}>{detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <dl className="divide-y divide-border rounded-2xl bg-secondary px-4">
        {(
          [
            ["우리 일행이 적으면", "괜찮아요. 버스 전체로 세요"],
            ["버스 인원이 모자라면", "전액 환불"],
            ["못 가게 되면", "각자 취소"],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 py-3 text-sm">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-right font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <GroupQuestions />
    </section>
  );
}

function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-b border-border last:border-0">
      <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          size={18}
          className="shrink-0 text-muted-foreground group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className={cn(note, "space-y-2 pb-4 text-base sm:text-lg")}>{children}</div>
    </details>
  );
}

export function GroupQuestions() {
  return (
    <div>
      <Question title="돈은 언제 내나요?">
        <p>
          모임을 만들고 날짜를 고를 때는 내지 않아요. 여행사가 출발일을 정하면 모임 화면에 예약
          버튼이 생기고, 그때 본인 자리만 결제해요.
        </p>
        <p>
          한 사람이 일행 몫까지 내고 싶다면 투어 찾기에서 인원을 골라 예약하세요. 이 예약은 모임
          화면의 인원에는 나타나지 않아요.
        </p>
      </Question>
      <Question title="취소하면 얼마를 돌려받나요?">
        <ul className="list-disc space-y-1 pl-5">
          {REFUND_POLICY_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <p>내 자리를 취소해도 다른 일행의 예약은 바뀌지 않아요.</p>
      </Question>
      <Question title="모임에서 나갈 수 있나요?">
        <p>
          모임 화면의 더보기에서 언제든 나갈 수 있어요. 예약한 여행이 남아 있으면 먼저 취소해야
          해요. 총무는 다른 분에게 총무를 넘긴 뒤 나갈 수 있어요.
        </p>
      </Question>
      <Question title="일행에게 무엇이 보이나요?">
        <p>
          별명과 내가 쓴 글, 모임 전체의 날짜 답변과 결제 인원 수가 보여요. 전화번호와 이메일은
          보이지 않아요. <Link to="/privacy">개인정보 처리방침</Link>
        </p>
      </Question>
    </div>
  );
}

export function InvitationCard({
  invite,
  survey,
  club,
  children,
}: {
  invite: string;
  survey: string | undefined;
  club: boolean;
  children: ReactNode;
}) {
  const read = useServerFn(getInvitation);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["invitation", invite, survey],
    queryFn: () => read({ data: { invite, survey: survey ?? null } }),
    retry: false,
    gcTime: 0,
  });
  if (isPending) return <p role="status">초대 내용을 확인하고 있어요…</p>;
  if (isError)
    return (
      <div role="alert" className="space-y-3">
        <p>초대 내용을 불러오지 못했어요.</p>
        <button className={ghost} onClick={() => void refetch()}>
          다시 확인
        </button>
      </div>
    );
  const invitation = data.invitation;
  if (data.ready && !invitation)
    return (
      <div role="alert" className="space-y-3 break-keep">
        <h2 className="text-2xl font-extrabold">쓸 수 없는 초대 링크예요</h2>
        <p className={note}>
          총무가 링크를 새로 만들었거나 모임이 없어졌어요. 총무에게 새 링크를 받아 주세요.
        </p>
        <Link to={club ? "/club" : "/groups"} search={{}} className={ghost}>
          {club ? "재미로클럽 보기" : "모임여행 알아보기"}
        </Link>
      </div>
    );
  const trip = invitation?.trip;
  return (
    <div className="space-y-4 break-keep">
      <div>
        <h2 className="text-2xl leading-snug font-extrabold tracking-tight">
          {invitation ? (
            <>
              {invitation.name}
              <br />
              모임에 초대받았어요
            </>
          ) : (
            "모임에 초대받았어요"
          )}
        </h2>
        {invitation && (
          <p className={cn(note, "mt-1.5")}>
            {invitation.leader && `총무 ${invitation.leader} · `}지금 {invitation.members}명 참여 중
          </p>
        )}
      </div>
      {trip && (
        <dl className="space-y-2.5 rounded-2xl bg-secondary p-4 text-sm">
          <dt className="sr-only">여행</dt>
          <dd className="text-base font-bold">{trip.title}</dd>
          <div className="flex justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">{trip.date ? "출발일" : "후보 날짜"}</dt>
            <dd className="text-right font-bold">
              {trip.date ? (
                formatFullDate(trip.date)
              ) : (
                <>
                  {formatFullDate(trip.first)}
                  <br />
                  {formatFullDate(trip.second)}
                </>
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">
              {trip.date ? "여행비" : "예상 여행비"}
            </dt>
            <dd className="text-right font-bold">1인 {formatPrice(trip.price)}</dd>
          </div>
        </dl>
      )}
      <div className="rounded-2xl bg-accent p-4">
        <b>지금 참여해도 돈은 내지 않아요</b>
        <p className={cn(note, "mt-1")}>
          {club
            ? "참여를 요청하면 총무가 승인해요. 회비는 총무의 안내에 따라 따로 내면 돼요."
            : trip?.date
              ? "참여를 요청하고 총무가 승인하면, 본인 자리를 예약하고 결제할 수 있어요."
              : "참여 요청, 총무 승인, 날짜 고르기 순서예요. 출발일이 정해지면 그때 본인 자리만 결제해요."}
        </p>
      </div>
      {children}
      <p className={note}>
        일행에게는 별명과 내가 쓴 글이 보여요. 전화번호와 이메일은 보이지 않아요.
      </p>
    </div>
  );
}

export function TripProgress({ step }: { step: number }) {
  return (
    <ol className="grid grid-cols-4 gap-1.5 text-center text-xs font-bold sm:text-sm">
      {tripSteps.map((label, i) => (
        <li
          key={label}
          aria-current={i === step ? "step" : undefined}
          className={
            i < step
              ? "text-stage-confirmed"
              : i === step
                ? "text-primary"
                : "text-muted-foreground"
          }
        >
          <span
            className={cn(
              "mb-1.5 block h-1.5 rounded-full",
              i < step ? "bg-stage-confirmed" : i === step ? "bg-primary" : "bg-border",
            )}
          />
          {label}
        </li>
      ))}
    </ol>
  );
}
