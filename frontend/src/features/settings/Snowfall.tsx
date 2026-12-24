import type { CSSProperties } from "react";
import type { SnowIntensity, SnowSize } from "../../config/themes";

const intensityPresets = {
  light: { count: 32, previewCount: 18, speed: 1 },
  medium: { count: 48, previewCount: 27, speed: 1.25 },
  heavy: { count: 72, previewCount: 40, speed: 1.58 },
};
const sizeScale = { small: 1, medium: 1.55, large: 2.2 };

function flakeStyle(index: number, speed: number, scale: number) {
  const duration = (8_000 + ((index * 1_493) % 8_000)) / speed;
  return {
    "--flake-x": ((index * 37) % 100) + "%",
    "--flake-size": (2 + ((index * 7) % 4)) * scale + "px",
    "--flake-alpha": 0.35 + ((index * 13) % 45) / 100,
    "--flake-drift": ((index * 19) % 67) - 32 + "px",
    "--flake-duration": duration + "ms",
    "--flake-delay": -((index * 1_873) % duration) + "ms",
  } as CSSProperties;
}

export function Snowfall({
  preview = false,
  intensity,
  size,
}: {
  preview?: boolean;
  intensity: SnowIntensity;
  size: SnowSize;
}) {
  const preset = intensityPresets[intensity] ?? intensityPresets.light;
  const scale = sizeScale[size] ?? sizeScale.small;
  return (
    <div
      className={"snowfall " + (preview ? "snowfall-preview" : "snowfall-page")}
      data-intensity={intensity}
      aria-hidden="true"
    >
      {Array.from(
        { length: preview ? preset.previewCount : preset.count },
        (_, index) => (
          <span key={index} style={flakeStyle(index, preset.speed, scale)} />
        ),
      )}
    </div>
  );
}
