import {
  House,
  Newspaper,
  Trophy,
  Bookmark,
  Settings2,
  Sunrise,
  Music2,
  Bell,
  CircleUserRound,
  Headphones,
  Dumbbell,
} from "lucide-react";
import type { Player } from "../features/radio/useRadio";
export const navigation = {
  home: { label: "Hôm nay", icon: House },
  news: { label: "Tin tức", icon: Newspaper },
  fighting: { label: "Võ thuật", icon: Trophy },
  training: { label: "Luyện tập", icon: Dumbbell },
  music: { label: "Nhạc", icon: Headphones },
  saved: { label: "Đã lưu", icon: Bookmark },
  settings: { label: "Cài đặt", icon: Settings2 },
};
export type Page = keyof typeof navigation;
export type Navigate = (page: Page, filter?: string) => void;
export function Header({
  page,
  go,
  player: { music, toggleMusic, song },
  enabled,
  christmas,
}: {
  page: Page;
  go: Navigate;
  player: Player;
  enabled: boolean;
  christmas: boolean;
}) {
  return (
    <header>
      <button className="brand" onClick={() => go("home")}>
        {christmas ? (
          <img
            className="brand-sticker"
            src="/christmas-logo.webp"
            width={44}
            height={44}
            alt=""
          />
        ) : (
          <Sunrise size={31} />
        )}
        Morning Glass
      </button>
      <nav>
        {(Object.keys(navigation) as Page[]).map((i) => {
          const { icon: Icon, label: p } = navigation[i];
          return (
            <button
              key={i}
              onClick={() => go(i)}
              className={page === i ? "active" : ""}
              aria-label={p}
              aria-current={page === i ? "page" : undefined}
            >
              <Icon size={17} />
              {i === "training" ? (
                <>
                  <span className="training-nav-full">{p}</span>
                  <span className="training-nav-short" aria-hidden="true">
                    Tập
                  </span>
                </>
              ) : (
                p
              )}
            </button>
          );
        })}
      </nav>
      <div className="tools">
        <button
          className="round"
          aria-label="Tài khoản"
          onClick={() => go("settings")}
        >
          <CircleUserRound size={19} />
        </button>
        <button
          className={"round " + (music ? "on" : "")}
          aria-pressed={!!music}
          aria-label={song.title}
          onClick={toggleMusic}
        >
          <Music2 size={19} />
        </button>
        <button
          className="round"
          aria-label="Thông báo"
          onClick={() => go("settings")}
        >
          <Bell size={19} fill={enabled ? "currentColor" : "none"} />
        </button>
      </div>
    </header>
  );
}
