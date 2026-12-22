import { useState } from "react";
import { push } from "../notification/push";
import type { Settings } from "../../config/settings";
export type SettingsFormProps = {
  cfg: Settings;
  setCfg: (cfg: Settings) => void;
  msg: (s: string) => void;
};
export function useSettingsForm({ cfg, setCfg, msg }: SettingsFormProps) {
  const [draft, edit] = useState(cfg);
  const [saving, pending] = useState(false);
  async function submit() {
    pending(true);
    msg("");
    try {
      if (draft.enabled || cfg.enabled) await push(draft.enabled, draft.alarm);
      setCfg(draft);
      msg("Đã lưu cài đặt trên thiết bị này.");
    } catch (e) {
      msg(String(e));
    } finally {
      pending(false);
    }
  }

  return { draft, edit, saving, submit };
}
