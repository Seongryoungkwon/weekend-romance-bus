import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatPrice } from "@/lib/format";
import type { Campaign, MemberAction, MembershipAction, Room } from "@/lib/group-travel";
import { REFUND_POLICY_RULES, fullRefund, quoteRefund } from "@/lib/refund-policy";
import { koreaToday } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { action, field, ghost, note } from "./group-ui";

const danger = cn(ghost, "w-full text-destructive");

export function Confirm({
  title,
  detail,
  label,
  className,
  disabled,
  run,
  children,
}: {
  title: string;
  detail: string;
  label: string;
  className: string;
  disabled?: boolean;
  run: () => void;
  children: ReactNode;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" className={className} disabled={disabled}>
          {children}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{detail}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>돌아가기</AlertDialogCancel>
          <AlertDialogAction onClick={run}>{label}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type Props = {
  groupId: string;
  name: string;
  leader: boolean;
  busy: boolean;
  room?: Room | null | undefined;
  campaign?: Campaign | undefined;
  send: (input: MemberAction) => Promise<boolean>;
  change: (input: MembershipAction) => Promise<boolean>;
  cancelTrip: () => Promise<boolean>;
};

export function GroupMenu(props: Props) {
  const [open, setOpen] = useState(false);
  const done = (ok: Promise<boolean>) => void ok.then((yes) => yes && setOpen(false));
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold hover:bg-secondary">
        <MoreHorizontal size={18} aria-hidden="true" />
        더보기
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[88dvh] max-w-lg space-y-3 overflow-y-auto rounded-t-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] break-keep"
      >
        <SheetHeader className="text-left">
          <SheetTitle className="text-xl font-extrabold">무엇을 도와드릴까요?</SheetTitle>
          <SheetDescription>{props.name}</SheetDescription>
        </SheetHeader>
        <SkipTrip {...props} done={done} />
        <LeaveGroup {...props} done={done} />
      </SheetContent>
    </Sheet>
  );
}

type Inner = Props & { done: (ok: Promise<boolean>) => void };

function Option({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border border-border p-4">
      <h3 className="font-bold">{title}</h3>
      {children}
    </section>
  );
}

