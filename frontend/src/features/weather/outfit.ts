import type { Weather } from "../../types/feeds.ts";
export function outfit(w: Weather, home: number) {
  const i = w.hourly.time.findIndex((t) =>
    t.startsWith(w.current.time.slice(0, 13)),
  );
  if (i < 0) return "Dự báo theo giờ chưa sẵn sàng.";
  let end = home - (i % 24);
  if (end < 0) end += 24;
  const temp = Math.min(
    w.current.apparent_temperature,
    ...w.hourly.apparent_temperature.slice(i, i + end + 1),
  );
  const rain = Math.max(
    ...w.hourly.precipitation_probability.slice(i, i + end + 1),
  );
  return (
    (temp < 15
      ? "Áo giữ nhiệt và áo khoác dày."
      : temp < 21
        ? "Áo dài tay và áo khoác nhẹ."
        : temp < 26
          ? "Áo sơ mi hoặc áo thun, quần dài."
          : "Áo mỏng, thoáng và sáng màu.") +
    (rain >= 40 ? " Mang theo áo mưa." : "")
  );
}
