import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CalendarDays, Heart, MapPin, Ticket } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { toursQuery } from "@/lib/tours";
import { formatDate, formatPrice, seatLabel } from "@/lib/format";
import { loadWishlist, subscribeWishlist } from "@/lib/wishlist";

/** 하단 탭바 "찜" 버튼에서 여는 찜한 투어 바텀시트 */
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
        className="mx-auto max-h-[80vh] w-full max-w-md overflow-y-auto rounded-t-3xl"
      >
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 fill-destructive text-destructive" aria-hidden="true" />
            찜한 투어
            {liked.length > 0 && (
              <span className="text-sm font-normal text-muted-foreground">{liked.length}개</span>
            )}
          </SheetTitle>
        </SheetHeader>

        {liked.length === 0 ? (
          <div className="mt-4 rounded-xl bg-secondary p-6 text-center">
            <p className="text-sm text-muted-foreground">
              아직 찜한 투어가 없어요. 마음에 드는 투어에 하트를 눌러보세요.
            </p>
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: "", price: "all" }}
              onClick={() => onOpenChange(false)}
            >
              <Button className="mt-3 gap-2">
                <Ticket className="h-4 w-4" aria-hidden="true" />
                투어 둘러보기
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="mt-4 space-y-3 pb-[env(safe-area-inset-bottom)]">
            {liked.map((tour) => (
              <li key={tour.id}>
                <Link
                  to="/tours/$tourId"
                  params={{ tourId: tour.id }}
                  onClick={() => onOpenChange(false)}
                  className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-3 rounded-xl bg-secondary p-3 transition-colors hover:bg-secondary/70"
                >
                  <img
                    src={tour.cover_image}
                    alt=""
                    loading="lazy"
                    className="h-16 w-20 rounded-lg object-cover"
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{tour.title}</span>
                    <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDate(tour.depart_date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {tour.region}
                      </span>
                      <span>{seatLabel(tour.remaining_seats, tour.status)}</span>
                    </span>
                    <span className="mt-1 block text-sm font-bold text-primary">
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