function SkipTrip({ groupId, room, campaign, busy, send, cancelTrip, done }: Inner) {
  if (!room || !campaign) return null;
  const mine = room.mine;
  if (mine?.state === "refunding")
    return (
      <Option title="이번 여행은 환불을 확인하고 있어요">
        <p className={note}>여행사가 확인하고 있으니 다시 취소하지 않아도 돼요.</p>
      </Option>
    );
  if (mine && room.status !== "finished") {
    const quote =
      room.status === "cancelled" ? fullRefund(mine.amount) : quoteRefund(mine.amount, room.date);
    const paid = mine.state === "paid";
    return (
      <Option title="이번 여행만 빠질래요">
        <p className={note}>
          모임에는 그대로 남아요. 내 자리만 취소되고 다른 일행의 예약은 바뀌지 않아요.
        </p>
        {paid && (
          <div className="rounded-xl bg-secondary p-3 text-sm">
            <p className="flex justify-between gap-3">
              <span>지금 취소하면</span>
              <b className={quote.amount ? "text-stage-confirmed" : "text-destructive"}>
                {quote.amount ? `${formatPrice(quote.amount)} 환불` : "환불 없음"}
              </b>
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
              {REFUND_POLICY_RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        )}
        <Confirm
          title="내 예약을 취소할까요?"
          detail={
            paid
              ? `취소하면 자리가 바로 풀리고 되돌릴 수 없어요. 환불 금액은 ${formatPrice(quote.amount)}이에요.`
              : "취소하면 잡아 둔 자리가 바로 풀려요. 아직 결제하지 않아 환불할 금액은 없어요."
          }
          label="예약 취소하기"
          className={action + " w-full"}
          disabled={busy}
          run={() => done(cancelTrip())}
        >
          내 예약 취소하기
        </Confirm>
      </Option>
    );
  }
  if (!campaign.tourId && campaign.first > koreaToday() && room.vote?.days)
    return (
      <Option title="이번 여행만 빠질래요">
        <p className={note}>
          모임에는 그대로 남고, 날짜 답변만 "이번에는 어려워요"로 바뀌어요. 날짜를 정하기 전에는
          다시 바꿀 수 있어요.
        </p>
        <button
          type="button"
          className={ghost + " w-full"}
          disabled={busy}
          onClick={() =>
            done(
              send({
                groupId,
                campaignId: campaign.id,
                action: "vote",
                days: 0,
                pickup: room.vote?.pickup ?? "미정",
              }),
            )
          }
        >
          이번에는 빠지기
        </button>
      </Option>
    );
  return null;
}

function LeaveGroup({ groupId, name, leader, room, busy, change, done }: Inner) {
  const [next, setNext] = useState("");
  const [typed, setTyped] = useState("");
  if (!leader) {
    const booked =
      !!room?.mine &&
      (room.mine.state === "refunding" ||
        (room.status !== "cancelled" &&
          room.status !== "finished" &&
          !!room.date &&
          room.date >= koreaToday()));
    return (
      <Option title="모임에서 나갈래요">
        <p className={note}>
          대화와 일정이 더는 보이지 않고, 내가 쓴 여행 대화와 날짜 답변은 지워져요. 회비 기록이
          있으면 총무 장부에 별명과 금액은 남아요. 여행여권 도장은 그대로 있어요.
        </p>
        {booked && (
          <p className="text-sm font-semibold">예약한 여행을 먼저 취소해야 나갈 수 있어요.</p>
        )}
        <Confirm
          title={`${name}에서 나갈까요?`}
          detail="다시 들어오려면 초대 링크로 참여를 요청하고 총무의 승인을 받아야 해요."
          label="모임 나가기"
          className={danger}
          disabled={busy || booked}
          run={() => done(change({ action: "leave", groupId }))}
        >
          모임 나가기
        </Confirm>
      </Option>
    );
  }
  if (!room)
    return (
      <Option title="총무 넘기기와 모임 없애기">
        <p className={note}>모임여행 화면의 더보기에서 할 수 있어요.</p>
        <Link to="/groups" search={{ group: groupId }} className={ghost + " w-full"}>
          모임여행으로 이동
        </Link>
      </Option>
    );
  const others = room.members.filter((m) => m.approved && !m.me && m.id);
  const target = others.find((m) => m.id === next);
  return (
    <>
      <Option title="총무를 넘길래요">
        <p className={note}>
          새 총무가 초대, 승인, 장부를 맡아요. 넘긴 뒤에는 일반 회원이 되고 모임에서 나갈 수 있어요.
        </p>
        {others.length ? (
          <>
            <select
              className={field}
              aria-label="새 총무"
              value={next}
              onChange={(e) => setNext(e.target.value)}
            >
              <option value="">새 총무를 골라 주세요</option>
              {others.map((m) => (
                <option key={m.id} value={m.id ?? ""}>
                  {m.name}
                </option>
              ))}
            </select>
            <Confirm
              title={`${target?.name ?? ""} 님에게 총무를 넘길까요?`}
              detail="바로 바뀌어요. 다시 맡으려면 새 총무가 넘겨줘야 해요."
              label="총무 넘기기"
              className={ghost + " w-full"}
              disabled={busy || !target}
              run={() =>
                target?.id && done(change({ action: "transfer", groupId, member: target.id }))
              }
            >
              총무 넘기기
            </Confirm>
          </>
        ) : (
          <p className="text-sm font-semibold">아직 넘겨받을 일행이 없어요.</p>
        )}
      </Option>
      <Option title="모임을 없앨래요">
        <p className={note}>
          일행 모두의 대화, 날짜 답변, 재미로클럽의 회비 장부까지 지워지고 되돌릴 수 없어요. 장부가
          필요하면 재미로클럽에서 먼저 저장하세요. 예약한 일행이 있으면 없앨 수 없어요.
        </p>
        <label className="block text-sm font-semibold">
          확인을 위해 모임 이름을 적어 주세요
          <input
            className={field}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={name}
          />
        </label>
        <Confirm
          title={`${name} 모임을 없앨까요?`}
          detail="모든 일행의 기록이 함께 지워지고 되돌릴 수 없어요."
          label="모임 없애기"
          className={danger}
          disabled={busy || typed.trim() !== name}
          run={() => done(change({ action: "disband", groupId }))}
        >
          모임 없애기
        </Confirm>
      </Option>
    </>
  );
}
