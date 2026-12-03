import { useState } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageSquarePlus, Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { summarizeRatings } from "@/lib/reviews";
import { submitReview, type SubmitReviewResult } from "@/lib/reviews.functions";

type Review = {
  id: string;
  rating: number;
  content: string;
  reviewer_name: string;
  created_at: string;
};

/** 같은 상품(같은 제목)의 모든 회차 후기를 모아 보여줍니다. */
export const tourReviewsQuery = (title: string) =>
  queryOptions({
    queryKey: ["tour-reviews", title],
    queryFn: async (): Promise<Review[]> => {
      const { data, error } = await supabase
        .from("tour_reviews")
        .select("id, rating, content, reviewer_name, created_at, tours!inner(title)")
        .eq("tours.title", title)
        .eq("is_hidden", false)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw new Error(error.message);
      return (data ?? []).map(({ tours: _t, ...r }) => r as Review);
    },
  });

function Stars({ value, size = "h-3.5 w-3.5" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`별점 ${value}점`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${size} ${n <= Math.round(value) ? "fill-sunset text-sunset" : "text-muted-foreground/30"}`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function TourReviewsSection({ tourTitle }: { tourTitle: string }) {
  const { data: reviews } = useQuery(tourReviewsQuery(tourTitle));
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const list = reviews ?? [];
  const summary = summarizeRatings(list.map((r) => r.rating));
  const visible = showAll ? list : list.slice(0, 3);

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
        <div>
          <h2 className="text-lg font-bold tracking-tight">탑승객 실제 이용 후기</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            예약번호·연락처 인증을 마친 실제 탑승객 후기입니다.
          </p>
        </div>
        {summary.count > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1.5 text-sm font-bold tabular-nums">
            <Stars value={summary.average} />
            <span>{summary.average.toFixed(1)}</span>
            <span className="text-xs font-normal text-muted-foreground">({summary.count}건)</span>
          </span>
        )}
      </div>

      {list.length === 0 ? (
        <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
          아직 등록된 이용 후기가 없습니다. 투어를 다녀오셨다면 첫 번째 후기를 남겨 주세요.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {visible.map((r) => (
            <li key={r.id} className="py-3.5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                <div className="flex items-center gap-2">
                  <Stars value={r.rating} />
                  <span className="font-semibold text-foreground">{r.reviewer_name}</span>
                </div>
                <span className="text-muted-foreground">
                  {r.created_at.slice(0, 10).replaceAll("-", ".")}
                </span>
              </div>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {r.content}
              </p>
            </li>
          ))}
        </ul>
      )}
      {list.length > 3 && !showAll && (
        <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => setShowAll(true)}>
          후기 {list.length - 3}건 더 보기
        </Button>
      )}

      <Button variant="outline" className="mt-4 w-full gap-1.5" onClick={() => setOpen(true)}>
        <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
        다녀오셨나요? 이용 후기 등록하기
      </Button>
      <ReviewSheet open={open} onOpenChange={setOpen} tourTitle={tourTitle} />
    </section>
  );
}

function ReviewSheet({
  open,
  onOpenChange,
  tourTitle,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tourTitle: string;
}) {
  const submitFn = useServerFn(submitReview);
  const queryClient = useQueryClient();
  const [reservationNumber, setReservationNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<SubmitReviewResult | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await submitFn({ data: { reservationNumber, phone, rating, content } });
      setDone(result);
      void queryClient.invalidateQueries({ queryKey: ["tour-reviews", tourTitle] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "후기를 저장하지 못했어요.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          setDone(null);
          setContent("");
        }
        onOpenChange(v);
      }}
    >
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl"
      >
        <SheetHeader>
          <SheetTitle>이용 후기 작성</SheetTitle>
        </SheetHeader>
        {done ? (
          <div className="mt-4 space-y-3 text-sm">
            <p className="text-base font-bold text-foreground">
              소중한 이용 후기가 등록되었습니다.
            </p>
            {done.rewardCode ? (
              <div className="rounded-xl border border-border bg-secondary/60 p-4 tabular-nums">
                <p className="text-xs text-muted-foreground">
                  다음 예약 시 사용할 수 있는 {done.discountPercent}% 재참여 할인 코드
                </p>
                <p className="mt-1.5 font-mono text-xl font-bold tracking-wider text-primary">
                  {done.rewardCode}
                </p>
                {done.rewardExpiresAt && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    유효기간 {done.rewardExpiresAt.slice(0, 10).replaceAll("-", ".")}까지 ·
                    마이페이지에서도 조회 가능
                  </p>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground">
                재참여 할인 코드는 운행 정산 완료 후 마이페이지에서 확인할 수 있습니다.
              </p>
            )}
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                setDone(null);
                setContent("");
                onOpenChange(false);
              }}
            >
              확인
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              운행이 완료된 실제 예약 건만 후기를 작성할 수 있으며, 등록 즉시 재참여 할인 코드를
              안내해 드립니다.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="rv-rnum">예약번호</Label>
                <Input
                  id="rv-rnum"
                  className="mt-1.5 tabular-nums"
                  value={reservationNumber}
                  maxLength={30}
                  onChange={(e) => setReservationNumber(e.target.value.toUpperCase())}
                  placeholder="NB-K7Q2-M9XA"
                />
              </div>
              <div>
                <Label htmlFor="rv-phone">예약 시 연락처</Label>
                <Input
                  id="rv-phone"
                  className="mt-1.5 tabular-nums"
                  value={phone}
                  maxLength={20}
                  inputMode="tel"
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="010-1234-5678"
                />
              </div>
            </div>
            <div>
              <Label>만족도 평가</Label>
              <div className="mt-1.5 flex gap-1" role="radiogroup" aria-label="별점">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n}점`}
                    onClick={() => setRating(n)}
                    className="cursor-pointer rounded-lg border border-transparent p-1.5 hover:bg-secondary"
                  >
                    <Star
                      className={`h-7 w-7 ${n <= rating ? "fill-sunset text-sunset" : "text-muted-foreground/35"}`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="rv-content">이용 소감</Label>
              <Textarea
                id="rv-content"
                rows={4}
                maxLength={1000}
                className="mt-1.5"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="코스 구성, 버스 컨디션, 가이드 안내 등 좋았던 점을 남겨 주세요."
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={saving}>
              {saving ? "등록 중..." : "후기 등록하기"}
            </Button>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
