import { initial, type Settings } from "../../config/settings.ts";
import type { Story } from "../../types/feeds";
export function preferences({
  name,
  count,
  topics,
  rate,
  home,
  followed,
  theme,
  snow,
  snowIntensity,
  snowSize,
}: Settings) {
  return {
    name,
    count,
    topics,
    rate,
    home,
    followed,
    theme,
    snow,
    snowIntensity,
    snowSize,
  };
}
export function device({ alarm, enabled, model }: Settings) {
  return { alarm, enabled, model };
}
type Prefs = Partial<ReturnType<typeof preferences>>;
export type Snapshot = {
  revision: number;
  settings: Prefs;
  saved: Story[];
  training: string[];
  favorites: string[];
};
export const empty: Snapshot = {
  revision: 0,
  settings: {},
  saved: [],
  training: [],
  favorites: [],
};
export type Flags = Record<string, boolean>;
export type Edit = {
  settings?: Prefs;
  saved?: Story[];
  removed?: string[];
  training?: Flags;
  favorites?: Flags;
};
export type Operation = Edit & { id: string };
export function diff(before: string[], after: string[]): Flags {
  return Object.fromEntries(
    [...new Set([...before, ...after])]
      .filter((k) => before.includes(k) !== after.includes(k))
      .map((k) => [k, after.includes(k)]),
  );
}
export function changed(cfg: Settings, next: Settings) {
  const before = preferences(cfg);
  return Object.fromEntries(
    Object.entries(preferences(next)).filter(
      ([k, v]) =>
        JSON.stringify(v) !== JSON.stringify(before[k as keyof typeof before]),
    ),
  );
}
function applyFlags(rows: string[], flags?: Flags) {
  if (!flags) return rows;
  const result = new Set(rows);
  for (const [key, active] of Object.entries(flags))
    if (active) result.add(key);
    else result.delete(key);
  return [...result];
}
export function apply(data: Snapshot, op: Edit): Snapshot {
  const added = op.saved ?? [];
  const replaced = new Set([...(op.removed ?? []), ...added.map((s) => s.url)]);
  return {
    ...data,
    settings: { ...data.settings, ...op.settings },
    saved: [...added, ...data.saved.filter((s) => !replaced.has(s.url))],
    training: applyFlags(data.training, op.training),
    favorites: applyFlags(data.favorites, op.favorites),
  };
}
export function settingsFor(data: Snapshot, local: Settings) {
  return { ...initial, ...data.settings, ...device(local) };
}
