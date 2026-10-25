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
import { formatFullDate, formatPrice } from "@/lib/format";
import { quoteRefund } from "@/lib/refund-policy";
import { RefundPolicyCard } from "@/components/refund-policy-card";
import { OpenChatCard } from "@/components/open-chat-card";
import { CollapsingTitle } from "@/components/collapsing-title";
import { cancelReservation, lookupReservation, type ReservationDetail } from "@/lib/reservations.functions";

export const Route = createFileRoute("/lookup")({
  head: () => ({
    meta: [
      { title: "예약 조회 · 취소 — 낭만버스" },
      {
        name: "description",
        content: "예약번호와 연락처만 있으면 회원가입 없이 낭만버스 예약 내역을 확인하고 취소할 수 있어요.",
      },
      { property: "og:title", content: "예약 조회 · 취소 — 낭만버스" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:description", content: "예약번호와 연락처로 예약 내역을 확인하고 취소하세요." },
    ],
  }),
  component: LookupPage,
});

const STATUS_LABEL: Record<string, string> = {
  pending: "예약 접수 완료 (결제 대기)",
  confirmed: "예약 확정",
  cancelled: "예약 취소됨",
};

function LookupPage() {
  const lookup = useServerFn(lookupReservation);
  const cancel = useServerFn(cancelReservation);
  const [reservationNumber, setReservationNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReservationDetail | null>(null);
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

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12">
      <CollapsingTitle>내 예약 조회</CollapsingTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        예약번호와 예약 시 입력한 연락처를 넣으면 내역을 확인하고 취소할 수 있어요.
      </p>

      <form onSubmit={handleLookup} className="mt-6 space-y-4 rounded-2xl bg-card p-6 shadow-soft">
        <div>
          <Label htmlFor="rnum">예약번호</Label>
          <Input
            id="rnum"
            value={reservationNumber}
            maxLength={30}
            onChange={(e) => setReservationNumber(e.target.value.toUpperCase())}
            placeholder="NB-K7Q2-M9XA"
          />
        </div>
        <div>
          <Label htmlFor="rphone">연락처</Label>
          <Input
            id="rphone"
            value={phone}
            maxLength={20}
            inputMode="tel"
            onChange={(e) => setPhone(e.target.value)}
            placeholder="010-1234-5678"
          />
        </div>
        <Button type="submit" size="lg" className="w-full gap-2" disabled={loading}>
          <Search className="h-4 w-4" aria-hidden="true" />
          {loading ? "조회 중..." : "예약 조회하기"}
        </Button>
      </form>

      {result && (
        <div className="mt-8 overflow-hidden rounded-2xl bg-card shadow-lift">
          {result.tour && (
            <img
              src={result.tour.coverImage}
              alt={`${result.tour.title} 대표 사진`}
              loading="lazy"
              className="h-44 w-full object-cover"
            />
          )}
          <div className="space-y-3 p-6">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">
                {STATUS_LABEL[result.status] ?? result.status}
              </span>
              <span className="font-display text-sm font-semibold tracking-wider">{result.reservationNumber}</span>
            </div>
            <h2 className="text-xl font-bold">{result.tour?.title ?? "투어 정보 없음"}</h2>
            <div className="space-y-1.5 text-sm text-muted-foreground">
              {result.tour && (
                <p className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  {formatFullDate(result.tour.departDate)}
                </p>
              )}
              <p className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                탑승 위치 {result.boardingPoint}
              </p>
              <p className="flex items-center gap-1.5">
                <Users className="h-4 w-4" aria-hidden="true" />
                {result.customerName}님 · 총 {result.headcount}명
              </p>
            </div>
            {result.note && (
              <p className="rounded-xl bg-secondary p-3 text-sm text-muted-foreground">요청사항: {result.note}</p>
            )}
            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className="text-sm text-muted-foreground">총 금액</span>
              <span className="text-lg font-bold">{formatPrice(result.totalPrice)}</span>
            </div>

            {result.status !== "cancelled" && result.tour?.openChatUrl && (
              <OpenChatCard url={result.tour.openChatUrl} tourTitle={result.tour.title} />
            )}

            {result.discountAmount > 0 && (
              <p className="rounded-xl bg-secondary p-3 text-sm text-muted-foreground">
                재참여 할인 코드 {result.discountCode} 적용 · {formatPrice(result.discountAmount)} 할인
              </p>
            )}

            {result.status === "cancelled" ? (
              <div className="space-y-2 text-center text-sm text-muted-foreground">
                <p>이미 취소된 예약이에요.</p>
                {result.refundAmount > 0 && (
                  <p className="font-medium text-foreground">
                    환불 {formatPrice(result.refundAmount)} ({result.refundRate}%) 처리됨
                  </p>
                )}
                {result.cancelReason && <p className="text-xs">사유: {result.cancelReason}</p>}
              </div>
            ) : (
              <>
                <RefundPolicyCard />
                {result.paymentStatus === "paid" && (
                  <p className="rounded-xl bg-secondary p-3 text-sm">
                    지금 취소하면{" "}
                    <span className="font-bold">{formatPrice(refundQuote.amount)}</span> 환불돼요 (
                    {refundQuote.label}).
                  </p>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="w-full">
                      예약 취소하기
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>예약을 취소할까요?</AlertDialogTitle>
                      <AlertDialogDescription>
                        취소하면 좌석이 다시 열리고, 되돌릴 수 없어요.
                        {result.paymentStatus === "paid" &&
                          ` 취소 · 환불 정책에 따라 ${formatPrice(refundQuote.amount)}(${refundQuote.label})이 환불됩니다.`}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>돌아가기</AlertDialogCancel>
                      <AlertDialogAction onClick={handleCancel}>예약 취소</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}
          </div>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-muted-foreground">
        아직 예약한 투어가 없다면{" "}
        <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }} className="font-medium text-primary">
          투어 둘러보기
        </Link>
      </p>
    </div>
  );
}
