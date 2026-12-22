export const labels = {
  vn: "Trong nước",
  world: "Quốc tế",
  tech: "Công nghệ",
  fight: "Võ thuật",
  sport: "Thể thao",
  fun: "Giải trí",
  gold: "Giá vàng",
};
export type Topic = keyof typeof labels;
export const topics = Object.keys(labels) as Topic[];
export type Article = {
  title: string;
  url: string;
  date: number;
  image: string;
  source: string;
  summary: string;
};
export type Story = Article & { topic: Topic };
export type Bout = { left: string; right: string; category: string };
export type EventItem = Pick<Story, "title" | "url" | "date"> & { bouts?: Bout[] };
export type Weather = {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    precipitation_probability: number[];
    apparent_temperature: number[];
  };
};
export type Feeds = {
  [K in Topic | "young" | "air" | "weather" | "one" | "ufc"]?: {
    updated?: number;
    stale?: boolean;
    data?: K extends "weather"
      ? Weather
      : K extends "air"
        ? { current: { us_aqi: number; pm2_5: number; time: string } }
        : K extends "one" | "ufc"
          ? EventItem[]
          : Article[];
  };
};
