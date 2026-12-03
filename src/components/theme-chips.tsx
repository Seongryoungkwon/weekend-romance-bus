import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

const CHIPS = [
  { theme: "", label: "전체 노선", sub: "모든 주말 일정", image: "/images/hero-bus.jpg" },
  {
    theme: "근교나들이",
    label: "근교나들이",
    sub: "가평 · 양평 · 춘천",
    image: "/images/tour-gapyeong.jpg",
  },
  {
    theme: "사진스팟",
    label: "사진스팟",
    sub: "인생샷 · 전망 명소",
    image: "/images/tour-ganghwa.jpg",
  },
  {
    theme: "미식투어",
    label: "미식투어",
    sub: "제철 별미 · 로컬맛집",
    image: "/images/tour-paju.jpg",
  },
  {
    theme: "힐링",
    label: "힐링 · 산책",
    sub: "숲길 · 호수 · 사찰",
    image: "/images/tour-yangpyeong.jpg",
  },
];

export function ThemeChips({ activeTheme }: { activeTheme?: string }) {
  return (
    <ul className="scrollbar-hide -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
      {CHIPS.map((chip) => {
        const active = (activeTheme ?? undefined) !== undefined && activeTheme === chip.theme;
        return (
          <li key={chip.label} className="w-38 shrink-0 sm:w-auto">
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: chip.theme, price: "all" }}
              className={`group flex items-center gap-2.5 rounded-xl border p-2.5 transition-all ${
                active
                  ? "border-primary bg-accent shadow-2xs"
                  : "border-border bg-card shadow-2xs hover:border-primary/40 hover:bg-secondary/40"
              }`}
            >
              <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-muted">
                <img
                  src={chip.image}
                  alt={`${chip.label} 테마`}
                  width={120}
                  height={120}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-xs font-bold ${
                    active ? "text-primary" : "text-foreground"
                  }`}
                >
                  {chip.label}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                  {chip.sub}
                </span>
              </span>
              <ChevronRight
                className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 lg:block"
                aria-hidden="true"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
