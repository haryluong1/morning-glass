import { ArrowUpRight } from "lucide-react";
import { dateLabel, localDate } from "../../utils/date";
import type { EventItem } from "../../types/feeds";
export function eventTime(event: EventItem) {
  const day = dateLabel(event.date);
  return event.url.includes("onefc")
    ? day +
        " · " +
        localDate(new Date(event.date * 1000)).slice(11, 16) +
        " giờ Hà Nội"
    : day + " · ngày theo ESPN";
}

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
          <small>{eventTime(x)}</small>
          <h3>{x.title}</h3>
        </div>
        <ArrowUpRight size={17} />
      </a>
    ))
  ) : (
    <p>{busy ? "Đang tải lịch…" : "Chưa có sự kiện từ nguồn."}</p>
  );
}
