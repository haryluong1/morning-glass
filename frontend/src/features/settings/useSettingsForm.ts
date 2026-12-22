import { useState } from "react";
import { push } from "../notification/push";
import type { Settings } from "../../config/settings";
export type SettingsFormProps = {
  cfg: Settings;
  setCfg: (cfg: Settings) => boolean;
  msg: (s: string) => void;
};
export function useSettingsForm({ cfg, setCfg, msg }: SettingsFormProps) {
  const [changes, setChanges] = useState<Partial<Settings>>({});
  const draft = { ...cfg, ...changes };
  function edit(next: Settings) {
    setChanges(
      Object.fromEntries(
        Object.entries(next).filter(
          ([key, value]) =>
            JSON.stringify(value) !==
            JSON.stringify(cfg[key as keyof Settings]),
        ),
      ),
    );
  }
  const [saving, pending] = useState(false);
  async function submit() {
    pending(true);
    msg("");
    try {
      if (draft.enabled || cfg.enabled) await push(draft.enabled, draft.alarm);
      if (!setCfg(draft))
        throw Error("Chưa lưu được cài đặt trên thiết bị này.");
      setChanges({});
      msg("Đã lưu cài đặt trên thiết bị này.");
    } catch (e) {
      msg(String(e));
    } finally {
      pending(false);
    }
  }

  return { draft, edit, saving, submit };
}
