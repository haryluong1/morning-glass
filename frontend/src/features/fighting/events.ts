import type { Bout, EventItem, Feeds, Story } from "../../types/feeds.ts";
import watchFighters from "../../../../shared/watch-fighters.json" with { type: "json" };

export { watchFighters };
export type WatchFighter = (typeof watchFighters)[number];

function nameWords(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function mentionsFighter(text: string, fighter: WatchFighter) {
  const words = ` ${nameWords(text)} `;
  return [fighter.name, ...fighter.aliases].some((name) =>
    words.includes(` ${nameWords(name)} `),
  );
}

export function eventBouts(event: EventItem): Bout[] {
  if (event.bouts?.length) return event.bouts;
  // ESPN includes the headliner in the title when the matchup is published.
  const match = /^UFC[^:]*:\s*(.+?)\s+vs\.?\s+(.+)$/i.exec(event.title);
  return match
    ? [{ left: match[1].trim(), right: match[2].trim(), category: "" }]
    : [];
}

export function fighterBout(bout: Bout, fighter: WatchFighter) {
  return (
    mentionsFighter(bout.left, fighter) || mentionsFighter(bout.right, fighter)
  );
}

export function pickFight(events: EventItem[], followed: WatchFighter[]) {
  const earliest = events[0];
  if (!earliest) return null;

  let firstNamed:
    { event: EventItem; bout?: Bout; fighter?: WatchFighter } | undefined;
  for (const event of events) {
    for (const bout of eventBouts(event)) {
      firstNamed ??= { event, bout };
      const fighter = followed.find((item) => fighterBout(bout, item));
      if (fighter) return { event, bout, fighter };
    }
  }
  return firstNamed ?? { event: earliest };
}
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
