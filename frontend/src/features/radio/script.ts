import { labels } from "../../types/feeds.ts";
import { dateLabel } from "../../utils/date.ts";
import type { Dashboard } from "../../hooks/useDashboard";
export function buildScript({
  dayDate,
  c,
  desc,
  wear,
  air,
  brief,
  future,
}: Dashboard) {
  return [
    "Kính chào quý vị. Đây là bản tin Morning Glass ngày " +
      dayDate.toLocaleDateString("vi-VN") +
      ".",
    ...(c
      ? [
          "Thời tiết Hà Nội lúc " +
            c.time.replace("T", " ") +
            ", " +
            c.temperature_2m +
            " độ C. " +
            desc +
            ". " +
            wear,
        ]
      : []),
    ...(air
      ? ["Chỉ số chất lượng không khí của Hà Nội là " + air.us_aqi + "."]
      : []),
    ...brief.flatMap((x) => [
      labels[x.topic] + ", theo " + x.source + ". " + x.title + ".",
      ...(x.summary ? [x.summary] : []),
    ]),
    ...(future[0]
      ? [
          "Sự kiện võ thuật sắp tới. " +
            future[0].title +
            ", ngày " +
            dateLabel(future[0].date),
        ]
      : []),
    "Bản tin đến đây là hết. Kính chúc quý vị một ngày tốt lành.",
  ];
}
