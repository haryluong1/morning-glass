import {
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  CloudMoon,
  Piano,
  Coffee,
  Trees,
  Music2,
} from "lucide-react";
import { genres, live, localBackground, type Song } from "./useMusic";
import type { Player } from "../radio/useRadio";
function time(n: number) {
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}
function Cover({ song }: { song: Song }) {
  const i = genres.indexOf(song.genre);
  const Icon = [CloudMoon, Piano, Coffee, Trees, Music2][i];
  return (
    <span aria-hidden className={"cover tone" + i}>
      <Icon />
    </span>
  );
}
function Toggle({ p }: { p: Player }) {
  return (
    <button
      className="round primary"
      aria-label={p.music ? "Tạm dừng" : "Phát nhạc"}
      onClick={p.toggleMusic}
    >
      {p.music ? <Pause /> : <Play />}
    </button>
  );
}
export function MiniPlayer({ p, open }: { p: Player; open: () => void }) {
  return (
    <div className="glass mini">
      <button onClick={open}>
        <Cover song={p.song} />
        <span>{p.song.title}</span>
      </button>
      <Toggle p={p} />
      <button className="round" aria-label="Bài tiếp" onClick={() => p.step(1)}>
        <SkipForward size={18} />
      </button>
    </div>
  );
}
export function MusicPage({ p }: { p: Player }) {
  const {
    song,
    genre,
    browse,
    rows,
    playlist,
    prefs,
    set,
    position,
    seek,
    step,
    music,
    like,
    favorites,
  } = p;
  return (
    <div className="studio">
      <section className="glass deck">
        <Cover song={song} />
        <small>{song === live ? "TRỰC TIẾP" : playlist.toUpperCase()}</small>
        <h2>{song.title}</h2>
        <p>{song.artist}</p>
        {song !== live && (
          <div className="row">
            <small>{time(position)}</small>
            <input
              type="range"
              aria-label="Vị trí phát"
              value={position}
              max={song.duration}
              onChange={(e) => seek(+e.target.value)}
            />
            <small>{time(song.duration)}</small>
          </div>
        )}
        <div className="controls">
          <button
            aria-label="Ngẫu nhiên"
            aria-pressed={prefs.shuffle}
            onClick={() => set({ ...prefs, shuffle: !prefs.shuffle })}
          >
            <Shuffle size={18} />
          </button>
          <button aria-label="Bài trước" onClick={() => step(-1)}>
            <SkipBack />
          </button>
          <Toggle p={p} />
          <button aria-label="Bài tiếp" onClick={() => step(1)}>
            <SkipForward />
          </button>
          <button
            disabled={song === live}
            aria-label={prefs.one ? "Lặp một bài" : "Lặp danh sách"}
            aria-pressed={prefs.one}
            onClick={() => set({ ...prefs, one: !prefs.one })}
          >
            {prefs.one ? <Repeat1 size={18} /> : <Repeat size={18} />}
          </button>
        </div>
        <div className="row">
          <button
            aria-label={prefs.muted ? "Bật âm" : "Tắt âm"}
            onClick={() => set({ ...prefs, muted: !prefs.muted })}
          >
            {prefs.muted ? <VolumeX /> : <Volume2 />}
          </button>
          <input
            type="range"
            aria-label="Âm lượng"
            min="0"
            max="1"
            step="0.01"
            value={prefs.muted ? 0 : prefs.volume}
            onChange={(e) =>
              set({ ...prefs, volume: +e.target.value, muted: false })
            }
          />
        </div>
        {song === live ? (
          <small>Nhạc tạo trực tiếp bằng Web Audio</small>
        ) : song === localBackground ? (
          <small>Tệp nhạc trên máy này</small>
        ) : (
          <small>
            <a href={song.source} target="_blank" rel="noreferrer">
              Bản gốc
            </a>{" "}
            ·{" "}
            <a href={song.link} target="_blank" rel="noreferrer">
              {song.license}
            </a>{" "}
            · Chuyển sang MP3
          </small>
        )}
      </section>
      <section className="glass collection">
        <h2>Thư viện nhạc</h2>
        <div className="chips">
          {genres.map((g) => (
            <button
              key={g}
              className={g === genre ? "active" : ""}
              onClick={() => browse(g)}
            >
              {g}
            </button>
          ))}
        </div>
        {!rows.length && (
          <p>Chạm vào trái tim bên cạnh bài hát để thêm vào đây.</p>
        )}
        {rows.map((t) => {
          const liked = favorites.includes(t.id);
          return (
            <div key={t.id} className="track">
              <button
                className={song === t ? "selected" : ""}
                onClick={() =>
                  song === t && playlist === genre
                    ? p.toggleMusic()
                    : p.play(t, genre)
                }
              >
                <Cover song={t} />
                <span>
                  {t.title}
                  <small>{t.artist}</small>
                </span>
                <small>
                  {song === t && music
                    ? "Đang phát"
                    : t === live
                      ? "Live"
                      : time(t.duration)}
                </small>
              </button>
              {t !== localBackground && (
                <button
                  aria-label={
                    (liked ? "Bỏ yêu thích " : "Yêu thích ") + t.title
                  }
                  aria-pressed={liked}
                  onClick={() => like(t.id)}
                >
                  <Heart size={19} fill={liked ? "currentColor" : "none"} />
                </button>
              )}
            </div>
          );
        })}
        <small>
          <a href="/music/CREDITS.md" target="_blank" rel="noreferrer">
            Nguồn và giấy phép các bản thu
          </a>
        </small>
      </section>
    </div>
  );
}
