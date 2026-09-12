import { Link } from "@tanstack/react-router";

/** 원형 사진 썸네일 + 라벨 형태의 테마 칩. 맨 앞에 "전체" 칩이 붙습니다. */
const CHIPS = [
  { theme: "", label: "전체", image: "/images/hero-bus.jpg" },
  { theme: "근교나들이", label: "근교나들이", image: "/images/tour-gapyeong.jpg" },
  { theme: "사진스팟", label: "사진스팟", image: "/images/tour-ganghwa.jpg" },
  { theme: "미식투어", label: "미식투어", image: "/images/tour-paju.jpg" },
  { theme: "힐링", label: "힐링", image: "/images/tour-yangpyeong.jpg" },
];

export function ThemeChips({ activeTheme }: { activeTheme?: string }) {
  return (
    <ul className="scrollbar-hide -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:justify-start sm:px-0">
      {CHIPS.map((chip) => {
        const active = (activeTheme ?? undefined) !== undefined && activeTheme === chip.theme;
        return (
          <li key={chip.label} className="shrink-0">
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: chip.theme, price: "all" }}
              className="flex w-20 flex-col items-center gap-2"
            >
              <span
                className={
                  active
                    ? "block h-20 w-20 overflow-hidden rounded-full ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "block h-20 w-20 overflow-hidden rounded-full shadow-soft transition-transform hover:-translate-y-0.5"
                }
              >
                <img
                  src={chip.image}
                  alt={`${chip.label} 테마`}
                  width={160}
                  height={160}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </span>
              <span
                className={
                  active
                    ? "text-center text-xs font-semibold text-primary"
                    : "text-center text-xs font-medium text-foreground"
                }
              >
                {chip.label}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
