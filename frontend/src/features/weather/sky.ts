import { Sun, CloudSun, Cloud, CloudRain } from "lucide-react";
export function sky(n: number) {
  return n === 0
    ? ([Sun, "Trời quang"] as const)
    : n <= 2
      ? ([CloudSun, "Ít mây"] as const)
      : n < 50
        ? ([Cloud, "Nhiều mây hoặc sương"] as const)
        : ([CloudRain, n >= 95 ? "Mưa giông" : "Có mưa"] as const);
}
