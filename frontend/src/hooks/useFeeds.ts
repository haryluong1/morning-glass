import { useCallback, useEffect, useRef, useState } from "react";
import { labels, type Feeds } from "../types/feeds";
import { api } from "../services/api";

const feedNames: Record<keyof Feeds, string> = {
  ...labels,
  young: "Tài năng Việt",
  weather: "Thời tiết",
  air: "Chất lượng không khí",
  one: "ONE",
  ufc: "UFC",
};
const keys = Object.keys(feedNames) as (keyof Feeds)[];
export function useFeeds() {
  const [feeds, setFeeds] = useState<Feeds>({});
  const [busy, setBusy] = useState(true);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    await Promise.all(
      keys.map(async (key) => {
        try {
          const data = await api<Feeds[typeof key]>("/feed/" + key, {
            signal: controller.signal,
          });
          setFeeds((previous) => ({ ...previous, [key]: data }));
        } catch {
          if (!controller.signal.aborted)
            setFeeds((previous) => ({
              ...previous,
              [key]: { ...previous[key], stale: true },
            }));
        }
      }),
    );
    if (!controller.signal.aborted) {
      request.current = null;
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, 900000);
    const resume = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
      request.current?.abort();
      request.current = null;
    };
  }, [refresh]);
  return {
    feeds,
    busy,
    refresh,
    staleNames: keys
      .filter((key) => feeds[key]?.stale)
      .map((key) => feedNames[key]),
  };
}
