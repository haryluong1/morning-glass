import { useState, useEffect, useRef } from "react";
import { useMusic } from "../music/useMusic";
import { announce } from "./announce";
import type { Settings } from "../../config/settings";
export function useRadio(cfg: Settings, msg: (s: string) => void) {
  const [reading, read] = useState(false);
  const generation = useRef(0);
  const [preparing, prepare] = useState(false);
  async function listen(script: string[]) {
    if (reading) {
      stop();
      return;
    }
    prepare(true);
    try {
      const lines = await announce(script, cfg.model);
      speak(lines);
    } catch {
      msg("Chưa kết nối được Ollama. Đang dùng bản tin gốc.");
      speak([...script]);
    } finally {
      prepare(false);
    }
  }
  const player = useMusic(reading, msg);
  function stop() {
    generation.current++;
    window.speechSynthesis?.cancel();
    read(false);
  }
  function speak(lines: string[], lang = "vi-VN") {
    if (!window.speechSynthesis) {
      msg("Trình duyệt chưa hỗ trợ đọc văn bản.");
      return;
    }
    stop();
    const current = generation.current;
    read(true);
    function next() {
      if (current !== generation.current) return;
      if (!lines.length) {
        read(false);
        return;
      }
      const u = new SpeechSynthesisUtterance(lines.shift()!);
      u.lang = lang;
      u.rate = cfg.rate;
      const voice = speechSynthesis
        .getVoices()
        .find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
      if (voice) u.voice = voice;
      u.onend = next;
      u.onerror = () => {
        if (current === generation.current) {
          read(false);
          msg(
            "Không đọc được. Hãy kiểm tra giọng nói " +
              lang +
              " trên thiết bị.",
          );
        }
      };
      speechSynthesis.speak(u);
    }
    next();
  }
  useEffect(
    () => () => {
      generation.current++;
      window.speechSynthesis?.cancel();
    },
    [],
  );
  return {
    reading,
    preparing,
    listen,
    speak,
    stop,
    ...player,
  };
}
export type Player = ReturnType<typeof useRadio>;
