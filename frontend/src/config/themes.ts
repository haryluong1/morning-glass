export const themeLabels = {
  default: "Mặc định",
  seasonal: "Tự động theo mùa",
  christmas: "Giáng sinh",
} as const;

export type ThemeChoice = keyof typeof themeLabels;
export const snowIntensityLabels = {
  light: "Nhẹ",
  medium: "Vừa",
  heavy: "Mạnh",
} as const;
export const snowSizeLabels = {
  small: "Nhỏ",
  medium: "Vừa",
  large: "Lớn",
} as const;

export type SnowIntensity = keyof typeof snowIntensityLabels;
export type SnowSize = keyof typeof snowSizeLabels;
export type Appearance = {
  theme: ThemeChoice;
  snow: boolean;
  snowIntensity: SnowIntensity;
  snowSize: SnowSize;
};

export const defaultAppearance: Appearance = {
  theme: "default",
  snow: false,
  snowIntensity: "light",
  snowSize: "small",
};

export function resolveTheme(choice: ThemeChoice, localDay: string) {
  const monthDay = localDay.slice(5, 10);
  return choice === "christmas" ||
    (choice === "seasonal" && monthDay >= "12-15" && monthDay <= "12-26")
    ? "christmas"
    : "default";
}
