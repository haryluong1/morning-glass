import { ArrowUpRight } from "lucide-react";
import { dateLabel, localDate } from "../../utils/date";
import type { EventItem } from "../../types/feeds";
export function EventList({
  rows,
  busy,
}: {
  rows: EventItem[];
  busy: boolean;
}) {
  return rows.length ? (
    rows.map((x) => (
      <a
        key={x.url}
        className="event"
        target="_blank"
        rel="noreferrer"
        href={x.url}
      >
        <div>
          <small>
            {dateLabel(x.date)}{" "}
            {x.url.includes("onefc")
              ? " · " +
                localDate(new Date(x.date * 1000)).slice(11, 16) +
                " giờ Hà Nội"
              : " · ngày theo ESPN"}
          </small>
          <h3>{x.title}</h3>
        </div>
        <ArrowUpRight size={17} />
      </a>
    ))
  ) : (
    <p>{busy ? "Đang tải lịch…" : "Chưa có sự kiện từ nguồn."}</p>
  );
}
