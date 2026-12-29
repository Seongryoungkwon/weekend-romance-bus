import { Link } from "@tanstack/react-router";
import { themeColor } from "@/lib/theme-color";

const CHIPS = [
  {
    theme: "",
    label: "전체 노선",
    shortLabel: "전체",
    sub: "모든 주말 일정",
    image: "/images/hero-bus.jpg",
  },
  {
    theme: "근교나들이",
    label: "근교나들이",
    shortLabel: "근교나들이",
    sub: "가평 · 양평 · 춘천",
    image: "/images/tour-gapyeong.jpg",
  },
  {
    theme: "사진스팟",
    label: "사진스팟",
    shortLabel: "사진스팟",
    sub: "인생샷 · 전망 명소",
    image: "/images/tour-ganghwa.jpg",
  },
  {
    theme: "미식투어",
    label: "미식투어",
    shortLabel: "미식투어",
    sub: "제철 별미 · 로컬맛집",
    image: "/images/tour-paju.jpg",
  },
  {
    theme: "힐링",
    label: "힐링 · 산책",
    shortLabel: "힐링·산책",
    sub: "숲길 · 호수 · 사찰",
    image: "/images/tour-yangpyeong.jpg",
  },
];

export function ThemeChips({ activeTheme }: { activeTheme?: string }) {
  return (
    <ul className="grid grid-cols-5 gap-2 sm:gap-3">
      {CHIPS.map((chip) => {
        const active = (activeTheme ?? undefined) !== undefined && activeTheme === chip.theme;
        return (
          <li key={chip.label} className="min-w-0">
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: chip.theme, price: "all" }}
              className="group block py-1"
            >
              <span
                className={`mx-auto block aspect-square w-14 overflow-hidden rounded-full bg-muted sm:w-16 md:w-full md:rounded-2xl ${
                  active ? "ring-3 ring-primary ring-offset-2" : ""
                }`}
              >
                <img
                  src={chip.image}
                  alt={`${chip.label} 테마`}
                  width={240}
                  height={240}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </span>
              <span className="mt-2 flex items-center justify-center gap-1.5 text-xs font-bold tracking-tight text-foreground sm:text-sm md:mt-2.5 md:justify-start md:text-base">
                <span
                  className={`hidden h-2.5 w-2.5 shrink-0 rounded-full md:block ${themeColor(chip.theme).dot}`}
                  aria-hidden="true"
                />
                <span className="truncate md:hidden">{chip.shortLabel}</span>
                <span className="hidden truncate md:inline">{chip.label}</span>
              </span>
              <span className="mt-0.5 hidden truncate text-sm text-muted-foreground md:block">
                {chip.sub}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
