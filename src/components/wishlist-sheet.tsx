import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CalendarDays, Heart, MapPin, Ticket } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { toursQuery } from "@/lib/tours";
import { formatDate, formatPrice, seatLabel } from "@/lib/format";
import { loadWishlist, subscribeWishlist } from "@/lib/wishlist";

/** 하단 탭바/헤더 "찜" 버튼에서 여는 찜한 투어 바텀시트 */
export function WishlistSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const { data: tours = [] } = useQuery(toursQuery);

  useEffect(() => {
    const sync = () => setIds(loadWishlist());
    sync();
    return subscribeWishlist(sync);
  }, []);

  const liked = tours.filter((t) => ids.includes(t.id));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[82vh] w-full max-w-lg overflow-y-auto rounded-t-2xl"
      >
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 text-base font-bold">
            <Heart className="h-4.5 w-4.5 fill-destructive text-destructive" aria-hidden="true" />
            찜한 노선 목록
            {liked.length > 0 && (
              <span className="rounded bg-accent px-1.5 py-0.5 text-xs font-semibold text-accent-foreground tabular-nums">
                {liked.length}건
              </span>
            )}
          </SheetTitle>
        </SheetHeader>

        {liked.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-secondary/40 p-6 text-center">
            <p className="text-sm text-muted-foreground">
              아직 찜한 노선이 없어요. 관심 있는 주말 투어에 하트를 눌러 저장해 보세요.
            </p>
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: "", price: "all" }}
              onClick={() => onOpenChange(false)}
            >
              <Button className="mt-3.5 gap-2" size="sm">
                <Ticket className="h-4 w-4" aria-hidden="true" />
                전체 투어 둘러보기
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="mt-4 space-y-2.5 pb-[env(safe-area-inset-bottom)] tabular-nums">
            {liked.map((tour) => (
              <li key={tour.id}>
                <Link
                  to="/tours/$tourId"
                  params={{ tourId: tour.id }}
                  onClick={() => onOpenChange(false)}
                  className="grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/40 hover:bg-secondary/35"
                >
                  <img
                    src={tour.cover_image}
                    alt=""
                    loading="lazy"
                    className="h-16 w-21 rounded-lg border border-border/60 object-cover"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-foreground">
                      {tour.title}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-medium text-primary">
                        <CalendarDays className="h-3 w-3" aria-hidden="true" />
                        {formatDate(tour.depart_date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {tour.region}
                      </span>
                      <span>{seatLabel(tour.remaining_seats, tour.status)}</span>
                    </span>
                    <span className="mt-1 block text-sm font-bold text-foreground">
                      {formatPrice(tour.price)}
                      <span className="text-xs font-normal text-muted-foreground"> / 1인</span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SheetContent>
    </Sheet>
  );
}
