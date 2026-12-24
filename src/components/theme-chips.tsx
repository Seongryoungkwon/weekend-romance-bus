import { Link } from "@tanstack/react-router";
import { themeColor } from "@/lib/theme-color";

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
    <ul className="scrollbar-hide -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
      {CHIPS.map((chip) => {
        const active = (activeTheme ?? undefined) !== undefined && activeTheme === chip.theme;
        return (
          <li key={chip.label} className="w-19 shrink-0 md:w-auto">
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: chip.theme, price: "all" }}
              className="group block"
            >
              <span
                className={`block aspect-square overflow-hidden rounded-full bg-muted md:rounded-2xl ${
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
              <span className="mt-2 flex items-center justify-center gap-1.5 text-sm font-bold md:mt-2.5 md:justify-start md:text-base text-foreground">
                <span
                  className={`hidden h-2.5 w-2.5 shrink-0 md:block rounded-full ${themeColor(chip.theme).dot}`}
                  aria-hidden="true"
                />
                <span className="truncate">{chip.label}</span>
              </span>
              <span className="mt-0.5 hidden truncate text-sm md:block text-muted-foreground">
                {chip.sub}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
