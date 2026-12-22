import type { Feeds, Story } from "../../types/feeds.ts";
export function schedule(feeds: Feeds, now: Date) {
  const events = [...(feeds.one?.data || []), ...(feeds.ufc?.data || [])].sort(
    (a, b) => a.date - b.date,
  );
  const future = events.filter((e) => e.date > now.getTime() / 1000);
  const past = events.filter((e) => e.date <= now.getTime() / 1000).reverse();

  return { future, past };
}
export function matchesFight(x: Story, filter: string) {
  return (
    x.topic === "fight" &&
    (filter === "ONE"
      ? /\bONE\b/.test(x.title)
      : x.title.toLowerCase().includes(filter.toLowerCase()))
  );
}
