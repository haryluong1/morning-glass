import { StoryList, type Library } from "../features/news/StoryList";
import type { Dashboard } from "../hooks/useDashboard";
import { topics, labels, type Topic } from "../types/feeds";
export function NewsPage({
  all,
  library,
  filter,
  setFilter,
}: {
  all: Dashboard["all"];
  library: Library;
  filter: string;
  setFilter: (s: string) => void;
}) {
  return (
    <section className="glass">
      <div className="chips">
        {["", ...topics].map((t) => (
          <button
            key={t}
            className={filter === t ? "active" : ""}
            onClick={() => setFilter(t)}
          >
            {labels[t as Topic] || "Tất cả"}
          </button>
        ))}
      </div>
      <StoryList
        rows={all.filter((s) => !filter || s.topic === filter).slice(0, 30)}
        library={library}
      />
    </section>
  );
}
