import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CalendarDays, MapPin, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { formatDeadline, formatFullDate, formatPrice } from "@/lib/format";
import { quoteRefund } from "@/lib/refund-policy";
import { RefundPolicyCard } from "@/components/refund-policy-card";
import { OpenChatCard } from "@/components/open-chat-card";
import { CollapsingTitle } from "@/components/collapsing-title";
import {
  cancelReservation,
  lookupReservation,
  type ReservationDetail,
} from "@/lib/reservations.functions";

export const Route = createFileRoute("/lookup")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "예약 조회 · 취소 — 재미로여행" },
      {
        name: "description",
        content:
          "예약번호와 연락처만 있으면 회원가입 없이 재미로여행 예약 내역을 확인하고 취소할 수 있어요.",
      },
      { property: "og:title", content: "예약 조회 · 취소 — 재미로여행" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "예약번호와 연락처로 예약 내역을 확인하고 취소하세요.",
      },
    ],
  }),
  component: LookupPage,
});

const STATUS_META: Record<string, { label: string; className: string }> = {
  pending: { label: "예약 접수 (결제 대기)", className: "bg-accent text-accent-foreground" },
  confirmed: { label: "예약 확정", className: "bg-forest text-forest-foreground" },
  cancelled: { label: "예약 취소됨", className: "bg-muted text-muted-foreground" },
};

