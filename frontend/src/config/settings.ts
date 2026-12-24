import { topics } from "../types/feeds.ts";
import { defaultAppearance } from "./themes.ts";
export const initial = {
  model: "",
  name: "",
  count: 5,
  alarm: "06:00",
  home: 19,
  topics,
  followed: [] as string[],
  trainingGoalDays: 3,
  ...defaultAppearance,
  enabled: false,
  rate: 1,
};
export type Settings = typeof initial;
