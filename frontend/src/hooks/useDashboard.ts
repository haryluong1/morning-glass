import { useMemo } from "react";
import { localDate } from "../utils/date";
import { schedule } from "../features/fighting/events";
import { collect, selectBrief } from "../features/news/brief";
import { sky } from "../features/weather/sky";
import { outfit } from "../features/weather/outfit";
import type { Feeds } from "../types/feeds";
import type { Settings } from "../config/settings";

export function useDashboard(feeds: Feeds, cfg: Settings, now: Date) {
  const iso = localDate(now),
    day = iso.slice(0, 10),
    clock = iso.slice(11, 16),
    hour = +clock.slice(0, 2);
  const dayDate = new Date(day + "T12:00:00");
  const w = feeds.weather?.data,
    c = w?.current,
    air = feeds.air?.data?.current;
  const [Sky, desc] = sky(c?.weather_code ?? 0);
  const wear = w ? outfit(w, cfg.home) : "";

  const { young, all } = useMemo(() => collect(feeds), [feeds]);
  const brief = useMemo(() => selectBrief(all, cfg, day), [all, cfg, day]);
  const { future, past } = schedule(feeds, now);
  return {
    iso,
    day,
    dayDate,
    hour,
    clock,
    w,
    c,
    air,
    Sky,
    desc,
    wear,
    young,
    all,
    brief,
    future,
    past,
    gold: feeds.gold?.data,
  };
}
export type Dashboard = ReturnType<typeof useDashboard>;
