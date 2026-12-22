import { useEffect, useRef, useState } from "react";
import { useStored } from "../../hooks/useStored";
import { jazz } from "../radio/jazz";
import catalog from "./catalog.json";
import { useAccount } from "../account/Account";

export const live = {
  id: "coffee-jazz",
  title: "Coffee Jazz",
  artist: "Morning Glass",
  genre: "Jazz",
  duration: 0,
  url: "",
  source: "",
  license: "",
  link: "",
};
export type Song = typeof live;
export const backgroundTrack: Song = {
  id: "yeu-lai-tu-dau",
  title: "Yêu Lại Từ Đầu",
  artist: "Khắc Việt",
  genre: "Nhạc nền",
  duration: 228,
  url: "/music/yeu-lai-tu-dau.mp3",
  source: "https://www.youtube.com/watch?v=42Uvxt7i5dw",
  license: "",
  link: "",
};
const songs = [...catalog, live, backgroundTrack];
export const genres = [
  "Lofi",
  "Piano",
  "Jazz",
  "Thiên nhiên",
  backgroundTrack.genre,
  "Yêu thích",
];
export function useMusic(reading: boolean, msg: (s: string) => void) {
  const { favorites, like } = useAccount();
  const [prefs, set] = useStored("music", {
    id: backgroundTrack.id,
    position: 0,
    volume: 0.65,
    muted: false,
    shuffle: false,
    one: false,
    playlist: backgroundTrack.genre,
    hasPlayed: false,
  });
  const savedId =
    prefs.id === "yeu-lai-tu-dau-local" ? backgroundTrack.id : prefs.id;
  const savedSong = songs.find((track) => track.id === savedId);
  const song =
    savedSong === live && !prefs.hasPlayed
      ? backgroundTrack
      : (savedSong ?? backgroundTrack);
  const playlist = song.id === savedId ? prefs.playlist : song.genre;
  const [genre, browse] = useState(
    song === live || song === backgroundTrack ? "Lofi" : playlist,
  );
  const list = (g: string) =>
    songs.filter((t) =>
      g === "Yêu thích" ? favorites.includes(t.id) : t.genre === g,
    );
  const [music, playing] = useState(false);
  const [started, start] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const gain = useRef<GainNode | null>(null);
  const stream = useRef<ReturnType<typeof jazz> | null>(null);
  const [position, move] = useState(song.id === savedId ? prefs.position : 0);
  const level = prefs.muted ? 0 : prefs.volume;
  function volume() {
    stream.current?.duck(reading, level);
    if (gain.current) gain.current.gain.value = level * (reading ? 0.22 : 1);
  }
  useEffect(volume, [level, reading]);
  function pause() {
    stream.current?.stop();
    stream.current = null;
    audio.current?.pause();
    playing(false);
  }
  function play(t: Song, playlist = t.genre, at = 0) {
    pause();
    start(true);
    move(at);
    set((prev) => ({
      ...prev,
      id: t.id,
      playlist,
      position: at,
      hasPlayed: true,
    }));
    function failed() {
      playing(false);
      msg("Không phát được bài này. Thử lại hoặc chọn bài khác.");
    }
    try {
      if (t === live) {
        stream.current = jazz();
        volume();
        playing(true);
        return;
      }
      if (!audio.current) {
        const a = new Audio();
        const ctx = new AudioContext();
        const node = ctx.createGain();
        ctx.createMediaElementSource(a).connect(node).connect(ctx.destination);
        gain.current = node;
        audio.current = a;
        a.ontimeupdate = () => {
          if (stream.current) return;
          const time = Math.floor(a.currentTime);
          move(time);
          set((prev) =>
            prev.position === time ? prev : { ...prev, position: time },
          );
        };
        a.onpause = () => {
          if (!stream.current && a.paused) playing(false);
        };
        a.onplaying = () => {
          if (!a.paused) playing(true);
        };
        a.onerror = failed;
      }
      const a = audio.current;
      void (gain.current!.context as AudioContext).resume();
      volume();
      if (a.getAttribute("src") !== t.url) a.src = t.url;
      a.loop = t === backgroundTrack && playlist === backgroundTrack.genre;
      a.currentTime = at;
      void a.play().catch((e) => {
        if (e.name !== "AbortError") failed();
      });
    } catch {
      failed();
    }
  }
  function seek(time: number) {
    if (audio.current) audio.current.currentTime = time;
    move(time);
    set((p) => ({ ...p, position: time }));
  }
  function step(dir: number, ended = false) {
    if (ended && prefs.one) return play(song, playlist);
    const queue = list(playlist).filter((t) => t !== live);
    if (!queue.length) {
      pause();
      return;
    }
    const i = queue.indexOf(song);
    const offset =
      prefs.shuffle && queue.length > 1
        ? 1 + Math.floor(Math.random() * (queue.length - 1))
        : dir;
    play(
      queue[i < 0 ? 0 : (i + offset + queue.length) % queue.length],
      playlist,
    );
  }
  useEffect(() => {
    if (audio.current)
      audio.current.onended = () => {
        if (!stream.current) step(1, true);
      };
  });
  useEffect(
    () => () => {
      stream.current?.stop();
      audio.current?.pause();
      void (gain.current?.context as AudioContext | undefined)?.close();
    },
    [],
  );
  return {
    song,
    genre,
    browse,
    rows: list(genre),
    playlist,
    prefs,
    set,
    position,
    seek,
    play,
    step,
    music,
    started,
    like,
    favorites,
    toggleMusic: () => (music ? pause() : play(song, playlist, position)),
  };
}
