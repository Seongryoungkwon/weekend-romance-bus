import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronRight, Heart, MapPin, Ticket, X } from "lucide-react";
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
    <section className="mt-6 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold sm:text-lg">
          <Heart className="h-4.5 w-4.5 text-destructive" aria-hidden="true" />
          찜한 노선
        </h2>
        <span className="text-xs font-semibold text-muted-foreground tabular-nums">
          {liked.length}건
        </span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
        현재 브라우저에 저장된 관심 노선 목록입니다.
      </p>

      {liked.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-border bg-secondary/40 p-5 text-center">
          <p className="text-sm text-muted-foreground">저장된 관심 노선이 없습니다.</p>
          <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }}>
            <Button className="mt-3 gap-2" size="sm">
              <Ticket className="h-4 w-4" aria-hidden="true" />
              투어 둘러보기
            </Button>
          </Link>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-lg border border-border/80 tabular-nums">
          {liked.map((tour) => (
            <li
              key={tour.id}
              className="flex items-center gap-3 p-3.5 transition-colors hover:bg-secondary/35"
            >
              <Link
                to="/tours/$tourId"
                params={{ tourId: tour.id }}
                className="grid min-w-0 flex-1 grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-3"
              >
                <img
                  src={tour.cover_image}
                  alt=""
                  loading="lazy"
                  className="h-13 w-16 rounded-md border border-border/60 object-cover"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-foreground">
                    {tour.title}
                  </span>
                  <span className="mt-0.5 flex flex-wrap gap-x-2.5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-medium text-primary">
                      <CalendarDays className="h-3 w-3" aria-hidden="true" />
                      {formatDate(tour.depart_date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {tour.region}
                    </span>
                    <span>{seatLabel(tour.remaining_seats, tour.status)}</span>
                    <span className="font-semibold text-foreground">{formatPrice(tour.price)}</span>
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                aria-label={`${tour.title} 찜 해제`}
                onClick={() => removeWishlist(tour.id)}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
