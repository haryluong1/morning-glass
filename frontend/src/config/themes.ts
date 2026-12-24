export const themeLabels = {
  default: "Mặc định",
  seasonal: "Tự động theo mùa",
  christmas: "Giáng sinh",
} as const;

export type ThemeChoice = keyof typeof themeLabels;
export type Appearance = { theme: ThemeChoice; snow: boolean };

export function resolveTheme(choice: ThemeChoice, localDay: string) {
  const monthDay = localDay.slice(5, 10);
  return choice === "christmas" ||
    (choice === "seasonal" && monthDay >= "12-15" && monthDay <= "12-26")
    ? "christmas"
    : "default";
}
