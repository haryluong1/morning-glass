import { topics, type Feeds, type Story } from "../../types/feeds.ts";
import type { Settings } from "../../config/settings.ts";
import fighters from "../../../../shared/fighters.json" with { type: "json" };
export { fighters };
export function collect(feeds: Feeds) {
  const unique = new Set<string>();
  const young = (feeds.young?.data || []).filter((s) =>
    fighters.some((name) => s.title.toLowerCase().includes(name.toLowerCase())),
  );
  const groups = topics.map((topic) => {
    let rows = feeds[topic]?.data || [];
    if (topic === "fight")
      rows = [...young.slice(0, 1), ...rows, ...young.slice(1)];
    return rows
      .map((s) => ({ ...s, topic }))
      .filter((s) => {
        if (unique.has(s.title)) return false;
        unique.add(s.title);
        return true;
      });
  });
  return {
    young,
    all: Array.from(
      { length: Math.max(...groups.map((g) => g.length)) },
      (_, i) => groups.flatMap((g) => (g[i] ? [g[i]] : [])),
    ).flat(),
  };
}

export function selectBrief(
  all: Story[],
  cfg: Pick<Settings, "topics" | "count">,
  day: string,
) {
  const eligible = all.filter((x) => cfg.topics.includes(x.topic));
  // Reserve four core subjects, then rotate the remaining subjects each day.
  const extras = eligible.slice(4, 7);
  if (extras.length > 1 && cfg.topics.length === topics.length) {
    const offset = Math.floor(Date.parse(day) / 86400000) % extras.length;
    eligible.splice(
      4,
      extras.length,
      ...extras.slice(offset),
      ...extras.slice(0, offset),
    );
  }
  return eligible.slice(0, cfg.count);
}
