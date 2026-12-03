import { useEffect, useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatFullDate } from "@/lib/format";

export function TourShareSheet({
  title,
  departDate,
  summary,
}: {
  title: string;
  departDate: string;
  summary: string;
}) {
  const [open, setOpen] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
  }, []);

  async function share() {
    if (typeof navigator.share !== "function") return;
    try {
      await navigator.share({
        title,
        text: `${title} · ${formatFullDate(departDate)}\n${summary.replace(/\s+/g, " ").trim()}`,
        url: window.location.href,
      });
      setOpen(false);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast.error("공유하지 못했어요. 링크를 복사해 주세요.");
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("링크를 복사했어요");
      setOpen(false);
    } catch {
      toast.error("링크를 복사하지 못했어요. 다시 시도해 주세요.");
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          aria-label="이 투어 공유하기"
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          공유
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto w-full max-w-lg rounded-t-2xl pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="pr-6 text-left">
          <SheetTitle>노선 일정 공유하기</SheetTitle>
          <SheetDescription className="break-words">{title}</SheetDescription>
        </SheetHeader>
        <div className="mt-5 flex flex-col gap-2.5">
          {canShare && (
            <Button type="button" size="lg" className="w-full gap-2" onClick={share}>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              메신저 · 카카오톡으로 공유
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full gap-2"
            onClick={copyLink}
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            상세페이지 주소 복사
          </Button>
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          예약 완료 후 발급되는 초대 링크로 공유하면 양쪽 모두 할인 혜택을 받습니다.
        </p>
      </SheetContent>
    </Sheet>
  );
}
