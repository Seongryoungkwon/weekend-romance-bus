import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, Clock, MapPin, Minus, Plus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reservedCount, stopTimeLabel, tourQuery, tourRoundsQuery, tourStopsQuery } from "@/lib/tours";
import { TourRoundsCard } from "@/components/tour-rounds-card";
import { formatDepartureDateTime, formatPrice, formatShortDate, isAlmostFull, isLikelyDeparture, seatLabel } from "@/lib/format";

import { RefundPolicyCard } from "@/components/refund-policy-card";
import { createReservation } from "@/lib/reservations.functions";
import { rememberBookingContact } from "@/lib/booking-contact";
import { saveRecentReservation } from "@/lib/recent-reservations";
import { SpecialBadges, SpecialPriceLine } from "@/components/special-price";
import { getStoredReferral } from "@/lib/referral-link";
import { OpenChatCard } from "@/components/open-chat-card";
import { SocialCompositionCard } from "@/components/social-composition-card";
import { AGE_GROUPS, GENDERS, SOCIAL_NOTICE } from "@/lib/social";
import { boardingLabel, boardingPointsQuery, PRE_DEPARTURE_NOTICE } from "@/lib/boarding-points";
import { BoardingPointsCard } from "@/components/boarding-points-card";
import { WalkingInfoCard } from "@/components/walking-info-card";
import { TourReviewsSection } from "@/components/tour-reviews-section";
import { TourShareSheet } from "@/components/tour-share-sheet";
import { WishlistButton } from "@/components/wishlist-button";
import { WaitlistCard } from "@/components/waitlist-card";
import { SocialProofToast } from "@/components/social-proof-toast";
import { SeatMap } from "@/components/seat-map";
import { getTakenSeats } from "@/lib/seats.functions";
import { logFunnelEvent } from "@/lib/funnel.functions";
import { funnelSessionId } from "@/lib/funnel";
import { isAssignedSeatLayout, seatsLabel, toggleSeat } from "@/lib/seat-map";
import { priceBreakdown } from "@/lib/price-breakdown";
import { isBookingClosed } from "@/lib/booking-window";
import type { AgeGroup, Gender } from "@/lib/reservation-demographics";



