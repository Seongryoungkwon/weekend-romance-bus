import { useEffect, useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** 투어 공유 버튼 — Web Share API 우선, 미지원 시 링크 복사 폴백 */
export function ShareButton({
  title,
  text = "",
  iconOnly = false,
}: {
  title: string;
  text?: string;
  iconOnly?: boolean;
}) {
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("링크가 복사되었어요.");
    } catch {
      toast.error("링크 복사에 실패했어요. 주소창의 링크를 직접 복사해 주세요.");
    }
  }

  async function handleClick() {
    const url = window.location.href;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: text || title, url });
        return;
      } catch {
        return; // 사용자가 공유를 취소한 경우
      }
    }
    await copyLink();
  }

  const icon = canShare ? (
    <Share2 className="h-5 w-5" aria-hidden="true" />
  ) : (
    <Copy className="h-5 w-5" aria-hidden="true" />
  );

  if (iconOnly) {
    return (
      <button
        type="button"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-background/80 text-foreground shadow-soft backdrop-blur-sm transition-transform active:scale-90"
        aria-label={canShare ? "투어 공유하기" : "링크 복사하기"}
        onClick={handleClick}
      >
        {icon}
      </button>
    );
  }

  return (
    <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={handleClick}>
      {canShare ? <Share2 className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      {canShare ? "공유하기" : "링크 복사"}
    </Button>
  );
}
