import type { CSSProperties } from "react";

const flakes = Array.from({ length: 32 }, (_, index) => {
  const duration = 8_000 + ((index * 1_493) % 8_000);
  return {
    "--flake-x": ((index * 37) % 100) + "%",
    "--flake-size": 2 + ((index * 7) % 4) + "px",
    "--flake-alpha": 0.35 + ((index * 13) % 45) / 100,
    "--flake-drift": ((index * 19) % 67) - 32 + "px",
    "--flake-duration": duration + "ms",
    "--flake-delay": -((index * 1_873) % duration) + "ms",
  } as CSSProperties;
});

export function Snowfall({ preview = false }: { preview?: boolean }) {
  return (
    <div
      className={"snowfall " + (preview ? "snowfall-preview" : "snowfall-page")}
      aria-hidden="true"
    >
      {(preview ? flakes.slice(0, 18) : flakes).map((style, index) => (
        <span key={index} style={style} />
      ))}
    </div>
  );
}
