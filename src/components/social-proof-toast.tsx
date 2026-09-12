import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  getRecentConfirmedReservations,
  type RecentConfirmedReservation,
} from "@/lib/social-proof.functions";

const STORAGE_KEY = "romance-bus:social-proof:shown";

function elapsedLabel(occurredAt: string) {
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - new Date(occurredAt).getTime()) / 60_000));
  if (elapsedMinutes <= 5) return "방금";
  if (elapsedMinutes < 60) return `${elapsedMinutes}분 전`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours}시간 전`;
  return `${Math.floor(elapsedHours / 24)}일 전`;
}

function readShownTokens() {
  try {
    return new Set<string>(JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]") as string[]);
  } catch {
    return new Set<string>();
  }
}

function rememberShownToken(tokens: Set<string>, token: string) {
  tokens.add(token);
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(tokens)));
}

function nextDelay(index: number) {
  if (index === 0) return 5_000 + Math.floor(Math.random() * 5_001);
  return 15_000 + Math.floor(Math.random() * 25_001);
}

export function SocialProofToast({ tourId }: { tourId: string }) {
  const fetchRecentReservations = useServerFn(getRecentConfirmedReservations);
  const { data = [] } = useQuery({
    queryKey: ["social-proof", tourId],
    queryFn: () => fetchRecentReservations({ data: { tourId } }),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (data.length === 0) return;

    const shownTokens = readShownTokens();
    const pending = data.filter((reservation) => !shownTokens.has(reservation.token));
    if (pending.length === 0) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    let index = 0;

    const showNext = () => {
      if (cancelled || index >= pending.length) return;
      const reservation = pending[index] as RecentConfirmedReservation;
      rememberShownToken(shownTokens, reservation.token);
      toast(`${reservation.maskedName}님이 ${elapsedLabel(reservation.occurredAt)} 예약했어요 🎉`);
      index += 1;
      if (index < pending.length) timer = setTimeout(showNext, nextDelay(index));
    };

    timer = setTimeout(showNext, nextDelay(0));
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [data]);

  return null;
}