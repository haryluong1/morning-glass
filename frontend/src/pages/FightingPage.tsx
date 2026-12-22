import { StoryList, type Library } from "../features/news/StoryList";
import type { Dashboard } from "../hooks/useDashboard";
import { ArrowUpRight } from "lucide-react";
import { fighters } from "../features/news/brief";
import { matchesFight } from "../features/fighting/events";
import { EventList } from "../features/fighting/EventList";
import { FightHighlights } from "../features/fighting/FightHighlights";
export function FightingPage({
  data: { all, future, past },
  filter,
  setFilter,
  library,
}: {
  data: Dashboard;
  library: Library;
  filter: string;
  setFilter: (s: string) => void;
}) {
  const fightStories = all.filter((story) => story.topic === "fight");
  return (
    <>
      <FightHighlights
        future={future}
        stories={fightStories}
        busy={library.busy}
      />
      <div className="columns">
        <section className="glass">
          <h2>Tin võ thuật</h2>
          <div className="chips">
            {["", ...fighters, "UFC", "ONE", "Muay", "LION"].map((n) => (
              <button
                key={n}
                className={filter === n ? "active" : ""}
                onClick={() => setFilter(n)}
              >
                {n || "Tất cả"}
              </button>
            ))}
          </div>

          <StoryList
            rows={fightStories.filter((x) => matchesFight(x, filter))}
            library={library}
          />
        </section>
        <aside>
          <section className="glass">
            <h2>Lịch thi đấu</h2>
            <EventList rows={future.slice(0, 6)} busy={library.busy} />
            <a
              className="line"
              target="_blank"
              rel="noreferrer"
              href="https://www.espn.com/mma/schedule"
            >
              Lịch UFC trên ESPN <ArrowUpRight size={16} />
            </a>
          </section>
          <section className="glass">
            <h2>Kết quả thi đấu</h2>
            <p>Mở sự kiện để xem kết quả tại nguồn.</p>
            <EventList rows={past.slice(0, 8)} busy={library.busy} />
          </section>
        </aside>
      </div>
    </>
  );
}
