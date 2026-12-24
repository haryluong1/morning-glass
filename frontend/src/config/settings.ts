import { topics } from "../types/feeds.ts";
import type { ThemeChoice } from "./themes.ts";
export const initial = {
  model: "",
  name: "",
  count: 5,
  alarm: "06:00",
  home: 19,
  topics,
  followed: [] as string[],
  theme: "default" as ThemeChoice,
  snow: false,
  enabled: false,
  rate: 1,
};
export type Settings = typeof initial;
