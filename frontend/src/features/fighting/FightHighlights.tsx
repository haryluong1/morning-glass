import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Plus,
  Star,
  Trophy,
} from "lucide-react";
import { useAccount } from "../account/Account";
import { api } from "../../services/api";
import type { Article, EventItem, Story } from "../../types/feeds";
import { dateLabel } from "../../utils/date";
import { eventTime } from "./EventList";
import {
  eventBouts,
  fighterBout,
  mentionsFighter,
  pickFight,
  watchFighters,
  type WatchFighter,
} from "./events";
import "./fight-highlights.css";

function FeaturedFight({
  future,
  followed,
  busy,
}: {
  future: EventItem[];
  followed: WatchFighter[];
  busy: boolean;
}) {
  const pick = pickFight(future, followed);

  return (
    <section className="glass featured-fight">
      <h2>
        <Trophy /> Một trận đáng xem
      </h2>
      {pick ? (
        <>
          <div className="featured-fight-meta">
            <small>{pick.event.title}</small>
            <small>
              <CalendarDays size={14} /> {eventTime(pick.event)}
            </small>
          </div>
          {pick.bout ? (
            <>
              <h3 className="featured-matchup">
                <span>{pick.bout.left}</span>
                <span className="matchup-versus">vs</span>
                <span>{pick.bout.right}</span>
              </h3>
              {pick.bout.category && <p>{pick.bout.category}</p>}
              {pick.fighter && (
                <p className="featured-followed">
                  <Star size={14} /> Bạn theo dõi {pick.fighter.name}
                </p>
              )}
            </>
          ) : (
            <p>Chưa có cặp đấu trong lịch. Xem cập nhật tại trang sự kiện.</p>
          )}
          <a
            className="fight-event-link"
            href={pick.event.url}
            target="_blank"
            rel="noreferrer"
          >
            Xem lịch sự kiện <ArrowUpRight size={16} />
          </a>
        </>
      ) : (
        <p>
          {busy ? "Đang tải lịch đấu…" : "Chưa có lịch trận sắp tới từ nguồn."}
        </p>
      )}
    </section>
  );
}

function FollowedFighter({
  fighter,
  future,
  stories,
}: {
  fighter: WatchFighter;
  future: EventItem[];
  stories: Story[];
}) {
  const [feed, setFeed] = useState<{ data?: Article[]; stale?: boolean }>();

  useEffect(() => {
    const controller = new AbortController();
    api<{ data?: Article[]; stale?: boolean }>("/feed/fighter-" + fighter.id, {
      signal: controller.signal,
    })
      .then(setFeed)
      .catch(() => {
        if (!controller.signal.aborted) setFeed({ stale: true });
      });
    return () => controller.abort();
  }, [fighter.id]);

  const latest = [...(feed?.data ?? []), ...stories]
    .filter((story) => mentionsFighter(story.title, fighter))
    .sort((left, right) => right.date - left.date)[0];
  const nextMatch = future.find((event) =>
    eventBouts(event).some((bout) => fighterBout(bout, fighter)),
  );

  return (
    <li>
      <strong>{fighter.name}</strong>
      {nextMatch && (
        <a
          className="followed-next"
          href={nextMatch.url}
          target="_blank"
          rel="noreferrer"
        >
          <CalendarDays size={14} /> {nextMatch.title} · {eventTime(nextMatch)}
        </a>
      )}
      {latest ? (
        <a
          className="followed-headline"
          href={latest.url}
          target="_blank"
          rel="noreferrer"
        >
          {latest.title} <ArrowUpRight size={14} />
          <small>
            {latest.source}
            {latest.date > 0 && " · " + dateLabel(latest.date)}
          </small>
        </a>
      ) : (
        <small role="status">
          {feed?.stale
            ? "Chưa cập nhật được tin từ nguồn."
            : feed
              ? "Chưa có bài phù hợp từ nguồn."
              : "Đang tải tin…"}
        </small>
      )}
    </li>
  );
}

export function FightHighlights({
  future,
  stories,
  busy,
}: {
  future: EventItem[];
  stories: Story[];
  busy: boolean;
}) {
  const { cfg, setCfg } = useAccount();
  const [saveError, setSaveError] = useState(false);
  const followed = watchFighters.filter((fighter) =>
    cfg.followed.includes(fighter.id),
  );

  function toggle(fighter: WatchFighter) {
    const next = cfg.followed.includes(fighter.id)
      ? cfg.followed.filter((id) => id !== fighter.id)
      : [...cfg.followed, fighter.id];
    setSaveError(!setCfg({ ...cfg, followed: next }));
  }

  return (
    <div className="fight-highlights">
      <FeaturedFight future={future} followed={followed} busy={busy} />
      <section className="glass fighter-watchlist">
        <h2>
          <Star /> Võ sĩ mình theo dõi
        </h2>
        <div
          className="chips fighter-choices"
          role="group"
          aria-label="Chọn võ sĩ"
        >
          {watchFighters.map((fighter) => {
            const selected = cfg.followed.includes(fighter.id);
            return (
              <button
                key={fighter.id}
                aria-label={"Theo dõi " + fighter.name}
                aria-pressed={selected}
                className={selected ? "active" : ""}
                onClick={() => toggle(fighter)}
              >
                {selected ? <Check size={14} /> : <Plus size={14} />}
                {fighter.name}
              </button>
            );
          })}
        </div>
        {saveError && (
          <small role="status">Chưa lưu được danh sách theo dõi.</small>
        )}
        {followed.length ? (
          <ul className="followed-fighters">
            {followed.map((fighter) => (
              <FollowedFighter
                key={fighter.id}
                fighter={fighter}
                future={future}
                stories={stories}
              />
            ))}
          </ul>
        ) : (
          <p>Chọn võ sĩ để xem tin gần nhất và lịch đấu của họ.</p>
        )}
      </section>
    </div>
  );
}
