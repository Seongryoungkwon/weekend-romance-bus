import { useState } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { summarizeRatings } from "@/lib/reviews";
import { submitReview, type SubmitReviewResult } from "@/lib/reviews.functions";

type Review = { id: string; rating: number; content: string; reviewer_name: string; created_at: string };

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

function Stars({ value, size = "h-4 w-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex" aria-label={`별점 ${value}점`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= Math.round(value) ? "fill-primary text-primary" : "text-muted-foreground/40"}`} aria-hidden="true" />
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
    <section className="rounded-2xl bg-card p-6 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">다녀오신 분들의 후기</h2>
        {summary.count > 0 && (
          <span className="inline-flex items-center gap-2 text-base font-bold">
            <Stars value={summary.average} />
            {summary.average.toFixed(1)}
            <span className="text-sm font-normal text-muted-foreground">({summary.count}개)</span>
          </span>
        )}
      </div>

      {list.length === 0 ? (
        <p className="mt-3 text-base text-muted-foreground">아직 후기가 없어요. 다녀오신 첫 번째 분의 이야기를 기다려요.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {visible.map((r) => (
            <li key={r.id} className="border-b border-border pb-4 last:border-0 last:pb-0">
              <div className="flex items-center gap-2 text-sm">
                <Stars value={r.rating} />
                <span className="font-medium">{r.reviewer_name}</span>
                <span className="text-muted-foreground">{r.created_at.slice(0, 10).replaceAll("-", ".")}</span>
              </div>
              <p className="mt-1.5 whitespace-pre-line text-base">{r.content}</p>
            </li>
          ))}
        </ul>
      )}
      {list.length > 3 && !showAll && (
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setShowAll(true)}>
          후기 {list.length - 3}개 더 보기
        </Button>
      )}

      <Button variant="outline" size="lg" className="mt-4 h-14 w-full text-base" onClick={() => setOpen(true)}>
        다녀오셨나요? 후기 남기기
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
    <Sheet open={open} onOpenChange={(v) => { if (!v) { setDone(null); setContent(""); } onOpenChange(v); }}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>여행 후기 남기기</SheetTitle>
        </SheetHeader>
        {done ? (
          <div className="space-y-3 p-4 text-base">
            <p className="font-bold">소중한 후기 고마워요!</p>
            {done.rewardCode ? (
              <div className="rounded-xl bg-secondary p-4">
                <p>다음 여행에 쓸 수 있는 {done.discountPercent}% 할인 코드예요.</p>
                <p className="mt-2 text-2xl font-bold tracking-wider">{done.rewardCode}</p>
                {done.rewardExpiresAt && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {done.rewardExpiresAt.slice(0, 10).replaceAll("-", ".")}까지 · 마이페이지에서도 다시 볼 수 있어요
                  </p>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground">재참여 할인 코드는 여행 정리가 끝나면 마이페이지에서 확인할 수 있어요.</p>
            )}
            <Button size="lg" className="h-14 w-full" onClick={() => { setDone(null); setContent(""); onOpenChange(false); }}>
              닫기
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-4">
            <p className="text-sm text-muted-foreground">
              다녀오신 예약만 후기를 남길 수 있어요. 후기를 남기면 다음 여행 할인 코드를 바로 보여드려요.
            </p>
            <div>
              <Label htmlFor="rv-rnum">예약번호</Label>
              <Input id="rv-rnum" className="h-14 text-base" value={reservationNumber} maxLength={30}
                onChange={(e) => setReservationNumber(e.target.value.toUpperCase())} placeholder="NB-K7Q2-M9XA" />
            </div>
            <div>
              <Label htmlFor="rv-phone">예약할 때 적은 연락처</Label>
              <Input id="rv-phone" className="h-14 text-base" value={phone} maxLength={20} inputMode="tel"
                onChange={(e) => setPhone(e.target.value)} placeholder="010-1234-5678" />
            </div>
            <div>
              <Label>별점</Label>
              <div className="mt-1 flex gap-1" role="radiogroup" aria-label="별점">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}점`}
                    onClick={() => setRating(n)} className="rounded-lg p-1.5 hover:bg-secondary">
                    <Star className={`h-9 w-9 ${n <= rating ? "fill-primary text-primary" : "text-muted-foreground/40"}`} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="rv-content">어떠셨나요?</Label>
              <Textarea id="rv-content" rows={4} maxLength={1000} className="text-base" value={content}
                onChange={(e) => setContent(e.target.value)} placeholder="좋았던 점, 아쉬웠던 점을 편하게 적어 주세요." />
            </div>
            <Button type="submit" size="lg" className="h-14 w-full text-base" disabled={saving}>
              {saving ? "저장 중..." : "후기 등록하기"}
            </Button>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
