import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cancelTourByAdmin, listCancellableTours } from "@/lib/admin.functions";
import { formatFullDate, formatPrice } from "@/lib/format";
import { cancelResultMessage, type CancellableTour } from "@/lib/tour-cancel";

/** 날씨·차량 문제처럼 인원과 상관없이 회차 전체를 취소하고 전액 환불하는 영역 */
export function AdminTourCancel() {
  const read = useServerFn(listCancellableTours);
  const cancel = useServerFn(cancelTourByAdmin);
  const qc = useQueryClient();
  const [target, setTarget] = useState<CancellableTour | null>(null);
  const q = useQuery({
    queryKey: ["admin-cancellable-tours"],
    queryFn: () => read({ data: {} }),
    retry: false,
  });
  const run = useMutation({
    mutationFn: (tourId: string) => cancel({ data: { tourId, reason: "operation" } }),
    onSuccess: (r) => toast[r.failed.length ? "error" : "success"](cancelResultMessage(r)),
    onError: (e) => toast.error(e.message),
    onSettled: () =>
      Promise.all(
        ["admin-cancellable-tours", "group-ops", "tours", "tour", "tour-rounds"].map((key) =>
          qc.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });

  return (
    <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <h2 className="border-b border-border pb-3.5 text-lg font-bold">여행사 사정으로 운행 취소</h2>
      <p className="mt-3 text-sm text-muted-foreground">
        날씨나 차량 문제로 떠날 수 없을 때 씁니다. 출발을 승인했거나 최소 인원을 채운 회차도 전체
        취소하고 전액 환불합니다.
      </p>
      {q.isError ? (
        <p role="alert" className="mt-4 text-sm">
          회차 목록을 읽지 못했어요.{" "}
          <button className="underline" onClick={() => void q.refetch()}>
            다시 시도
          </button>
        </p>
      ) : !q.data ? (
        <p role="status" className="mt-4 text-sm">
          회차를 불러오는 중…
        </p>
      ) : q.data.length === 0 ? (
        <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
          취소할 수 있는 예정 회차가 없습니다.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border tabular-nums">
          {q.data.map((tour) => (
            <li key={tour.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 text-sm">
                <p className="font-bold">{tour.title}</p>
                <p className="text-muted-foreground">
                  {formatFullDate(tour.departDate)} · 결제 {tour.paidPeople}명
                  {tour.approved && " · 출발 승인됨"}
                </p>
                {tour.unfinished && (
                  <p className="font-semibold text-destructive">
                    취소했지만 예약 {tour.reservations}건이 남았어요. 모임 회차는 모임 · 모객 탭에서
                    환불 확인을 먼저 마쳐 주세요.
                  </p>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={run.isPending}
                className="text-destructive hover:text-destructive"
                onClick={() => setTarget(tour)}
              >
                {tour.unfinished ? "남은 환불 다시 실행" : "운행 취소"}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <AlertDialog open={!!target} onOpenChange={(open) => !open && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {target && `${formatFullDate(target.departDate)} ${target.title}`} 회차를 취소할까요?
            </AlertDialogTitle>
            <AlertDialogDescription>
              예약 {target?.reservations ?? 0}건을 모두 취소하고 결제한 {target?.paidPeople ?? 0}
              명에게 {formatPrice(target?.paidAmount ?? 0)}을 전액 환불합니다. 되돌릴 수 없습니다.
              계좌이체로 낸 금액은 예약 · 입금 탭에서 직접 송금해야 합니다. 취소 안내 문자는
              자동으로 가지 않으니 고객에게 따로 연락해 주세요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>돌아가기</AlertDialogCancel>
            <AlertDialogAction onClick={() => target && run.mutate(target.id)}>
              운행 취소 · 전액 환불
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
