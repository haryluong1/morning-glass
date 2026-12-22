import { Bookmark } from "lucide-react";
import { labels, type Story } from "../../types/feeds";
import { dateLabel } from "../../utils/date";
export type Library = {
  saved: Story[];
  save: (rows: Story[]) => void;
  busy: boolean;
};

function savedTitle(title: string) {
  // Saved items can predate server-side RSS decoding. Parse only the entity
  // token, then let React render the result as text.
  let decoder: HTMLTextAreaElement | undefined;
  return title.replace(
    /&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]+);/gi,
    (entity) => {
      decoder ??= document.createElement("textarea");
      decoder.innerHTML = entity;
      return decoder.value;
    },
  );
}

export function StoryList({
  rows,
  library: { saved, save, busy },
  showSaved = false,
}: {
  rows: Story[];
  library: Library;
  showSaved?: boolean;
}) {
  return rows.length ? (
    rows.map((x) => {
      const on = saved.some((y) => y.url === x.url);
      return (
        <article key={x.url}>
          <a href={x.url} target="_blank" rel="noreferrer">
            {x.image ? (
              <img
                className="story-thumb"
                loading="lazy"
                decoding="async"
                width={132}
                height={88}
                alt=""
                src={x.image}
                onError={(e) => (e.currentTarget.hidden = true)}
              />
            ) : null}
            <div>
              <small>
                {labels[x.topic]} · {x.source}{" "}
                {x.date ? " · " + dateLabel(x.date) : ""}
              </small>
              <h3>{showSaved ? savedTitle(x.title) : x.title}</h3>
              {x.summary && <p>{x.summary}</p>}
            </div>
          </a>
          <button
            className="round"
            aria-label={on ? "Bỏ lưu" : "Lưu tin"}
            onClick={() =>
              save(on ? saved.filter((y) => y.url !== x.url) : [x, ...saved])
            }
          >
            <Bookmark size={18} fill={on ? "currentColor" : "none"} />
          </button>
        </article>
      );
    })
  ) : (
    <p>
      {busy
        ? "Đang cập nhật…"
        : showSaved
          ? "Nhấn biểu tượng đánh dấu ở mỗi bài để lưu tại đây."
          : "Chưa có bài phù hợp."}
    </p>
  );
}
