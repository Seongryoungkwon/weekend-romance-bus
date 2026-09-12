import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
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
  variant?: "overlay" | "inline";
  iconOnly?: boolean;
}) {
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    const sync = () => setLiked(isWishlisted(tourId));
    sync();
    return subscribeWishlist(sync);
  }, [tourId]);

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
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = toggleWishlist(tourId);
        setLiked(next);
        toast.success(next ? `${tourTitle || "투어"}를 찜했어요.` : "찜을 해제했어요.");
      }}
    >
      <Heart
        className={liked ? "h-5 w-5 fill-destructive text-destructive" : "h-5 w-5 text-muted-foreground"}
        aria-hidden="true"
      />
    </button>
  );
}
