import { useState, useEffect } from "react";

export function readStored<T>(key: string, defaults: T): T {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      !raw ||
      typeof raw !== "object" ||
      Array.isArray(raw) !== Array.isArray(defaults)
    )
      return defaults;
    if (Array.isArray(raw)) return raw as T;
    // Keep existing preferences when adding new settings.
    return { ...defaults, ...raw };
  } catch {
    return defaults;
  }
}

export function useStored<T>(key: string, defaults: T) {
  const [value, setValue] = useState<T>(() => readStored(key, defaults));
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      console.warn("Không thể lưu dữ liệu trên thiết bị", key);
    }
  }, [key, value]);
  return [value, setValue] as const;
}
