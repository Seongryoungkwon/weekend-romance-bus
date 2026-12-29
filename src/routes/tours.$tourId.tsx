import { PUBLIC_SITE_ORIGIN } from "@/lib/sitemap";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  departureConfirmed,
  reservedCount,
  stopTimeLabel,
  tourQuery,
  tourRoundsQuery,
  tourStopsQuery,
} from "@/lib/tours";
import { TourRoundsCard } from "@/components/tour-rounds-card";
import {
  formatCompactDeparture,
  formatPrice,
  formatShortDate,
  isAlmostFull,
  isLikelyDeparture,
  seatLabel,
} from "@/lib/format";

import { BookingConsents } from "@/components/booking-consents";
import { z } from "zod";
import { getGroupRoom } from "@/lib/group-travel.functions";
import { createGroupReservation, createReservation } from "@/lib/reservations.functions";
import { rememberBookingContact, rememberBookingGroup } from "@/lib/booking-contact";
import { saveRecentReservation } from "@/lib/recent-reservations";
import { SpecialBadges, SpecialPriceLine } from "@/components/special-price";
import { getStoredReferral } from "@/lib/referral-link";
import { SocialCompositionCard } from "@/components/social-composition-card";
import { AGE_GROUPS, GENDERS, SOCIAL_NOTICE } from "@/lib/social";
import { isSampleTour, sampleTakenSeats } from "@/lib/sample-tours";
import { boardingLabel, boardingPointsQuery, PRE_DEPARTURE_NOTICE } from "@/lib/boarding-points";
import { BoardingPointsCard } from "@/components/boarding-points-card";
import { WalkingInfoCard } from "@/components/walking-info-card";
import { RefundPolicyCard } from "@/components/refund-policy-card";
import { TourReviewsSection } from "@/components/tour-reviews-section";
import { PdpJaemiroGuide } from "@/components/pdp-jaemiro-guide";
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
import { getTourStage, TOUR_STAGE_COLOR, TOUR_STAGE_LABEL } from "@/lib/tour-stage";
import { themeColor } from "@/lib/theme-color";