function LookupPage() {
  const lookup = useServerFn(lookupReservation);
  const cancel = useServerFn(cancelReservation);
  const [reservationNumber, setReservationNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReservationDetail | null>(null);
  const bankTransfer = result?.paymentMethod === "bank_transfer";
  const refundQuote = quoteRefund(result?.totalPrice ?? 0, result?.tour?.departDate ?? null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (!reservationNumber.trim()) {
      toast.error("예약번호를 입력해 주세요.");
      return;
    }
    if (!/^[0-9-]{9,20}$/.test(phone.trim())) {
      toast.error("연락처를 숫자로 정확히 입력해 주세요.");
      return;
    }
    setLoading(true);
    try {
      const data = await lookup({
        data: { reservationNumber: reservationNumber.trim(), phone: phone.trim() },
      });
      setResult(data);
    } catch (error) {
      setResult(null);
      toast.error(error instanceof Error ? error.message : "조회에 실패했어요.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel() {
    try {
      const data = await cancel({
        data: { reservationNumber: reservationNumber.trim(), phone: phone.trim() },
      });
      setResult(data);
      toast.success("예약이 취소되었어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "취소에 실패했어요.");
    }
  }

  const meta = result
    ? (STATUS_META[result.status] ?? {
        label: result.status,
        className: "bg-secondary text-secondary-foreground",
      })
    : null;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
      <CollapsingTitle>비회원 예약 조회 · 취소</CollapsingTitle>
      <p className="mt-1.5 text-sm text-muted-foreground">
        발급받으신 예약번호와 예약자 연락처로 탑승 정보 확인 및 취소 신청이 가능합니다.
      </p>

      <form
        onSubmit={handleLookup}
        className="mt-5 space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6"
      >
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <Label htmlFor="rnum">예약번호</Label>
            <Input
              id="rnum"
              className="mt-1.5 font-mono uppercase tabular-nums"
              value={reservationNumber}
              maxLength={30}
              onChange={(e) => setReservationNumber(e.target.value.toUpperCase())}
              placeholder="NB-K7Q2-M9XA"
            />
          </div>
          <div>
            <Label htmlFor="rphone">예약자 연락처</Label>
            <Input
              id="rphone"
              className="mt-1.5 tabular-nums"
              value={phone}
              maxLength={20}
              inputMode="tel"
              onChange={(e) => setPhone(e.target.value)}
              placeholder="010-1234-5678"
            />
          </div>
        </div>
        <Button type="submit" size="lg" className="w-full gap-2" disabled={loading}>
          <Search className="h-4 w-4" aria-hidden="true" />
          {loading ? "예약 원장 조회 중..." : "예약 내역 조회하기"}
        </Button>
      </form>

      {result && meta && (
        <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card shadow-lift tabular-nums">
          {result.tour && (
            <img
              src={result.tour.coverImage}
              alt={`${result.tour.title} 대표 사진`}
              loading="lazy"
              className="h-44 w-full object-cover"
            />
          )}
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
              <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${meta.className}`}>
                {meta.label}
              </span>
              <span className="font-mono text-sm font-bold tracking-wider text-foreground">
                {result.reservationNumber}
              </span>
            </div>

            <div>
              <h2 className="text-xl font-bold tracking-tight">
                {result.tour?.title ?? "투어 정보 없음"}
              </h2>
              <div className="mt-2.5 grid gap-1.5 text-sm text-muted-foreground">
                {result.tour && (
                  <p className="flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                    {formatFullDate(result.tour.departDate)}
                  </p>
                )}
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                  승차 지점:{" "}
                  <strong className="font-medium text-foreground">{result.boardingPoint}</strong>
                </p>
                <p className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                  {result.customerName}님 · 총 {result.headcount}명
                </p>
              </div>
            </div>

            {result.note && (
              <p className="rounded-lg bg-secondary/65 p-3 text-xs text-muted-foreground sm:text-sm">
                요청사항: {result.note}
              </p>
            )}

            <div className="flex items-baseline justify-between rounded-lg border border-border/80 bg-secondary/40 px-4 py-3">
              <span className="text-xs font-semibold text-muted-foreground">총 예약 금액</span>
              <span className="text-lg font-bold text-foreground">
                {formatPrice(result.totalPrice)}
              </span>
            </div>

            {result.status !== "cancelled" && result.tour?.openChatUrl && (
              <OpenChatCard url={result.tour.openChatUrl} tourTitle={result.tour.title} />
            )}

            {result.discountAmount > 0 && (
              <p className="rounded-lg border border-primary/15 bg-accent/50 p-3 text-xs font-medium text-accent-foreground">
                할인 코드 <span className="font-mono font-bold">{result.discountCode}</span> 적용 ·{" "}
                {formatPrice(result.discountAmount)} 할인 반영됨
              </p>
            )}

            {result.status === "cancelled" ? (
              <div className="rounded-lg bg-secondary/60 p-4 text-center text-sm text-muted-foreground">
                <p className="font-semibold text-foreground">취소 처리가 완료된 예약입니다.</p>
                {result.refundAmount > 0 && (
                  <p className="mt-1 text-sm font-medium text-primary">
                    환불 금액 {formatPrice(result.refundAmount)} ({result.refundRate}%){" "}
                    {result.refundTransfer === "needed"
                      ? "송금 예정"
                      : result.refundTransfer === "done"
                        ? "송금 완료"
                        : "처리됨"}
                  </p>
                )}
                {result.refundTransfer === "needed" && (
                  <p className="mt-1.5 text-xs leading-relaxed">
                    환불받을 은행, 계좌번호, 예금주를 예약번호와 함께 화면 맨 아래 문의처로 알려
                    주세요. 확인한 뒤 직접 보내 드립니다.
                  </p>
                )}
                {result.cancelReason && <p className="mt-1 text-xs">사유: {result.cancelReason}</p>}
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                {result.status === "pending" && result.paymentStatus !== "paid" && (
                  <div className="rounded-lg border border-primary/20 bg-accent/60 p-4 text-sm">
                    {result.holdExpiresAt && (
                      <p className="font-semibold">
                        {formatDeadline(result.holdExpiresAt)}까지{" "}
                        {bankTransfer ? "입금 확인이 필요해요." : "결제해 주세요."}
                      </p>
                    )}
                    <Button asChild className="mt-2.5 w-full">
                      <Link
                        to="/payment/$reservationNumber"
                        params={{ reservationNumber: result.reservationNumber }}
                      >
                        {bankTransfer ? "입금 계좌 보기" : "결제하기"}
                      </Link>
                    </Button>
                  </div>
                )}
                <RefundPolicyCard />
                {result.paymentStatus === "paid" && (
                  <p className="rounded-lg border border-border bg-secondary/50 p-3 text-xs sm:text-sm">
                    현재 시점 취소 시 예상 환불액:{" "}
                    <strong className="font-bold text-primary">
                      {formatPrice(refundQuote.amount)}
                    </strong>{" "}
                    ({refundQuote.label})
                  </p>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full text-destructive hover:text-destructive"
                    >
                      예약 취소 신청하기
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>예약을 취소하시겠습니까?</AlertDialogTitle>
                      <AlertDialogDescription>
                        취소 즉시 배정된 좌석이 반환되며 복구할 수 없습니다.
                        {result.paymentStatus === "paid" &&
                          ` 취소·환불 규정에 따라 ${formatPrice(refundQuote.amount)}(${refundQuote.label})이 환불 처리됩니다.${bankTransfer ? " 환불금은 계좌를 확인한 뒤 직접 보내 드립니다." : ""}`}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>돌아가기</AlertDialogCancel>
                      <AlertDialogAction onClick={handleCancel}>예약 취소 확정</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>
        </div>
      )}

      <p className="mt-8 text-center text-xs text-muted-foreground sm:text-sm">
        새로운 주말 출발 일정을 찾고 계신가요?{" "}
        <Link
          to="/tours"
          search={{ q: "", date: "", theme: "", price: "all" }}
          className="font-semibold text-primary hover:underline"
        >
          전체 노선 보기
        </Link>
      </p>
    </div>
  );
}
