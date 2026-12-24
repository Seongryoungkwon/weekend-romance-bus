/** 투어 테마별 색. 배지, 카테고리, 목록 제목에서 같은 테마는 항상 같은 색으로 보이게 합니다. */
export type ThemeColor = { solid: string; tint: string; dot: string };

const DEFAULT_COLOR: ThemeColor = {
  solid: "bg-primary text-primary-foreground",
  tint: "bg-accent border-primary/20 hover:border-primary/50",
  dot: "bg-primary",
};

const THEME_COLORS: Record<string, ThemeColor> = {
  근교나들이: {
    solid: "bg-theme-outing text-white",
    tint: "bg-[color-mix(in_oklab,var(--theme-outing)_13%,var(--card))] border-theme-outing/25 hover:border-theme-outing/60",
    dot: "bg-theme-outing",
  },
  사진스팟: {
    solid: "bg-theme-photo text-white",
    tint: "bg-[color-mix(in_oklab,var(--theme-photo)_13%,var(--card))] border-theme-photo/25 hover:border-theme-photo/60",
    dot: "bg-theme-photo",
  },
  미식투어: {
    solid: "bg-theme-food text-white",
    tint: "bg-[color-mix(in_oklab,var(--theme-food)_13%,var(--card))] border-theme-food/25 hover:border-theme-food/60",
    dot: "bg-theme-food",
  },
  힐링: {
    solid: "bg-theme-healing text-white",
    tint: "bg-[color-mix(in_oklab,var(--theme-healing)_13%,var(--card))] border-theme-healing/25 hover:border-theme-healing/60",
    dot: "bg-theme-healing",
  },
};

export function themeColor(theme: string): ThemeColor {
  return THEME_COLORS[theme] ?? DEFAULT_COLOR;
}
