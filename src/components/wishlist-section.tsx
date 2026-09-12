import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronRight, Heart, MapPin, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toursQuery } from "@/lib/tours";
import { formatDate, formatPrice, seatLabel } from "@/lib/format";
import { loadWishlist, removeWishlist, subscribeWishlist } from "@/lib/wishlist";

/** 마이페이지 "찜한 투어" 섹션 */
export function WishlistSection() {
  const [ids, setIds] = useState<string[]>([]);
  const { data: tours } = useQuery(toursQuery);

  useEffect(() => {
    const sync = () => setIds(loadWishlist());
    sync();
    return subscribeWishlist(sync);
  }, []);

  const liked = (tours ?? []).filter((t) => ids.includes(t.id));

  return (
    <section className="mt-6 rounded-2xl bg-card p-6 shadow-soft">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Heart className="h-5 w-5 text-destructive" aria-hidden="true" />
        찜한 투어
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">이 기기에 저장된 찜 목록이에요.</p>

      {liked.length === 0 ? (
        <div className="mt-4 rounded-xl bg-secondary p-5 text-center">
          <p className="text-sm text-muted-foreground">아직 찜한 투어가 없어요. 마음에 드는 투어에 하트를 눌러보세요.</p>
          <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }}>
            <Button className="mt-3 gap-2">
              <Ticket className="h-4 w-4" aria-hidden="true" />
              투어 둘러보기
            </Button>
          </Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {liked.map((tour) => (
            <li key={tour.id} className="rounded-xl bg-secondary p-4">
              <Link
                to="/tours/$tourId"
                params={{ tourId: tour.id }}
                className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-3"
              >
                <img
                  src={tour.cover_image}
                  alt=""
                  loading="lazy"
                  className="h-14 w-16 rounded-lg object-cover"
                />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{tour.title}</span>
                  <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDate(tour.depart_date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {tour.region}
                    </span>
                    <span>{seatLabel(tour.remaining_seats, tour.status)}</span>
                    <span>{formatPrice(tour.price)}</span>
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
              <Button
                variant="ghost"
                size="sm"
                className="mt-1 gap-1.5 text-muted-foreground"
                onClick={() => removeWishlist(tour.id)}
              >
                <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                찜 해제
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
