/** 투어 테마별 색. 배지, 카테고리, 목록 제목에서 같은 테마는 항상 같은 색으로 보이게 합니다. */
export type ThemeColor = { solid: string; dot: string };

const DEFAULT_COLOR: ThemeColor = {
  solid: "bg-primary text-primary-foreground",
  dot: "bg-primary",
};

const THEME_COLORS: Record<string, ThemeColor> = {
  근교나들이: {
    solid: "bg-theme-outing text-white",
    dot: "bg-theme-outing",
  },
  사진스팟: {
    solid: "bg-theme-photo text-white",
    dot: "bg-theme-photo",
  },
  미식투어: {
    solid: "bg-theme-food text-white",
    dot: "bg-theme-food",
  },
  힐링: {
    solid: "bg-theme-healing text-white",
    dot: "bg-theme-healing",
  },
};

export function themeColor(theme: string): ThemeColor {
  return THEME_COLORS[theme] ?? DEFAULT_COLOR;
}
