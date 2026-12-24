import {
  Shirt,
  Newspaper,
  ChevronRight,
  Trophy,
  Coins,
  ArrowUpRight,
} from "lucide-react";
import type { Dashboard } from "../hooks/useDashboard";
import type { Navigate } from "../components/Header";
import type { Player } from "../features/radio/useRadio";
import { WeatherCard } from "../features/weather/WeatherCard";
import { RadioCard } from "../features/radio/RadioCard";
import { StoryList, type Library } from "../features/news/StoryList";
import { EventList } from "../features/fighting/EventList";
import { TrainingCard } from "../features/training/TrainingCard";
import { WordCard } from "../components/WordCard";
import { dateLabel } from "../utils/date";
export function HomePage({
  data,
  go,
  player,
  library,
}: {
  data: Dashboard;
  go: Navigate;
  player: Player;
  library: Library;
}) {
  const { brief, wear, future, young, day, gold } = data;
  return (
    <>
      <div className="grid">
        <WeatherCard data={data} busy={library.busy} />
        <RadioCard data={data} player={player} />
        <section className="glass outfit">
          <h2>
            <Shirt />
            Hôm nay mặc gì?
          </h2>
          <p>{wear || "Đang chờ dự báo thời tiết."}</p>
        </section>
      </div>
      <div className="columns">
        <section className="glass">
          <div className="row">
            <h2>
              <Newspaper />
              Tin nổi bật
            </h2>
            <button onClick={() => go("news")}>
              Tất cả <ChevronRight size={17} />
            </button>
          </div>
          <StoryList rows={brief} library={library} />
        </section>
        <aside>
          <section className="glass">
            <div className="row">
              <h2>
                <Trophy />
                Sàn đấu
              </h2>
              <button onClick={() => go("fighting")}>
                Lịch đấu <ChevronRight size={16} />
              </button>
            </div>
            <EventList rows={future.slice(0, 1)} busy={library.busy} />
            {young[0] && (
              <a
                className="event"
                href={young[0].url}
                target="_blank"
                rel="noreferrer"
              >
                <div>
                  <small>Tài năng Việt · {dateLabel(young[0].date)}</small>
                  <h3>{young[0].title}</h3>
                </div>
              </a>
            )}
          </section>
          <section className="glass">
            <div className="row">
              <h2>
                <Coins />
                Giá vàng
              </h2>
              <button onClick={() => go("news", "gold")}>
                Xem tin <ChevronRight size={16} />
              </button>
            </div>
            {gold?.slice(0, 1).map((x) => (
              <a
                className="event"
                href={x.url}
                target="_blank"
                rel="noreferrer"
                key={x.url}
              >
                <div>
                  <small>
                    {dateLabel(x.date)} · {x.source}
                  </small>
                  <h3>{x.title}</h3>
                </div>
              </a>
            ))}
            <a
              className="line"
              href="https://www.pnj.com.vn/blog/gia-vang/"
              target="_blank"
              rel="noreferrer"
            >
              Bảng giá PNJ <ArrowUpRight size={16} />
            </a>
          </section>

          <WordCard day={day} speak={player.speak} />
          <TrainingCard day={day} onOpen={() => go("training")} />
        </aside>
      </div>
    </>
  );
}