export const Route = createFileRoute("/tours/$tourId")({
  staticData: { sitemap: true },
  validateSearch: (s: Record<string, unknown>) =>
    z
      .object({
        party: z.string().uuid().optional().catch(undefined),
        round: z.string().uuid().optional().catch(undefined),
      })
      .parse(s),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(tourQuery(params.tourId)),
  head: ({ loaderData: tour, params }) => {
    const title = tour ? `${tour.title} — 재미로여행` : "투어를 찾을 수 없어요 — 재미로여행";
    const description = tour
      ? `${formatShortDate(tour.depart_date)} 출발 · ${tour.summary}`
      : "재미로여행의 다른 주말 투어를 확인해 주세요.";
    const url = `${PUBLIC_SITE_ORIGIN}/tours/${encodeURIComponent(params.tourId)}`;
    const localCovers = [
      "tour-gapyeong.jpg",
      "tour-ganghwa.jpg",
      "tour-yangpyeong.jpg",
      "tour-paju.jpg",
      "hero-bus.jpg",
    ];
    const filename = tour?.cover_image.replace(/^\/images\//, "");
    const image =
      filename && localCovers.includes(filename)
        ? `${PUBLIC_SITE_ORIGIN}/images/share/${filename}`
        : tour?.cover_image.startsWith("https://")
          ? tour.cover_image
          : undefined;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(image
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  errorComponent: () => (
    <p role="alert" className="py-24 text-center text-muted-foreground">
      투어 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
    </p>
  ),
  notFoundComponent: () => (
    <p className="py-24 text-center text-muted-foreground">투어를 찾을 수 없어요.</p>
  ),
  component: TourDetail,
});

const selectClass =
  "mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground shadow-2xs transition-colors hover:border-foreground/25 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20";

function TourDetail() {
  const { tourId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const submitReservation = useServerFn(createReservation);
  const { party, round } = Route.useSearch();
  const submitGroup = useServerFn(createGroupReservation);
  const getRoom = useServerFn(getGroupRoom);
  const membership = useQuery({
    queryKey: ["group-booking", tourId, party, round],
    gcTime: 0,
    retry: false,
    queryFn: () => getRoom({ data: { groupId: party ?? null, campaignId: round ?? null } }),
    enabled: Boolean(party && round),
    refetchInterval: 20000,
  });
  const { data: listed } = useSuspenseQuery(tourQuery(tourId));
  const linked = membership.data?.campaigns.some((c) => c.id === round && c.tourId === tourId);
  const groupRoom = linked ? membership.data?.room : null;
  const extra = groupRoom?.counts.held ?? 0;
  const tour = useMemo(
    () =>
      listed && extra ? { ...listed, remaining_seats: listed.remaining_seats + extra } : listed,
    [listed, extra],
  );
  const { data: stops } = useQuery(tourStopsQuery(tourId));
  const { data: rounds } = useQuery({
    ...tourRoundsQuery(tour?.title ?? ""),
    enabled: Boolean(tour?.title),
  });

  const [termsAgreed, setTermsAgreed] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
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
  useEffect(() => {
    if (party) {
      setHeadcount(1);
      setTravelerDiffers(false);
    }
  }, [party]);
  const [travelerName, setTravelerName] = useState("");
  const [travelerPhone, setTravelerPhone] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [seats, setSeats] = useState<number[]>([]);
  const fetchTakenSeats = useServerFn(getTakenSeats);
  const assignedLayout = tour && isAssignedSeatLayout(tour.seat_layout) ? tour.seat_layout : null;
  const seatMode = assignedLayout !== null;
  const { data: takenSeatsData, refetch: refetchSeats } = useQuery({
    queryKey: ["taken-seats", tourId],
    queryFn: () =>
      tour && isSampleTour(tour.id)
        ? sampleTakenSeats(tour)
        : fetchTakenSeats({ data: { tourId } }),
    enabled: seatMode,
    refetchInterval: 30_000,
  });
  const takenSeats = useMemo(() => takenSeatsData ?? [], [takenSeatsData]);
  useEffect(() => {
    setSeats((prev) => {
      const next = prev.filter((s) => !takenSeats.includes(s)).slice(0, headcount);
      return next.length === prev.length ? prev : next;
    });
  }, [headcount, takenSeats]);
  const logFunnel = useServerFn(logFunnelEvent);
  const trackFunnel = (
    step: "seat_select_start" | "seat_select_complete" | "reservation_submitted",
    reservationNumber?: string,
  ) => {
    if (!tour || isSampleTour(tour.id)) return;
    window.__lovableEvents?.track?.(`project.${step}`, { seat_layout: tour.seat_layout });
    void logFunnel({
      data: { sessionId: funnelSessionId(), tourId: tour.id, step, reservationNumber },
    }).catch(() => {});
  };
  useEffect(() => {
    if (seatMode && headcount > 0 && seats.length === headcount)
      trackFunnel("seat_select_complete");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seatMode, seats.length, headcount]);
  const childAllowed = !party && tour?.child_price != null;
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

  // 휴대폰에서는 예약 양식을 아래에서 올라오는 창으로 엽니다.
  const [bookingOpen, setBookingOpen] = useState(false);
  const closeBookingRef = useRef<HTMLButtonElement>(null);
  const openBookingRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!bookingOpen) return;
    const opener = openBookingRef.current;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => setBookingOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.body.style.overflow = "hidden";
    closeBookingRef.current?.focus();
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", close);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", close);
      opener?.focus();
    };
  }, [bookingOpen]);
  useEffect(() => setBookingOpen(false), [tourId]);

  const { data: boardingPoints } = useQuery(boardingPointsQuery(tourId));
  const options = useMemo(() => {
    const fromTable = (boardingPoints ?? []).map((p) => boardingLabel(p));
    if (fromTable.length > 0) return fromTable;
    const legacy = tour?.meeting_points ?? [];
    return legacy.length > 0
      ? (legacy as string[])
      : tour?.meeting_place
        ? [tour.meeting_place]
        : [];
  }, [boardingPoints, tour]);
  useEffect(() => {
    if (!boardingPoint && options.length > 0) setBoardingPoint(options[0] as string);
  }, [options, boardingPoint]);

  if (!tour) {
    return (
      <div className="py-24 text-center">
        <p className="font-medium">투어를 찾을 수 없어요.</p>
        <Link
          to="/tours"
          search={{ q: "", date: "", theme: "", price: "all" }}
          className="mt-3 inline-block text-sm text-primary"
        >
          투어 목록으로 가기
        </Link>
      </div>
    );
  }

  if (party && !groupRoom)
    return (
      <div className="mx-auto max-w-xl space-y-4 p-8">
        {membership.isFetching
          ? "모임 예약을 확인하고 있어요."
          : "모임 참여 승인과 여행 회차를 확인해 주세요."}
        <Link to="/groups" search={{ group: party, survey: round }} className="block underline">
          모임여행으로 돌아가기
        </Link>
      </div>
    );
  const soldOut = tour.status !== "open" || tour.remaining_seats === 0;
  const finished = tour.status === "finished";
  const bookingClosed = finished || isBookingClosed(tour.depart_date);
  const otherRounds = (rounds ?? []).filter((round) => round.id !== tour.id);
  const almostFull = isAlmostFull(tour.remaining_seats, tour.status);
  const veryLowSeats = almostFull && tour.remaining_seats <= 3;
  const maxSeats = party ? 1 : Math.min(20, Math.max(1, tour.remaining_seats));
  const gallery = tour.gallery.length > 0 ? tour.gallery : [tour.cover_image];
  const joined = reservedCount(tour);
  const isConfirmed = departureConfirmed(tour);
  const likelyDeparture = isLikelyDeparture(joined, tour.min_departure_count, tour.status);
  const stage = getTourStage(tour);
  const progress = Math.min(
    100,
    Math.round((joined / Math.max(1, tour.min_departure_count)) * 100),
  );
  const timeline: {
    key: string;
    time: string;
    place: string;
    description: string;
    tags: string[];
  }[] =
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
    if (isSampleTour(tour.id)) {
      toast.info("화면 확인용 샘플 일정이라 예약되지 않아요.");
      return;
    }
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
    if (!termsAgreed || !privacyAgreed) {
      toast.error("필수 동의 항목에 모두 동의해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        tourId: tour.id,
        name: name.trim(),
        phone: phone.trim(),
        headcount,
        boardingPoint,
        note: note.trim(),
        termsAgreed,
        privacyAgreed,
        marketingConsent,
        referralCode: getStoredReferral(),
        ageGroup,
        gender,
        travelerName: travelerDiffers ? travelerName.trim() : "",
        travelerPhone: travelerDiffers ? travelerPhone.trim() : "",
        seats: seatMode ? seats : [],
        childCount,
      };
      const reservation = party
        ? await submitGroup({
            data: {
              ...payload,
              groupId: party,
              headcount: 1,
              childCount: 0,
              travelerName: "",
              travelerPhone: "",
            },
          })
        : await submitReservation({ data: payload });
      if (seatMode) trackFunnel("reservation_submitted", reservation.reservationNumber);
      queryClient.setQueryData(["reservation", reservation.reservationNumber], reservation);
      rememberBookingContact({
        reservationNumber: reservation.reservationNumber,
        customerName: reservation.customerName,
        phone: reservation.phone,
        note: reservation.note,
      });
      if (party && round) rememberBookingGroup(reservation.reservationNumber, party, round);
      saveRecentReservation({
        reservationNumber: reservation.reservationNumber,
        tourTitle: tour.title,
        departDate: tour.depart_date,
      });
      await queryClient.invalidateQueries({ queryKey: ["tour", tour.id] });
      await queryClient.invalidateQueries({ queryKey: ["tours"] });
      navigate({
        to: "/payment/$reservationNumber",
        params: { reservationNumber: reservation.reservationNumber },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "예약에 실패했어요.");
      if (seatMode) void refetchSeats();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-6 md:py-8">
      <SocialProofToast tourId={tour.id} />
      {party && (
        <div className="mb-4 flex flex-wrap justify-between gap-2 rounded-xl bg-accent p-4 text-sm font-semibold">
          <span>모임 개인 예약 · 본인 1명 · 팀 보류 {extra}석 포함</span>
          <Link to="/groups" search={{ group: party, survey: round }} className="underline">
            내 모임으로
          </Link>
        </div>
      )}

      {/* 휴대폰: 화면을 꽉 채우고 옆으로 미는 사진 */}
      <div className="relative -mx-4 md:hidden" inert={bookingOpen}>
        <div
          className="scrollbar-hide flex snap-x snap-mandatory overflow-x-auto"
          onScroll={(e) =>
            setActivePhoto(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
          }
        >
          {gallery.map((photo, i) => (
            <img
              key={photo + i}
              src={photo}
              alt={`${tour.title} 사진 ${i + 1}`}
              width={1200}
              height={800}
              className="h-88 w-full shrink-0 snap-center object-cover"
            />
          ))}
        </div>
        <Link
          to="/tours"
          search={{ q: "", date: "", theme: "", price: "all" }}
          aria-label="투어 목록으로"
          className="absolute top-3 left-3 flex h-11 w-11 items-center justify-center rounded-full bg-card text-foreground shadow-soft active:scale-95"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </Link>
        <span className="absolute right-3 bottom-9 rounded-full bg-navy/80 px-2.5 py-1 text-xs font-semibold text-navy-foreground tabular-nums">
          {activePhoto + 1} / {gallery.length}
        </span>
      </div>

      {/* 상단 갤러리 쇼케이스 */}
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card shadow-soft md:block">
        <div className="relative bg-navy">
          <img
            src={gallery[activePhoto]}
            alt={`${tour.title} 사진 ${activePhoto + 1}`}
            width={1200}
            height={800}
            className="h-68 w-full object-cover sm:h-[25rem]"
          />
          <span className="absolute bottom-3 right-3 rounded-md bg-navy/80 px-2.5 py-1 text-xs font-semibold text-navy-foreground backdrop-blur-sm tabular-nums">
            {activePhoto + 1} / {gallery.length}
          </span>
        </div>
        {gallery.length > 1 && (
          <div className="scrollbar-hide flex gap-2 overflow-x-auto border-t border-border p-2.5">
            {gallery.map((photo, i) => (
              <button
                key={photo + i}
                type="button"
                onClick={() => setActivePhoto(i)}
                className={
                  i === activePhoto
                    ? "h-14 w-22 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-2 ring-primary"
                    : "h-14 w-22 shrink-0 cursor-pointer overflow-hidden rounded-lg opacity-65 transition-opacity hover:opacity-100"
                }
              >
                <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative -mt-6 grid gap-7 md:mt-7 lg:grid-cols-[1fr_23.5rem]">
        <div className="app-sections min-w-0 md:space-y-6" inert={bookingOpen}>
          {/* 핵심 요약 및 고밀도 스펙 바 */}
          <header className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${themeColor(tour.theme).solid}`}
                >
                  {tour.theme}
                </span>
                <SpecialBadges tour={tour} />
                {isConfirmed && stage === "almostFull" && (
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${TOUR_STAGE_COLOR.confirmed.solid}`}
                  >
                    {TOUR_STAGE_LABEL.confirmed}
                  </span>
                )}
                <span
                  className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${TOUR_STAGE_COLOR[stage].solid}`}
                >
                  {TOUR_STAGE_LABEL[stage]}
                </span>
                {tour.is_social && (
                  <span className="rounded-md bg-navy px-2.5 py-0.5 text-xs font-semibold text-navy-foreground">
                    소셜 · 혼행 전용
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <TourShareSheet
                  title={tour.title}
                  departDate={tour.depart_date}
                  summary={tour.summary}
                />
                <WishlistButton tourId={tour.id} tourTitle={tour.title} variant="labeled" />
              </div>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {tour.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {tour.summary}
            </p>

            {/* 4열 운행 핵심 지표 (단색 톤 통일 · 1줄 정렬) */}
            <dl className="mt-5 grid grid-cols-2 gap-2.5 tabular-nums sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-secondary/45 p-3">
                <dt className="text-xs font-semibold text-muted-foreground">출발 일시</dt>
                <dd className="mt-1 truncate text-base font-extrabold whitespace-nowrap text-foreground">
                  {formatCompactDeparture(
                    tour.depart_date,
                    (boardingPoints ?? [])[0]?.depart_time || tour.meeting_time,
                  )}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-secondary/45 p-3">
                <dt className="text-xs font-semibold text-muted-foreground">주요 행선지</dt>
                <dd className="mt-1 inline-flex items-center gap-1 truncate text-base font-extrabold whitespace-nowrap text-foreground">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {tour.region}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-secondary/45 p-3">
                <dt className="text-xs font-semibold text-muted-foreground">잔여 / 총 좌석</dt>
                <dd className="mt-1 inline-flex items-center gap-1 text-base font-extrabold whitespace-nowrap text-foreground">
                  <Users
                    className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className={almostFull ? "text-destructive" : "text-foreground"}>
                    {soldOut ? "0석" : `${tour.remaining_seats}석`}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">
                    / {tour.total_seats}석
                  </span>
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-secondary/45 p-3">
                <dt className="text-xs font-semibold text-muted-foreground">출발 기준</dt>
                <dd className="mt-1 text-base font-extrabold whitespace-nowrap text-foreground">
                  최소 {tour.min_departure_count}명
                </dd>
              </div>
            </dl>

            {/* 모집 달성 게이지 (출발 확정 시 초록색 계열로 일관 표시) */}
            {tour.paid_seats == null ? (
              <p className="mt-4 text-sm text-muted-foreground">
                결제 인원과 출발 여부를 확인 중입니다.
              </p>
            ) : (
              <div className="mt-4 rounded-lg border border-border/70 bg-card p-3.5 tabular-nums">
                <div className="flex flex-wrap items-baseline justify-between gap-1 text-xs sm:text-sm">
                  <span className="font-bold text-foreground">
                    {isConfirmed
                      ? `현재 ${joined}명 예약 · 출발 확정 완료`
                      : `현재 ${joined} / ${tour.min_departure_count}명 모집 (${progress}%)`}
                  </span>
                  <span className="text-xs text-muted-foreground">미달 취소 시 전액 환불</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isConfirmed
                        ? "bg-stage-confirmed"
                        : likelyDeparture
                          ? "bg-stage-likely"
                          : "bg-primary"
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {isConfirmed
                    ? "최소출발인원을 충족하여 정상 운행이 확정된 회차입니다."
                    : likelyDeparture
                      ? "최소출발인원의 80% 이상 모집되어 출발 가능성이 매우 높습니다."
                      : tour.group_managed
                        ? "유료 인원과 배차를 확인한 뒤 운영자가 출발을 승인합니다."
                        : `${tour.min_departure_count - joined}명 추가 모집 시 출발이 확정됩니다.`}
                </p>
              </div>
            )}
          </header>

          <TourRoundsCard rounds={rounds ?? []} currentTourId={tour.id} />

          {!bookingClosed && (soldOut || almostFull) && (
            <WaitlistCard tourId={tour.id} soldOut={soldOut} />
          )}

          {tour.is_social && (
            <>
              <SocialCompositionCard tourId={tour.id} />
              <div className="rounded-xl border border-primary/20 bg-accent/60 p-5 text-foreground shadow-2xs">
                <p className="text-base font-bold text-accent-foreground">
                  출발 전 전용 오픈채팅방 안내
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  혼자 참여하시는 분이 많은 소셜 회차입니다. 출발 전 가볍게 인사와 일정을 나눌 수
                  있습니다.
                </p>
                <p className="mt-2.5 text-xs font-semibold text-primary">
                  보안을 위해 오픈채팅방 링크는 결제 완료 후 예약완료 및 예약조회 화면에서만
                  표시됩니다.
                </p>
              </div>
            </>
          )}

          <WalkingInfoCard
            level={tour.walking_level}
            distance={tour.walking_distance}
            note={tour.walking_note}
          />

          <section className="grid gap-4 sm:grid-cols-2">
            <BoardingPointsCard
              points={boardingPoints ?? []}
              fallbackPlace={tour.meeting_place}
              fallbackTime={tour.meeting_time}
            />
            <div className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-base font-bold">
                  <MapPin className="h-4 w-4 text-forest" aria-hidden="true" />
                  해산 안내
                </h2>
                <span className="rounded bg-forest/10 px-2 py-0.5 text-[11px] font-semibold text-forest">
                  귀경 지점
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">
                {tour.dismissal_time || "-"}
              </p>
              <p className="mt-1 text-sm font-medium text-foreground">
                {tour.dismissal_place || tour.meeting_place}
              </p>
              <p className="mt-4 rounded-lg bg-secondary/70 p-3 text-xs leading-relaxed text-muted-foreground">
                도로 및 현지 교통 상황에 따라 도착·해산 시각은 30분 내외로 변동될 수 있습니다.
              </p>
            </div>
          </section>

          <p className="rounded-xl border border-border/80 bg-secondary/50 px-4 py-3.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {PRE_DEPARTURE_NOTICE}
          </p>

          {/* 코스 타임라인 */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
              <h2 className="text-lg font-bold tracking-tight">상세 운행 타임라인</h2>
              <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                총 {timeline.length}개 코스
              </span>
            </div>
            <ol className="mt-5 space-y-5 border-l-2 border-border pl-5">
              {timeline.map((stop, i) => (
                <li key={stop.key} className="relative">
                  <span
                    className="absolute -left-[1.6rem] top-1 flex h-3 w-3 items-center justify-center rounded-full border-2 border-primary bg-card"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-xs font-bold text-primary tabular-nums">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {stop.time || `코스 ${i + 1}`}
                    </span>
                    {stop.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-foreground sm:text-base">
                    {stop.place}
                  </p>
                  {stop.description && (
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {stop.description}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>

          {/* 포함 / 불포함 사항 */}
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <h2 className="border-b border-border pb-2.5 text-base font-bold text-foreground">
                포함 사항
              </h2>
              <ul className="mt-3.5 space-y-2 text-sm">
                {tour.included.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <h2 className="border-b border-border pb-2.5 text-base font-bold text-foreground">
                불포함 사항
              </h2>
              <ul className="mt-3.5 space-y-2 text-sm text-muted-foreground">
                {tour.excluded.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <X
                      className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <PdpJaemiroGuide isSocial={tour.is_social} />

          <RefundPolicyCard />

          <TourReviewsSection tourTitle={tour.title} />
        </div>

        {/* 우측 고정 예약 · 정산 티켓 패널 */}
        {bookingOpen && (
          <div
            className="fixed inset-0 z-[60] bg-navy/60 lg:hidden"
            aria-hidden="true"
            onClick={() => setBookingOpen(false)}
          />
        )}
        <aside
          role={bookingOpen ? "dialog" : undefined}
          aria-modal={bookingOpen ? true : undefined}
          aria-label="투어 예약"
          className={`lg:sticky lg:top-26 lg:block lg:h-fit ${
            bookingClosed
              ? ""
              : bookingOpen
                ? "max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-[61] max-lg:max-h-[92dvh] max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:rounded-t-3xl max-lg:bg-card max-lg:duration-300 max-lg:animate-in max-lg:slide-in-from-bottom motion-reduce:animate-none"
                : "max-lg:hidden"
          }`}
        >
          {bookingOpen && (
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card py-2 pr-2 pl-5 lg:hidden">
              <p className="text-lg font-extrabold">예약하기</p>
              <button
                ref={closeBookingRef}
                type="button"
                onClick={() => setBookingOpen(false)}
                aria-label="예약 창 닫기"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full active:bg-secondary"
              >
                <X className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
          )}
          {bookingClosed ? (
            <div className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-lift">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground tabular-nums">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                {formatShortDate(tour.depart_date)} 출발
              </div>
              <p className="text-lg font-bold">
                {finished ? "종료된 투어예요" : "예약이 마감된 투어예요"}
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {finished
                  ? "이 회차는 이미 운행이 완료된 투어입니다."
                  : "출발 전날까지만 예약할 수 있습니다."}
                {otherRounds.length > 0 && " 회차 목록에서 예정된 다른 출발일을 선택해 주세요."}
              </p>
              <Button type="button" size="lg" className="w-full" disabled>
                {finished ? "운행 종료" : "예약 마감"}
              </Button>
              {otherRounds[0] ? (
                <Button asChild variant="outline" size="lg" className="w-full">
                  <Link to="/tours/$tourId" params={{ tourId: otherRounds[0].id }}>
                    다음 회차 보기 ({formatShortDate(otherRounds[0].depart_date)})
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="outline" size="lg" className="w-full">
                  <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }}>
                    다른 투어 보기
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-card lg:overflow-hidden lg:rounded-xl lg:border lg:border-border lg:shadow-lift"
            >
              {/* 티켓 상단 네이비 바 */}
              <div className="flex items-center justify-between gap-2 bg-primary px-5 py-3.5 text-navy-foreground tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatShortDate(tour.depart_date)}{" "}
                  {(boardingPoints ?? [])[0]?.depart_time || tour.meeting_time} 출발
                </span>
                <span className="rounded bg-white/12 px-2 py-0.5 text-[11px] font-semibold">
                  비회원 즉시예약
                </span>
              </div>

              <div className="space-y-4 p-5">
                <div className="flex items-baseline justify-between border-b border-border pb-3.5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    1인 기준 판매가
                  </span>
                  <SpecialPriceLine tour={tour} size="lg" />
                </div>

                {/* 인원 카운터 */}
                <div>
                  <Label>탑승 인원 선택</Label>
                  <div className="mt-1.5 flex items-center justify-between rounded-lg border border-border bg-secondary/50 px-2.5 py-1.5 tabular-nums">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-md"
                      disabled={headcount <= 1}
                      onClick={() => setHeadcount((n) => Math.max(1, n - 1))}
                      aria-label="인원 줄이기"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="text-base font-bold">{headcount}명</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-md"
                      disabled={headcount >= maxSeats}
                      onClick={() => setHeadcount((n) => Math.min(maxSeats, n + 1))}
                      aria-label="인원 늘리기"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <p
                    className={`mt-1.5 text-xs tabular-nums ${
                      almostFull ? "font-semibold text-destructive" : "text-muted-foreground"
                    }`}
                  >
                    현재 잔여 좌석{" "}
                    <span
                      className={
                        veryLowSeats ? "inline-block animate-pulse font-bold" : "font-semibold"
                      }
                    >
                      {tour.remaining_seats}
                    </span>
                    석 예약 가능
                  </p>

                  {childAllowed && (
                    <div className="mt-2.5 rounded-lg border border-border/80 bg-secondary/40 p-3">
                      <div className="flex items-center justify-between tabular-nums">
                        <span className="text-xs font-semibold text-foreground">
                          어린이 인원 포함
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 rounded-md"
                            disabled={children <= 0}
                            onClick={() => setChildren((n) => Math.max(0, n - 1))}
                            aria-label="어린이 줄이기"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-9 text-center text-sm font-bold">{children}명</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 rounded-md"
                            disabled={children >= headcount - 1}
                            onClick={() => setChildren((n) => Math.min(headcount - 1, n + 1))}
                            aria-label="어린이 늘리기"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground tabular-nums">
                        만 12세 이하 어린이 1인 {formatPrice(tour.child_price ?? 0)}. 법규상 개별
                        좌석 배정 및 성인 동반 필수이며 당일 증빙서류를 지참해 주세요.
                      </p>
                    </div>
                  )}
                </div>

                {seatMode && (
                  <div className="border-t border-border pt-4">
                    <div className="flex items-baseline justify-between">
                      <Label>지정 좌석 배정</Label>
                      <span className="text-xs font-semibold text-primary tabular-nums">
                        {seats.length} / {headcount}석 선택
                      </span>
                    </div>
                    <p className="mb-2.5 mt-1 text-xs text-muted-foreground">
                      원하시는 좌석을 인원수만큼 선택해 주세요.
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
                      <p className="mt-2 rounded-md bg-accent px-2.5 py-1.5 text-xs font-semibold text-accent-foreground tabular-nums">
                        선택 좌석: {seatsLabel(seats)}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid gap-3 border-t border-border pt-4">
                  <div>
                    <Label htmlFor="name">예약자 성함</Label>
                    <Input
                      id="name"
                      className="mt-1.5"
                      value={name}
                      maxLength={30}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="홍길동"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">연락처</Label>
                    <Input
                      id="phone"
                      className="mt-1.5 tabular-nums"
                      value={phone}
                      maxLength={20}
                      inputMode="tel"
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="010-1234-5678"
                    />
                  </div>
                </div>

                <div className="space-y-3 rounded-lg border border-border/80 bg-secondary/40 p-3.5">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs font-medium">
                    <input
                      type="checkbox"
                      disabled={!!party}
                      checked={travelerDiffers}
                      onChange={(e) => setTravelerDiffers(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                    />
                    <span>
                      예약자와 실제 탑승 대표자가 다릅니다
                      <span className="mt-0.5 block font-normal text-muted-foreground">
                        탑승 안내 문자를 실제 탑승자에게 발송합니다. (조회·취소는 예약자 번호 기준)
                      </span>
                    </span>
                  </label>

                  {travelerDiffers && (
                    <div className="space-y-2.5 border-t border-border/70 pt-2.5">
                      <div>
                        <Label htmlFor="traveler-name">탑승자 대표 성함 (선택)</Label>
                        <Input
                          id="traveler-name"
                          className="mt-1"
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
                          className="mt-1 tabular-nums"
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
                  <Label htmlFor="boarding">승차 지점 {options.length > 1 && "(선택)"}</Label>
                  <select
                    id="boarding"
                    value={boardingPoint}
                    onChange={(e) => setBoardingPoint(e.target.value)}
                    className={selectClass}
                  >
                    {options.map((point) => (
                      <option key={point} value={point}>
                        {point}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="note">운행 요청사항 (선택)</Label>
                  <Textarea
                    id="note"
                    className="mt-1.5"
                    value={note}
                    maxLength={300}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="일행 동석 요청, 특이사항 등을 입력해 주세요."
                    rows={2}
                  />
                </div>

                <div className="space-y-2.5 rounded-lg border border-border/80 bg-secondary/40 p-3.5">
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {tour.is_social
                      ? SOCIAL_NOTICE
                      : "원활한 탑승 안내 및 운행 관리를 위해 대표 연령대·성별을 선택해 주세요."}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <Label htmlFor="age-group">나이대 (필수)</Label>
                      <select
                        id="age-group"
                        required
                        value={ageGroup}
                        onChange={(e) => setAgeGroup(e.target.value as AgeGroup | "")}
                        className={selectClass}
                      >
                        {AGE_GROUPS.map((item) => (
                          <option
                            key={item.value || "none"}
                            value={item.value}
                            disabled={!item.value}
                          >
                            {item.value ? item.label : "선택"}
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
                        className={selectClass}
                      >
                        {GENDERS.map((item) => (
                          <option
                            key={item.value || "none"}
                            value={item.value}
                            disabled={!item.value}
                          >
                            {item.value ? item.label : "선택"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <BookingConsents
                  termsAgreed={termsAgreed}
                  onTermsChange={setTermsAgreed}
                  privacyAgreed={privacyAgreed}
                  onPrivacyChange={setPrivacyAgreed}
                />

                <div className="border-t border-border pt-3.5">
                  <div className="flex items-start gap-2.5">
                    <Checkbox
                      id="marketing-consent"
                      checked={marketingConsent}
                      onCheckedChange={(checked) => setMarketingConsent(checked === true)}
                      aria-describedby="marketing-consent-notice"
                      className="mt-0.5 shrink-0"
                    />
                    <Label
                      htmlFor="marketing-consent"
                      className="block cursor-pointer text-xs font-medium leading-relaxed"
                    >
                      [선택] 신규 노선 오픈 및 재참여 할인 쿠폰 안내 수신 (문자·알림톡)
                    </Label>
                  </div>
                  <p
                    id="marketing-consent-notice"
                    className="mt-1 pl-6 text-[11px] text-muted-foreground"
                  >
                    미동의 시에도 예약 가능하며 언제든 철회할 수 있습니다.
                  </p>
                </div>

                {/* 정산 영수증 요약 */}
                <div
                  className="rounded-lg border border-border bg-secondary/45 p-3.5 tabular-nums"
                  aria-live="polite"
                >
                  <p className="mb-2 text-xs font-bold tracking-tight text-foreground">
                    예상 결제 명세
                  </p>
                  <ul className="space-y-1 text-xs">
                    {breakdown.lines.map((line) => (
                      <li key={line.label} className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">{line.label}</span>
                        <span
                          className={
                            line.amount < 0
                              ? "font-semibold text-primary"
                              : "font-semibold text-foreground"
                          }
                        >
                          {line.amount < 0
                            ? `-${formatPrice(-line.amount)}`
                            : line.amount > 0 && line.label.includes("좌석")
                              ? `+${formatPrice(line.amount)}`
                              : formatPrice(line.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {seatMode && seats.length < headcount && (
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      좌석 선택 시 우등석 요금 가감이 자동 계산됩니다.
                    </p>
                  )}
                  <div className="mt-2.5 flex items-baseline justify-between border-t border-dashed border-border pt-2.5">
                    <span className="text-xs font-bold text-foreground">총 결제 예정 금액</span>
                    <span className="text-lg font-bold text-primary">
                      {formatPrice(breakdown.total)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    할인 코드는 다음 결제 단계에서 적용됩니다.
                  </p>
                </div>

                <div className="max-lg:sticky max-lg:bottom-0 max-lg:-mx-5 max-lg:border-t max-lg:border-border max-lg:bg-card max-lg:px-5 max-lg:py-3">
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full text-base font-bold max-lg:h-14 max-lg:rounded-2xl max-lg:text-lg"
                    disabled={
                      soldOut ||
                      submitting ||
                      !termsAgreed ||
                      !privacyAgreed ||
                      !ageGroup ||
                      !gender ||
                      (seatMode && seats.length !== headcount)
                    }
                  >
                    {soldOut
                      ? "예약 마감된 노선입니다"
                      : submitting
                        ? "좌석 배정 처리 중..."
                        : "좌석 확보 및 결제 진행"}
                  </Button>
                </div>
                <p className="flex items-center justify-center gap-1 text-center text-[11px] text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  결제 기한까지 좌석을 보관하며, 결제하지 않으면 자동으로 취소됩니다.
                </p>
              </div>
            </form>
          )}
        </aside>
      </div>

      {/* 휴대폰: 화면 아래에 고정된 예약 버튼 */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex items-center gap-4 border-t border-border bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] tabular-nums lg:hidden">
        <div className="shrink-0">
          <p className="text-xl font-extrabold tracking-tight">{formatPrice(tour.price)}</p>
          <p
            className={`text-sm font-bold ${
              bookingClosed
                ? "text-muted-foreground"
                : isConfirmed
                  ? "text-stage-confirmed"
                  : TOUR_STAGE_COLOR[stage].text
            }`}
          >
            {bookingClosed
              ? "예약 마감"
              : isConfirmed
                ? almostFull
                  ? "출발확정 · 마감임박"
                  : "출발확정"
                : seatLabel(tour.remaining_seats, tour.status)}
          </p>
        </div>
        <Button
          ref={openBookingRef}
          type="button"
          disabled={bookingClosed || soldOut}
          onClick={() => setBookingOpen(true)}
          className="h-14 flex-1 rounded-2xl text-lg font-extrabold"
        >
          {bookingClosed || soldOut ? "예약 마감" : "예약하기"}
        </Button>
      </div>
    </div>
  );
}
