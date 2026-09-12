import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { isWishlisted, subscribeWishlist, toggleWishlist } from "@/lib/wishlist";

/** 찜하기 하트 토글 (localStorage 기반) */
export function WishlistButton({
  tourId,
  tourTitle = "",
  variant = "overlay",
  iconOnly = false,
}: {
  tourId: string;
  tourTitle?: string;
  variant?: "overlay" | "inline" | "labeled";
  iconOnly?: boolean;
}) {
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    const sync = () => setLiked(isWishlisted(tourId));
    sync();
    return subscribeWishlist(sync);
  }, [tourId]);

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const next = toggleWishlist(tourId);
    setLiked(next);
    toast.success(next ? `${tourTitle || "투어"}를 찜했어요.` : "찜을 해제했어요.");
  }

  const icon = (
    <Heart
      className={liked ? "h-4 w-4 fill-destructive text-destructive" : "h-4 w-4 text-muted-foreground"}
      aria-hidden="true"
    />
  );

  if (variant === "labeled") {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5"
        aria-label={liked ? "찜 해제하기" : "찜하기"}
        aria-pressed={liked}
        onClick={handleClick}
      >
        {icon}
        {liked ? "찜 완료" : "찜하기"}
      </Button>
    );
  }

  const base = iconOnly
    ? "inline-flex h-10 w-10 items-center justify-center rounded-full bg-background/80 shadow-soft backdrop-blur-sm transition-transform active:scale-90"
    : variant === "overlay"
      ? "absolute bottom-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-background/90 shadow-soft transition-transform active:scale-90"
      : "inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary transition-transform active:scale-90";

  return (
    <button
      type="button"
      className={base}
      aria-label={liked ? "찜 해제하기" : "찜하기"}
      aria-pressed={liked}
      onClick={handleClick}
    >
      <Heart
        className={liked ? "h-5 w-5 fill-destructive text-destructive" : "h-5 w-5 text-muted-foreground"}
        aria-hidden="true"
      />
    </button>
  );
}
