import { MapPin, Wind } from "lucide-react";
import { sky } from "./sky";
import type { Dashboard } from "../../hooks/useDashboard";
export function WeatherCard({
  data: { c, w, air, iso, Sky, desc },
  busy,
}: {
  data: Dashboard;
  busy: boolean;
}) {
  return (
    <section className="glass weather">
      <div className="row">
        <h2>
          <MapPin />
          Hà Nội
        </h2>
        <small>{c?.time.replace("T", " · ")}</small>
      </div>
      {c && w ? (
        <>
          <div className="temp">
            <Sky size={58} strokeWidth={1.5} />
            <strong>{Math.round(c.temperature_2m)}°</strong>
            <div>
              {desc}
              <p>
                Cảm giác {Math.round(c.apparent_temperature)}° · Ẩm{" "}
                {c.relative_humidity_2m}%
              </p>
            </div>
          </div>
          <div className="hours">
            {w.hourly.time
              .map((t, i) => {
                const [Icon] = sky(w.hourly.weather_code[i]);
                return t >= iso.slice(0, 13) && i % 3 === 0 ? (
                  <div key={i}>
                    <small>{t.slice(11, 13)}h</small>
                    <Icon size={20} />
                    {Math.round(w.hourly.temperature_2m[i])}°
                  </div>
                ) : null;
              })
              .filter(Boolean)
              .slice(0, 5)}
          </div>
        </>
      ) : (
        <p>{busy ? "Đang tải thời tiết…" : "Chưa có dự báo."}</p>
      )}
      <div className="line">
        <Wind size={18} />
        {air
          ? "US AQI " +
            air.us_aqi +
            " · PM2.5 " +
            air.pm2_5 +
            " µg/m³ · " +
            air.time.replace("T", " ")
          : "Đợi dữ liệu không khí"}
      </div>
    </section>
  );
}
