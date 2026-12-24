import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search, Settings } from "lucide-react";
import { toast } from "sonner";
import { AdminPaymentSettings } from "@/components/admin-payment-settings";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  cancelReservationByAdmin,
  completeRefundByAdmin,
  confirmDepositByAdmin,
  listReservationsForAdmin,
} from "@/lib/admin-reservations.functions";
import {
  canConfirmDeposit,
  reservationStateLabel,
  type AdminReservation,
  type AdminReservationFilter,
} from "@/lib/bank-transfer";
import { formatDeadline, formatFullDate, formatPhone, formatPrice } from "@/lib/format";
import { quoteRefund } from "@/lib/refund-policy";

const FILTERS: { key: AdminReservationFilter; label: string }[] = [
  { key: "deposit", label: "입금 확인" },
  { key: "refund", label: "환불 송금" },
  { key: "paid", label: "결제 완료" },
  { key: "cancelled", label: "취소" },
  { key: "all", label: "전체" },
];

type Action = { kind: "confirm" | "cancel" | "refunded"; row: AdminReservation };

/** 예약 목록에서 입금 확인, 예약 취소, 환불 송금 완료를 처리합니다. */
export function AdminReservations() {
  const list = useServerFn(listReservationsForAdmin);
  const confirm = useServerFn(confirmDepositByAdmin);
  const cancel = useServerFn(cancelReservationByAdmin);
  const complete = useServerFn(completeRefundByAdmin);
  const qc = useQueryClient();
  const [filter, setFilter] = useState<AdminReservationFilter>("deposit");
  const [word, setWord] = useState("");
  const [query, setQuery] = useState("");
  const [settings, setSettings] = useState(false);
  const [action, setAction] = useState<Action | null>(null);
  const [refund, setRefund] = useState<"policy" | "full">("policy");

  const q = useQuery({
    queryKey: ["admin-reservations", filter, query],
    queryFn: () => list({ data: { filter, query } }),
    retry: false,
  });

  const run = useMutation({
    mutationFn: async ({ kind, row }: Action): Promise<string> => {
      const { reservationNumber } = row;
      if (kind === "confirm") {
        await confirm({ data: { reservationNumber, amount: row.totalPrice } });
        return "입금을 확인하고 예약을 확정했어요.";
      }
      if (kind === "refunded") {
        await complete({ data: { reservationNumber } });
        return "송금 완료로 표시했어요.";
      }
      const r = await cancel({ data: { reservationNumber, refund } });
      if (r.transfer)
        return `예약을 취소했어요. 환불금 ${formatPrice(r.refundAmount)}을 직접 송금해 주세요.`;
      return r.refundAmount > 0
        ? `예약을 취소하고 ${formatPrice(r.refundAmount)}을 환불했어요.`
        : "예약을 취소했어요.";
    },
    onSuccess: (message) => {
      setAction(null);
      toast.success(message);
    },
    onError: (e) => toast.error(e.message),
    onSettled: () =>
      Promise.all(
        ["admin-reservations", "tours", "tour", "tour-rounds"].map((key) =>
          qc.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });

  function open(kind: Action["kind"], row: AdminReservation) {
    setRefund("policy");
    setAction({ kind, row });
  }

  const count = (key: AdminReservationFilter) =>
    key === "deposit" ? q.data?.counts.deposit : key === "refund" ? q.data?.counts.refund : 0;

  return (
    <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <h2 className="text-lg font-bold">예약 · 입금</h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={settings}
          onClick={() => setSettings((v) => !v)}
        >
          <Settings className="h-3.5 w-3.5" aria-hidden="true" /> 결제 방식 · 계좌
        </Button>
      </div>
      {settings && <AdminPaymentSettings />}

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="예약 상태">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`min-h-11 cursor-pointer rounded-lg border px-3.5 text-sm font-semibold ${
              filter === f.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-secondary"
            }`}
          >
            {f.label}
            {!!count(f.key) && <span className="ml-1.5 tabular-nums">{count(f.key)}</span>}
          </button>
        ))}
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(word.trim());
        }}
      >
        <Input
          aria-label="예약 검색"
          className="h-11"
          value={word}
          maxLength={40}
          placeholder="예약번호, 이름, 입금자명, 연락처"
          onChange={(e) => {
            setWord(e.target.value);
            if (!e.target.value) setQuery("");
          }}
        />
        <Button type="submit" variant="outline" className="h-11">
          <Search className="h-4 w-4" aria-hidden="true" /> 검색
        </Button>
      </form>

      {q.isError ? (
        <p role="alert" className="mt-4 text-sm">
          예약 목록을 읽지 못했어요.{" "}
          <button type="button" className="underline" onClick={() => void q.refetch()}>
            다시 시도
          </button>
        </p>
      ) : !q.data ? (
        <p role="status" className="mt-4 text-sm">
          예약을 불러오는 중…
        </p>
      ) : q.data.rows.length === 0 ? (
        <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
          해당하는 예약이 없습니다.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border tabular-nums">
          {q.data.rows.map((r) => (
            <ReservationItem key={r.reservationNumber} row={r} onAction={open} />
          ))}
        </ul>
      )}
      {q.data?.rows.length === 100 && (
        <p className="mt-3 text-xs text-muted-foreground">
          최근 100건만 보여줍니다. 더 오래된 예약은 검색해 주세요.
        </p>
      )}

      <AlertDialog open={!!action} onOpenChange={(o) => !o && !run.isPending && setAction(null)}>
        <AlertDialogContent>
          {action && <ActionDialog action={action} refund={refund} onRefundChange={setRefund} />}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={run.isPending}>돌아가기</AlertDialogCancel>
            <Button
              type="button"
              variant={action?.kind === "cancel" ? "destructive" : "default"}
              disabled={run.isPending}
              onClick={() => action && run.mutate(action)}
            >
              {run.isPending
                ? "처리 중..."
                : action?.kind === "confirm"
                  ? "입금 확인 · 예약 확정"
                  : action?.kind === "refunded"
                    ? "송금했습니다"
                    : "예약 취소"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function ReservationItem({
  row: r,
  onAction,
}: {
  row: AdminReservation;
  onAction: (kind: Action["kind"], row: AdminReservation) => void;
}) {
  const lateDeposit =
    r.status === "cancelled" && r.paymentStatus === "expired" && !!r.depositReportedAt;
  const urgent = lateDeposit || r.refundTransfer === "needed";
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-4">
      <div className="min-w-0 space-y-0.5 text-sm">
        <p className={`font-bold ${urgent ? "text-destructive" : "text-primary"}`}>
          {reservationStateLabel(r)}
        </p>
        <p className="font-semibold">
          {r.customerName} · {r.headcount}명 · {formatPrice(r.totalPrice)}
        </p>
        <p className="text-muted-foreground">
          {formatFullDate(r.departDate)} {r.tourTitle}
        </p>
        <p className="text-muted-foreground">
          <span className="font-mono">{r.reservationNumber}</span> · {formatPhone(r.phone)}
        </p>
        {r.depositorName && (
          <p>
            입금자명 <strong>{r.depositorName}</strong>
            {r.depositReportedAt && ` · ${formatDeadline(r.depositReportedAt)} 알림`}
          </p>
        )}
        {r.status === "pending" && r.holdExpiresAt && (
          <p className="text-muted-foreground">{formatDeadline(r.holdExpiresAt)}에 자동 취소</p>
        )}
        {r.refundAmount > 0 && (
          <p>
            환불 {formatPrice(r.refundAmount)} ({r.refundRate}%)
          </p>
        )}
        {r.cancelReason && <p className="text-muted-foreground">{r.cancelReason}</p>}
        {lateDeposit && (
          <p className="text-destructive">
            통장에 입금됐는지 확인하고, 들어왔다면 고객에게 연락해 돌려보내 주세요. 좌석은 이미
            풀렸습니다.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {canConfirmDeposit(r) && (
          <Button type="button" onClick={() => onAction("confirm", r)}>
            입금 확인
          </Button>
        )}
        {r.refundTransfer === "needed" && (
          <Button type="button" onClick={() => onAction("refunded", r)}>
            송금 완료
          </Button>
        )}
        {r.status !== "cancelled" && (
          <Button
            type="button"
            variant="outline"
            className="text-destructive hover:text-destructive"
            onClick={() => onAction("cancel", r)}
          >
            예약 취소
          </Button>
        )}
      </div>
    </li>
  );
}

function ActionDialog({
  action: { kind, row },
  refund,
  onRefundChange,
}: {
  action: Action;
  refund: "policy" | "full";
  onRefundChange: (value: "policy" | "full") => void;
}) {
  const paid = row.paymentStatus === "paid";
  const quote = quoteRefund(row.totalPrice, row.departDate);
  const title =
    kind === "confirm"
      ? `${formatPrice(row.totalPrice)} 입금을 확인했나요?`
      : kind === "refunded"
        ? `${formatPrice(row.refundAmount)}을 송금했나요?`
        : `${row.customerName}님 예약을 취소할까요?`;
  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>
          {kind === "confirm" &&
            `통장에서 입금자명 ${row.depositorName || row.customerName}, 금액 ${formatPrice(row.totalPrice)}이 맞는지 본 뒤 확정해 주세요.`}
          {kind === "refunded" &&
            `${row.customerName}님에게 실제로 보낸 뒤 눌러 주세요. 고객의 예약 조회 화면에도 송금 완료로 보입니다.`}
          {kind === "cancel" &&
            (paid
              ? row.paymentMethod === "bank_transfer"
                ? "좌석이 바로 풀리고 되돌릴 수 없습니다. 환불금은 직접 송금해야 합니다."
                : "좌석이 바로 풀리고 카드 결제가 환불됩니다. 되돌릴 수 없습니다."
              : row.depositReportedAt
                ? "고객이 입금했다고 알린 예약입니다. 통장에 입금이 없는지 먼저 확인해 주세요. 취소하면 되돌릴 수 없습니다."
                : "아직 결제하지 않은 예약입니다. 취소하면 되돌릴 수 없습니다.")}
        </AlertDialogDescription>
      </AlertDialogHeader>
      {kind === "cancel" && paid && quote.amount === row.totalPrice && (
        <p className="text-sm font-semibold">전액 환불 {formatPrice(row.totalPrice)}</p>
      )}
      {kind === "cancel" && paid && quote.amount !== row.totalPrice && (
        <fieldset className="space-y-1 text-sm">
          <legend className="sr-only">환불 금액</legend>
          {(
            [
              ["policy", `환불 규정대로 ${formatPrice(quote.amount)} (${quote.label})`],
              ["full", `전액 환불 ${formatPrice(row.totalPrice)}`],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="admin-refund"
                className="h-4 w-4 accent-primary"
                checked={refund === value}
                onChange={() => onRefundChange(value)}
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
    </>
  );
}
