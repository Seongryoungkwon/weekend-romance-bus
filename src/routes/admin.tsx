import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AlertTriangle, CalendarDays, Users } from "lucide-react";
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
import { cancelTourByAdmin, listUnderMinimumTours, type UnderMinimumTour } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "운영 관리 — 낭만버스" },
      { name: "description", content: "최소출발인원 미달 투어를 확인하고 전액 환불로 투어를 취소합니다." },
      { property: "og:title", content: "운영 관리 — 낭만버스" },
      { property: "og:description", content: "최소출발인원 미달 투어 현황 관리 화면이에요." },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const listTours = useServerFn(listUnderMinimumTours);
  const cancelTour = useServerFn(cancelTourByAdmin);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [tours, setTours] = useState<UnderMinimumTour[] | null>(null);

  async function load(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    try {
      setTours(await listTours({ data: { code: code.trim() } }));
    } catch (error) {
      setTours(null);
      toast.error(error instanceof Error ? error.message : "목록을 불러오지 못했어요.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelTour(tourId: string) {
    try {
      const result = await cancelTour({ data: { code: code.trim(), tourId } });
      toast.success(
        `투어를 취소했어요. 예약 ${result.cancelled}건 처리 · 환불 ${formatPrice(result.refunded)}`,
      );
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "투어 취소에 실패했어요.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">운영 관리</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        예약 인원이 최소출발인원에 미달한 투어를 확인하고, 필요하면 전액 환불로 투어를 취소할 수 있어요.
      </p>

      <form onSubmit={load} className="mt-6 space-y-4 rounded-2xl bg-card p-6 shadow-soft">
        <div>
          <Label htmlFor="admin-code">관리자 접속 코드</Label>
          <Input
            id="admin-code"
            type="password"
            value={code}
            maxLength={100}
            onChange={(e) => setCode(e.target.value)}
            placeholder="접속 코드를 입력해 주세요"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading || code.trim().length < 4}>
          {loading ? "불러오는 중..." : "미달 투어 확인하기"}
        </Button>
      </form>

      {tours && (
        <section className="mt-8 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden="true" />
            최소출발인원 미달 투어 {tours.length}건
          </h2>
          {tours.length === 0 && (
            <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-soft">
              모든 투어가 최소출발인원을 채웠어요.
            </p>
          )}
          {tours.map((tour) => (
            <article key={tour.id} className="space-y-3 rounded-2xl bg-card p-6 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold">{tour.title}</h3>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs">{tour.region}</span>
              </div>
              <div className="space-y-1.5 text-sm text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  {formatFullDate(tour.departDate)}
                </p>
                <p className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {tour.reservedCount}/{tour.minDepartureCount}명 모집됨 · 결제 완료 {tour.paidReservations}명 · 잔여{" "}
                  {tour.remainingSeats}석
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    최소출발인원 미달로 투어 취소
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>이 투어를 취소할까요?</AlertDialogTitle>
                    <AlertDialogDescription>
                      예약 전체가 취소되고, 결제된 건은 취소 · 환불 정책과 무관하게 전액 환불됩니다.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>돌아가기</AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleCancelTour(tour.id)}>
                      투어 취소 · 전액 환불
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