export const Route = createFileRoute("/tours/$tourId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(tourQuery(params.tourId)),
  head: ({ loaderData: tour, params }) => {
    const title = tour ? `${tour.title} — 낭만버스` : "투어를 찾을 수 없어요 — 낭만버스";
    const description = tour ? `${formatShortDate(tour.depart_date)} 출발 · ${tour.summary}` : "낭만버스의 다른 주말 투어를 확인해 주세요.";
    const url = `https://weekend-romance-bus.lovable.app/tours/${encodeURIComponent(params.tourId)}`;
    const localCovers = ["tour-gapyeong.jpg", "tour-ganghwa.jpg", "tour-yangpyeong.jpg", "tour-paju.jpg", "hero-bus.jpg"];
    const filename = tour?.cover_image.replace(/^\/images\//, "");
    const image = filename && localCovers.includes(filename)
      ? `https://weekend-romance-bus.lovable.app/images/share/${filename}`
      : tour?.cover_image.startsWith("https://") ? tour.cover_image : undefined;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  errorComponent: () => <p role="alert" className="py-24 text-center text-muted-foreground">투어 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>,
  notFoundComponent: () => <p className="py-24 text-center text-muted-foreground">투어를 찾을 수 없어요.</p>,
  component: TourDetail,
});

function TourDetail() {
  const { tourId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const submitReservation = useServerFn(createReservation);
  const { data: tour } = useSuspenseQuery(tourQuery(tourId));
  const { data: stops } = useQuery(tourStopsQuery(tourId));
  const { data: rounds } = useQuery({
    ...tourRoundsQuery(tour?.title ?? ""),
    enabled: Boolean(tour?.title),
  });

  const [policyAgreed, setPolicyAgreed] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [headcount, setHeadcount] = useState(1);
  const [children, setChildren] = useState(0);
  useEffect(() => {
    if (children >= headcount) setChildren(Math.max(0, headcount - 1));
  }, [headcount, children]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [boardingPoint, setBoardingPoint] = useState("");
  const [note, setNote] = useState("");
  const [ageGroup, setAgeGroup] = useState<AgeGroup | "">("");
  const [gender, setGender] = useState<Gender | "">("");
  const [travelerDiffers, setTravelerDiffers] = useState(false);
  const [travelerName, setTravelerName] = useState("");
  const [travelerPhone, setTravelerPhone] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [seats, setSeats] = useState<number[]>([]);
  const fetchTakenSeats = useServerFn(getTakenSeats);
  const assignedLayout = tour && isAssignedSeatLayout(tour.seat_layout) ? tour.seat_layout : null;
  const seatMode = assignedLayout !== null;
  const { data: takenSeatsData, refetch: refetchSeats } = useQuery({
    queryKey: ["taken-seats", tourId],
    queryFn: () => fetchTakenSeats({ data: { tourId } }),
    enabled: seatMode,
    refetchInterval: 30_000,
  });
  const takenSeats = useMemo(() => takenSeatsData ?? [], [takenSeatsData]);
  useEffect(() => {
    // 인원을 줄이면 넘치는 좌석 선택을 정리하고, 남이 먼저 가져간 좌석은 해제합니다.
    setSeats((prev) => {
      const next = prev.filter((s) => !takenSeats.includes(s)).slice(0, headcount);
      return next.length === prev.length ? prev : next;
    });
  }, [headcount, takenSeats]);
  const logFunnel = useServerFn(logFunnelEvent);
  const trackFunnel = (step: "seat_select_start" | "seat_select_complete" | "reservation_submitted", reservationNumber?: string) => {
    if (!tour) return;
    window.__lovableEvents?.track?.(`project.${step}`, { seat_layout: tour.seat_layout });
    void logFunnel({ data: { sessionId: funnelSessionId(), tourId: tour.id, step, reservationNumber } }).catch(() => {});
  };
  useEffect(() => {
    if (seatMode && headcount > 0 && seats.length === headcount) trackFunnel("seat_select_complete");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seatMode, seats.length, headcount]);
  const childAllowed = tour?.child_price != null;
  const childCount = childAllowed ? children : 0;
  const breakdown = priceBreakdown({
    price: tour?.price ?? 0,
    childPrice: tour?.child_price ?? null,
    adults: headcount - childCount,
    children: childCount,
    seats,
    layout: assignedLayout,
    front: tour?.seat_surcharge_front ?? 0,
    single: tour?.seat_surcharge_single ?? 0,
    rear: tour?.seat_discount_rear ?? 0,
  });
  const [activePhoto, setActivePhoto] = useState(0);

  const { data: boardingPoints } = useQuery(boardingPointsQuery(tourId));
  const options = useMemo(() => {
    const fromTable = (boardingPoints ?? []).map((p) => boardingLabel(p));
    if (fromTable.length > 0) return fromTable;
    const legacy = tour?.meeting_points ?? [];
    return legacy.length > 0 ? (legacy as string[]) : tour?.meeting_place ? [tour.meeting_place] : [];
  }, [boardingPoints, tour]);
  useEffect(() => {
    if (!boardingPoint && options.length > 0) setBoardingPoint(options[0] as string);
  }, [options, boardingPoint]);

  if (!tour) {
    return (
      <div className="py-24 text-center">
        <p className="font-medium">투어를 찾을 수 없어요.</p>
        <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }} className="mt-3 inline-block text-sm text-primary">
          투어 목록으로 가기
        </Link>
      </div>
    );
  }

  const soldOut = tour.status !== "open" || tour.remaining_seats === 0;
  const finished = tour.status === "finished";
  const bookingClosed = finished || isBookingClosed(tour.depart_date);
  const otherRounds = (rounds ?? []).filter((round) => round.id !== tour.id);
  const almostFull = isAlmostFull(tour.remaining_seats, tour.status);
  const veryLowSeats = almostFull && tour.remaining_seats <= 3;
  const maxSeats = Math.min(20, Math.max(1, tour.remaining_seats));
  const gallery = tour.gallery.length > 0 ? tour.gallery : [tour.cover_image];
  const joined = reservedCount(tour);
  const isConfirmed = joined >= tour.min_departure_count;
  const likelyDeparture = isLikelyDeparture(joined, tour.min_departure_count, tour.status);
  const progress = Math.min(100, Math.round((joined / Math.max(1, tour.min_departure_count)) * 100));
  const timeline: { key: string; time: string; place: string; description: string; tags: string[] }[] =
    (stops ?? []).length > 0
      ? (stops ?? []).map((stop) => ({
          key: stop.id,
          time: stopTimeLabel(stop.start_time, stop.end_time),
          place: stop.place,
          description: stop.description,
          tags: stop.tags ?? [],
        }))
      : tour.itinerary.map((stop, i) => ({
          key: `${stop.time}-${i}`,
          time: stop.time,
          place: stop.title,
          description: "",
          tags: [],
        }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tour) return;
    if (!name.trim()) {
      toast.error("예약자명을 입력해 주세요.");
      return;
    }
    if (!/^[0-9-]{9,20}$/.test(phone.trim())) {
      toast.error("연락처를 숫자로 정확히 입력해 주세요.");
      return;
    }
    if (!boardingPoint) {
      toast.error("탑승 위치를 선택해 주세요.");
      return;
    }
    if (!ageGroup) {
      toast.error("나이대를 선택해 주세요.");
      return;
    }
    if (!gender) {
      toast.error("성별을 선택해 주세요.");
      return;
    }
    if (travelerDiffers && !/^[0-9-]{9,20}$/.test(travelerPhone.trim())) {
      toast.error("탑승자 대표 연락처를 숫자로 정확히 입력해 주세요.");
      return;
    }
    if (seatMode && seats.length !== headcount) {
      toast.error(`좌석을 ${headcount}개 골라 주세요. (지금 ${seats.length}개)`);
      return;
    }
    if (!policyAgreed) {
      toast.error("취소 · 환불 정책에 동의해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const reservation = await submitReservation({
        data: {
          tourId: tour.id,
          name: name.trim(),
          phone: phone.trim(),
          headcount,
          boardingPoint,
          note: note.trim(),
          policyAgreed: true,
          marketingConsent,
          referralCode: getStoredReferral(),
          ageGroup,
          gender,
          travelerName: travelerDiffers ? travelerName.trim() : "",
          travelerPhone: travelerDiffers ? travelerPhone.trim() : "",
          seats: seatMode ? seats : [],
          childCount,


        },
      });
      if (seatMode) trackFunnel("reservation_submitted", reservation.reservationNumber);
      queryClient.setQueryData(["reservation", reservation.reservationNumber], reservation);
      rememberBookingContact({
        reservationNumber: reservation.reservationNumber,
        customerName: reservation.customerName,
        phone: reservation.phone,
        note: reservation.note,
      });
      saveRecentReservation({
        reservationNumber: reservation.reservationNumber,
        tourTitle: tour.title,
        departDate: tour.depart_date,
      });
      await queryClient.invalidateQueries({ queryKey: ["tour", tour.id] });
      await queryClient.invalidateQueries({ queryKey: ["tours"] });
      navigate({ to: "/payment/$reservationNumber", params: { reservationNumber: reservation.reservationNumber } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "예약에 실패했어요.");
      if (seatMode) void refetchSeats();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <SocialProofToast tourId={tour.id} />
      <div className="relative overflow-hidden rounded-3xl bg-card shadow-soft">
        <img
          src={gallery[activePhoto]}
          alt={`${tour.title} 사진 ${activePhoto + 1}`}
          width={1200}
          height={800}
          className="h-72 w-full object-cover sm:h-[26rem]"
        />
        <div className="flex gap-2 p-3">
          {gallery.map((photo, i) => (
            <button
              key={photo + i}
              type="button"
              onClick={() => setActivePhoto(i)}
              className={
                i === activePhoto
                  ? "h-16 w-24 overflow-hidden rounded-xl ring-2 ring-primary"
                  : "h-16 w-24 overflow-hidden rounded-xl opacity-70 transition-opacity hover:opacity-100"
              }
            >
              <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                {tour.theme}
              </span>
              <SpecialBadges tour={tour} />
              {almostFull && (
                <span className="rounded-full bg-destructive px-3 py-1 text-xs font-semibold text-destructive-foreground">
                  마감임박
                </span>
              )}
              {likelyDeparture && (
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                  출발유력
                </span>
              )}
              {tour.is_social && (
                <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                  소셜 · 혼행 전용
                </span>
              )}



            </div>
            <h1 className="mt-3 min-w-0 text-2xl font-bold sm:text-3xl">{tour.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <TourShareSheet title={tour.title} departDate={tour.depart_date} summary={tour.summary} />
              <WishlistButton tourId={tour.id} tourTitle={tour.title} variant="labeled" />
            </div>
            <p className="mt-3 text-muted-foreground">{tour.summary}</p>

            <div className="mt-5 rounded-2xl bg-card p-6 shadow-soft">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">출발 일시</p>
                  <p className="mt-1 text-2xl font-bold text-primary sm:text-3xl">
                    {formatDepartureDateTime(
                      tour.depart_date,
                      (boardingPoints ?? [])[0]?.depart_time || tour.meeting_time
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {tour.region}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 ${almostFull ? "font-semibold text-destructive" : ""}`}
                  >
                    <Users className="h-4 w-4" aria-hidden="true" />
                    {almostFull ? (
                      <span>
                        마감임박 · 잔여{" "}
                        <span className={veryLowSeats ? "inline-block animate-pulse" : ""}>
                          {tour.remaining_seats}
                        </span>
                        석
                      </span>
                    ) : (
                      seatLabel(tour.remaining_seats, tour.status)
                    )}
                    <span className={almostFull ? "font-normal text-muted-foreground" : ""}>
                      / 총 {tour.total_seats}석
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl bg-secondary p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-1 text-sm">
                <span className="font-semibold">
                  {isConfirmed
                    ? `${joined}명 모집됨 · 출발 확정`
                    : `${joined}/${tour.min_departure_count}명 모집됨`}
                </span>
                <span className="text-muted-foreground">최소 {tour.min_departure_count}명 출발</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-background">
                <div
                  className={`h-full rounded-full transition-all ${likelyDeparture ? "bg-accent" : "bg-primary"}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {isConfirmed
                  ? "최소출발인원을 채워 출발이 확정된 투어예요."
                  : likelyDeparture
                    ? "최소출발인원의 80% 이상 모집되어 출발 가능성이 높아요."
                    : `${tour.min_departure_count - joined}명 더 모이면 출발이 확정돼요. 미달 시 전액 환불해 드려요.`}
              </p>
            </div>
          </header>

          <TourRoundsCard rounds={rounds ?? []} currentTourId={tour.id} />


          {!bookingClosed && (soldOut || almostFull) && (
            <WaitlistCard tourId={tour.id} soldOut={soldOut} />
          )}


          {tour.is_social && (
            <>
              <SocialCompositionCard tourId={tour.id} />
              <div className="rounded-2xl bg-accent p-6 text-accent-foreground shadow-soft">
                <p className="text-lg font-bold">출발 전 오픈채팅방에서 서로 인사해보세요</p>
                <p className="mt-1 text-sm">
                  혼자 오시는 분이 많은 회차예요. 미리 인사만 나눠도 당일이 훨씬 편해져요.
                </p>
                {tour.open_chat_url && (
                  <div className="mt-4">
                    <OpenChatCard url={tour.open_chat_url} tourTitle={tour.title} />
                  </div>
                )}
              </div>
            </>
          )}



          <WalkingInfoCard level={tour.walking_level} distance={tour.walking_distance} note={tour.walking_note} />

          <section className="grid gap-4 sm:grid-cols-2">
            <BoardingPointsCard
              points={boardingPoints ?? []}
              fallbackPlace={tour.meeting_place}
              fallbackTime={tour.meeting_time}
            />
            <div className="rounded-2xl border-l-4 border-forest bg-card p-6 shadow-soft">
              <h2 className="flex items-center gap-1.5 text-lg font-bold">
                <MapPin className="h-4 w-4 text-forest" aria-hidden="true" />
                해산
              </h2>
              <p className="mt-2 text-2xl font-bold">{tour.dismissal_time || "-"}</p>
              <p className="mt-1 text-sm text-muted-foreground">{tour.dismissal_place || tour.meeting_place}</p>
              <p className="mt-3 rounded-xl bg-secondary p-3 text-xs text-muted-foreground">
                교통 상황에 따라 해산 시간은 30분 내외로 달라질 수 있어요.
              </p>
            </div>
          </section>

          <p className="rounded-2xl bg-secondary p-4 text-sm text-muted-foreground">{PRE_DEPARTURE_NOTICE}</p>

          <TourReviewsSection tourTitle={tour.title} />

          <section className="rounded-2xl bg-card p-6 shadow-soft">
            <h2 className="text-xl font-bold">코스 타임라인</h2>
            <ol className="mt-4 space-y-5 border-l border-border pl-5">
              {timeline.map((stop, i) => (
                <li key={stop.key} className="relative">
                  <span className="absolute -left-[1.6rem] top-1.5 h-3 w-3 rounded-full bg-primary" aria-hidden="true" />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-base font-bold">
                      <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                      {stop.time || `${i + 1}번째 일정`}
                    </span>
                    {stop.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-accent px-2 py-0.5 text-[0.7rem] font-medium text-accent-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1 font-medium">{stop.place}</p>
                  {stop.description && (
                    <p className="mt-1 text-sm text-muted-foreground">{stop.description}</p>
                  )}
                </li>
              ))}
            </ol>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-card p-6 shadow-soft">
              <h2 className="text-lg font-bold">포함 사항</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {tour.included.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-card p-6 shadow-soft">
              <h2 className="text-lg font-bold">불포함 사항</h2>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {tour.excluded.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-fit">
          {bookingClosed ? (
            <div className="space-y-4 rounded-2xl bg-card p-6 shadow-lift">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium text-muted-foreground">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                {formatShortDate(tour.depart_date)} 출발
              </div>
              <p className="text-lg font-bold">{finished ? "종료된 투어예요" : "예약이 마감된 투어예요"}</p>
              <p className="text-sm text-muted-foreground">
                {finished ? "이 회차는 이미 다녀온 투어예요." : "(출발 전날까지 예약할 수 있어요)"}
                {otherRounds.length > 0 && " 위의 회차 목록에서 예정된 다른 날짜를 골라 주세요."}
              </p>
              <Button type="button" size="lg" className="w-full" disabled>
                {finished ? "종료된 투어예요" : "예약 마감"}
              </Button>
              {otherRounds[0] ? (
                <Button asChild variant="outline" size="lg" className="w-full">
                  <Link to="/tours/$tourId" params={{ tourId: otherRounds[0].id }}>
                    다음 회차 보기 ({formatShortDate(otherRounds[0].depart_date)})
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="outline" size="lg" className="w-full">
                  <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }}>다른 투어 보기</Link>
                </Button>
              )}
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-card p-6 shadow-lift">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {formatShortDate(tour.depart_date)} {(boardingPoints ?? [])[0]?.depart_time || tour.meeting_time} 출발
            </div>

            <div className="flex items-baseline justify-between">
              <SpecialPriceLine tour={tour} size="lg" />
              <span className="text-xs text-muted-foreground">1인 기준</span>
            </div>


            <div>
              <Label>인원 선택</Label>
              <div className="mt-2 flex items-center justify-between rounded-xl bg-secondary px-3 py-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={headcount <= 1}
                  onClick={() => setHeadcount((n) => Math.max(1, n - 1))}
                  aria-label="인원 줄이기"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="text-lg font-semibold">{headcount}명</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={headcount >= maxSeats}
                  onClick={() => setHeadcount((n) => Math.min(maxSeats, n + 1))}
                  aria-label="인원 늘리기"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p
                className={`mt-1.5 text-xs ${almostFull ? "font-semibold text-destructive" : "text-muted-foreground"}`}
              >
                현재 예약 가능한 좌석은 {""}
                <span className={veryLowSeats ? "inline-block animate-pulse" : ""}>{tour.remaining_seats}</span>
                석이에요.
              </p>
              {childAllowed && (
                <div className="mt-3 rounded-xl bg-secondary px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-medium">그중 어린이</span>
                    <div className="flex items-center gap-1">
                      <Button type="button" variant="ghost" size="icon" disabled={children <= 0} onClick={() => setChildren((n) => Math.max(0, n - 1))} aria-label="어린이 줄이기">
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-10 text-center text-lg font-semibold">{children}명</span>
                      <Button type="button" variant="ghost" size="icon" disabled={children >= headcount - 1} onClick={() => setChildren((n) => Math.min(headcount - 1, n + 1))} aria-label="어린이 늘리기">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    어린이(만 12세 이하) 1인 {formatPrice(tour.child_price ?? 0)}. 아이도 법에 따라 좌석 1개가 필요하고, 성인 1명 이상이 함께 타야 해요. 당일 나이 확인 서류(등본 등)를 챙겨 주세요.
                  </p>
                </div>
              )}
            </div>

            {seatMode && (
              <div>
                <Label>좌석 선택</Label>
                <p className="mb-2 mt-1 text-sm text-muted-foreground">
                  인원수만큼 원하는 자리를 눌러 주세요. ({seats.length}/{headcount})
                </p>
                <SeatMap
                  taken={takenSeats}
                  selected={seats}
                  front={tour.seat_surcharge_front}
                  single={tour.seat_surcharge_single}
                  rear={tour.seat_discount_rear}
                  layout={assignedLayout ?? "premium28"}
                  onSeatClick={(seat) => {
                    if (seats.length === 0) trackFunnel("seat_select_start");
                    setSeats((prev) => toggleSeat(prev, seat, headcount, takenSeats));
                  }}
                />
                {seats.length > 0 && (
                  <p className="mt-2 text-sm font-medium">
                    선택한 좌석: {seatsLabel(seats)}
                  </p>
                )}
              </div>
            )}

            <div>
              <Label htmlFor="name">예약자명</Label>
              <Input id="name" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="홍길동" />
            </div>

            <div>
              <Label htmlFor="phone">연락처</Label>
              <Input
                id="phone"
                value={phone}
                maxLength={20}
                inputMode="tel"
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010-1234-5678"
              />
            </div>

            <div className="space-y-3 rounded-2xl bg-secondary p-4">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={travelerDiffers}
                  onChange={(e) => setTravelerDiffers(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                />
                <span>
                  예약자와 실제 탑승 대표자가 달라요
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    탑승 안내 문자를 탑승자에게 보내드려요. 예약 조회 · 취소는 예약자 연락처로만 가능해요.
                  </span>
                </span>
              </label>

              {travelerDiffers && (
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="traveler-name">탑승자 대표 이름 (선택)</Label>
                    <Input
                      id="traveler-name"
                      value={travelerName}
                      maxLength={30}
                      onChange={(e) => setTravelerName(e.target.value)}
                      placeholder="김낭만"
                    />
                  </div>
                  <div>
                    <Label htmlFor="traveler-phone">탑승자 대표 연락처</Label>
                    <Input
                      id="traveler-phone"
                      value={travelerPhone}
                      maxLength={20}
                      inputMode="tel"
                      onChange={(e) => setTravelerPhone(e.target.value)}
                      placeholder="010-9876-5432"
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="boarding">탑승 위치 {options.length > 1 && "(원하는 승차지점을 골라주세요)"}</Label>
              <select
                id="boarding"
                value={boardingPoint}
                onChange={(e) => setBoardingPoint(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {options.map((point) => (
                  <option key={point} value={point}>
                    {point}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="note">요청사항 (선택)</Label>
              <Textarea
                id="note"
                value={note}
                maxLength={300}
                onChange={(e) => setNote(e.target.value)}
                placeholder="유아 동반, 좌석 요청 등 편하게 적어주세요."
                rows={3}
              />
            </div>

            <div className="space-y-3 rounded-2xl bg-secondary p-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {tour.is_social ? SOCIAL_NOTICE : "예약 정보 확인과 투어 운영을 위해 사용해요. 나이대와 성별을 모두 선택해 주세요."}
              </p>
              <div>
                <Label htmlFor="age-group">나이대 (필수)</Label>
                <select
                  id="age-group"
                  required
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value as AgeGroup | "")}
                  className="mt-1 h-12 w-full rounded-md border border-input bg-background px-3 text-base"
                >
                  {AGE_GROUPS.map((item) => (
                    <option key={item.value || "none"} value={item.value} disabled={!item.value}>
                      {item.value ? item.label : "선택해 주세요"}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="gender">성별 (필수)</Label>
                <select
                  id="gender"
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender | "")}
                  className="mt-1 h-12 w-full rounded-md border border-input bg-background px-3 text-base"
                >
                  {GENDERS.map((item) => (
                    <option key={item.value || "none"} value={item.value} disabled={!item.value}>
                      {item.value ? item.label : "선택해 주세요"}
                    </option>
                  ))}
                </select>
              </div>
            </div>



            <RefundPolicyCard agreed={policyAgreed} onAgreedChange={setPolicyAgreed} />

            <div className="border-t border-border pt-4">
              <div className="flex items-start gap-3">
                <Checkbox
                  id="marketing-consent"
                  checked={marketingConsent}
                  onCheckedChange={(checked) => setMarketingConsent(checked === true)}
                  aria-describedby="marketing-consent-notice"
                  className="mt-1 shrink-0"
                />
                <Label htmlFor="marketing-consent" className="block cursor-pointer text-sm leading-relaxed">
                  [선택] 신규 투어 소식과 할인 혜택을 문자·카카오톡으로 받을게요
                </Label>
              </div>
              <p id="marketing-consent-notice" className="mt-2 pl-7 text-xs leading-relaxed text-muted-foreground">
                동의하지 않아도 예약할 수 있어요. 언제든 수신을 거부할 수 있어요.
              </p>
            </div>

            <div className="border-t border-border pt-4" aria-live="polite">
              <p className="mb-2 text-sm font-semibold">예상 결제 금액</p>
              <ul className="space-y-1.5 text-sm">
                {breakdown.lines.map((line) => (
                  <li key={line.label} className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">{line.label}</span>
                    <span className={line.amount < 0 ? "font-medium text-primary" : "font-medium"}>
                      {line.amount < 0 ? `-${formatPrice(-line.amount)}` : line.amount > 0 && line.label.includes("좌석") ? `+${formatPrice(line.amount)}` : formatPrice(line.amount)}
                    </span>
                  </li>
                ))}
              </ul>
              {seatMode && seats.length < headcount && (
                <p className="mt-2 text-xs text-muted-foreground">좌석을 고르면 좌석별 추가요금·할인이 바로 반영돼요.</p>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-dashed border-border pt-3">
                <span className="text-base font-semibold">총 결제 예정 금액</span>
                <span className="text-xl font-bold">{formatPrice(breakdown.total)}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">할인 코드는 결제 화면에서 추가로 적용돼요.</p>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={soldOut || submitting || !policyAgreed || !ageGroup || !gender || (seatMode && seats.length !== headcount)}>
              {soldOut ? "예약 마감된 투어예요" : submitting ? "좌석 확보 중..." : "결제하기"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              좌석은 30분 동안 확보되며, 그 안에 결제하지 않으면 자동 취소돼요.
            </p>
          </form>
          )}
        </aside>
      </div>
    </div>
  );
}
