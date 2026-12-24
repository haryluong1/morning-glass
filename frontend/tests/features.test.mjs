import { test } from "node:test";
import assert from "node:assert/strict";
import { collect, selectBrief } from "../src/features/news/brief.ts";
import { topics } from "../src/types/feeds.ts";
import { outfit } from "../src/features/weather/outfit.ts";
import {
  eventBouts,
  matchesFight,
  mentionsFighter,
  pickFight,
  schedule,
  watchFighters,
} from "../src/features/fighting/events.ts";
import { localDate } from "../src/utils/date.ts";
import { buildScript } from "../src/features/radio/script.ts";
import {
  activeTrainingDays,
  parseRoundTime,
  weekDays,
} from "../src/features/training/workouts.ts";
import { resolveTheme } from "../src/config/themes.ts";

test("training goal counts Vietnam calendar days without duplicates", () => {
  const today = localDate(new Date("2026-12-27T17:01:00Z")).slice(0, 10);
  const week = weekDays(today);
  assert.equal(week[0], "2026-12-28");
  assert.equal(week[6], "2027-01-03");
  const days = activeTrainingDays(
    ["2026-12-27", today],
    [{ day: today }, { day: today }, { day: "2026-12-29" }],
    today,
  );
  assert.deepEqual(
    week.filter((day) => days.has(day)),
    [today],
  );
  assert.equal(parseRoundTime("3:30"), 210);
  assert.equal(parseRoundTime("0:00"), null);
  assert.equal(parseRoundTime("1:60"), null);
});

test("seasonal appearance switches on local December dates", () => {
  assert.equal(resolveTheme("seasonal", "2026-12-14"), "default");
  assert.equal(resolveTheme("seasonal", "2026-12-15"), "christmas");
  assert.equal(resolveTheme("seasonal", "2026-12-26"), "christmas");
  assert.equal(resolveTheme("seasonal", "2026-12-27"), "default");
  assert.equal(resolveTheme("default", "2026-12-24"), "default");
  assert.equal(resolveTheme("christmas", "2027-07-01"), "christmas");
});

test("one title per story, Vietnamese prospects first in fight", () => {
  const { all, young } = collect({
    vn: { data: [{ title: "Tin chung" }] },
    world: { data: [{ title: "Tin chung" }] },
    fight: { data: [{ title: "ONE Championship" }] },
    young: {
      data: [
        { title: "Thể thao" },
        { title: "Hồ Tuấn An thi đấu" },
        { title: "Đỗ Việt Anh" },
      ],
    },
  });
  assert.equal(young.length, 2);
  assert.deepEqual(
    all.map((x) => x.title),
    ["Tin chung", "Hồ Tuấn An thi đấu", "ONE Championship", "Đỗ Việt Anh"],
  );
  assert.deepEqual(
    all.filter((x) => matchesFight(x, "Hồ Tuấn An")),
    [all[1]],
  );
});
test("rotation, filtering and radio share the same selection", () => {
  const all = topics.map((topic) => ({ topic, title: topic, source: "Demo" }));
  const cfg = { count: 5, topics };
  const brief = selectBrief(all, cfg, "2026-12-22");
  assert.deepEqual(brief.slice(0, 4), all.slice(0, 4));
  assert.notEqual(brief[4], selectBrief(all, cfg, "2026-12-23")[4]);
  assert.deepEqual(
    selectBrief(all, { count: 3, topics: ["vn"] }, "2026-12-22"),
    [all[0]],
  );
  const script = buildScript({ dayDate: new Date(), brief, future: [] });
  assert.equal(script.filter((line) => line.includes("theo Demo")).length, 5);
});
test("hourly outfit includes next day until arrival and 40% rain threshold", () => {
  const time = Array.from({ length: 48 }, (_, i) =>
    new Date(Date.UTC(2026, 11, 22, i)).toISOString().slice(0, 16),
  );
  const w = {
    current: { time: "2026-12-22T23:15", apparent_temperature: 28 },
    hourly: {
      time,
      apparent_temperature: time.map((_, i) => (i === 25 ? 16 : 28)),
      precipitation_probability: time.map((_, i) => (i === 25 ? 40 : 39)),
    },
  };
  assert.match(outfit(w, 1), /khoác nhẹ.*áo mưa/);
  assert.doesNotMatch(outfit(w, 0), /áo mưa/);
});
test("calendar and upcoming events at Vietnam midnight", () => {
  const now = new Date("2026-12-22T17:00:00Z");
  assert.equal(localDate(now).slice(0, 10), "2026-12-23");
  const ts = now.getTime() / 1000;
  const { past, future } = schedule(
    { one: { data: [{ date: ts + 1 }] }, ufc: { data: [{ date: ts - 1 }] } },
    now,
  );
  assert.equal(past[0].date, ts - 1);
  assert.equal(future[0].date, ts + 1);
});

test("featured fight prefers a followed fighter's published matchup", () => {
  const an = watchFighters.find((fighter) => fighter.id === "ho-tuan-an");
  const event = {
    title: "ONE SAMURAI 7",
    date: 1,
    url: "https://www.onefc.com/events/demo/",
  };
  const ufc = {
    title: "UFC Fight Night: Silva vs. Smith",
    date: 2,
    url: "https://www.espn.com/mma/",
  };
  const one = {
    ...event,
    date: 3,
    bouts: [{ left: "An Tuan Ho", right: "Taiki Naito", category: "MMA" }],
  };
  assert.equal(mentionsFighter("Ho Tuan An thi đấu", an), true);
  assert.equal(mentionsFighter("An Tuan Hung thi đấu", an), false);
  assert.equal(eventBouts(ufc)[0].left, "Silva");
  assert.deepEqual(pickFight([event], []), { event });
  assert.equal(pickFight([event, ufc, one], []).event, ufc);
  assert.equal(pickFight([event, ufc, one], [an]).fighter, an);
});
