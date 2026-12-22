import { Headphones, Play, Square, Music2, Sunrise } from "lucide-react";
import type { Player } from "./useRadio";
import { buildScript } from "./script";
import type { Dashboard } from "../../hooks/useDashboard";
export function RadioCard({
  data,
  player,
}: {
  data: Dashboard;
  player: Player;
}) {
  const { music, toggleMusic, reading, preparing, listen } = player;
  const { brief, c } = data;
  return (
    <section className="glass radio">
      <h2>
        <Headphones />
        Morning Radio
      </h2>
      <div className="player">
        <div className={"disc " + (reading ? "spin" : "")}>
          <Sunrise size={24} />
        </div>
        <div>
          <small>{reading ? "ĐANG PHÁT" : "BẢN TIN CÁ NHÂN"}</small>
          <h3>{brief.length} tin nổi bật</h3>
          <p>Giọng đọc thời sự</p>
        </div>
      </div>
      <div className="row">
        <button
          className="primary"
          disabled={preparing || (!brief.length && !c && !reading)}
          onClick={() => listen(buildScript(data))}
        >
          {reading ? (
            <Square size={15} />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
          {preparing ? "Đang biên tập…" : reading ? "Dừng đọc" : "Nghe bản tin"}
        </button>
        <button onClick={toggleMusic} className={music ? "on" : ""}>
          <Music2 size={16} />
          {music ? "Tạm dừng nhạc" : player.song.title}
        </button>
      </div>
    </section>
  );
}
