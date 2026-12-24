import { CalendarDays, Clock3, Star } from "lucide-react";
import { SolarDate } from "@nghiavuive/lunar_date_vi";
import type { Dashboard } from "../hooks/useDashboard";
export function Greeting({
  name,
  christmas = false,
  data: { dayDate, hour, clock },
}: {
  name: string;
  christmas?: boolean;
  data: Dashboard;
}) {
  const lunar = new SolarDate(dayDate).toLunarDate().get();
  const holiday =
    (
      {
        "1-1": "Tết Dương lịch",
        "30-4": "Ngày Thống nhất",
        "1-5": "Quốc tế Lao động",
        "2-9": "Quốc khánh",
        "22-12": "Ngày thành lập QĐND Việt Nam",
      } as Record<string, string>
    )[dayDate.getDate() + "-" + (dayDate.getMonth() + 1)] ||
    (!lunar.leap_month &&
      (
        {
          "1-1": "Tết Nguyên đán",
          "10-3": "Giỗ Tổ Hùng Vương",
          "15-8": "Tết Trung thu",
        } as Record<string, string>
      )[lunar.day + "-" + lunar.month]);
  return (
    <section className="hero">
      <div className="date">
        <CalendarDays size={17} />
        {dayDate.toLocaleDateString("vi-VN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </div>
      <h1>
        Chào {hour < 12 ? "buổi sáng" : hour < 18 ? "buổi chiều" : "buổi tối"}
        {name ? ", " + name : ""}!
        {christmas && <Star className="christmas-star" aria-hidden="true" />}
      </h1>
      <div className="date">
        <Clock3 size={17} />
        {clock}
        <span>·</span> Âm lịch {lunar.day}/{lunar.month}
        {lunar.leap_month ? " nhuận" : ""} · {lunar.year_name}
        {holiday && " · " + holiday}
      </div>
    </section>
  );
}
