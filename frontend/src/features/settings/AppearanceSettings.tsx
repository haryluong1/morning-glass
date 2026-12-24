import { useState } from "react";
import { Eye, EyeOff, Palette } from "lucide-react";
import {
  snowIntensityLabels,
  snowSizeLabels,
  themeLabels,
  type Appearance,
  type SnowIntensity,
  type SnowSize,
  type ThemeChoice,
} from "../../config/themes";
import { Snowfall } from "./Snowfall";

export function AppearanceSettings({
  appearance,
  previewing,
  previewSnow,
  onPreview,
  onSave,
}: {
  appearance: Appearance;
  previewing: boolean;
  previewSnow: boolean;
  onPreview: (appearance: Appearance | null) => void;
  onSave: (appearance: Appearance) => boolean;
}) {
  const [edited, edit] = useState<Partial<Appearance>>({});
  const [status, show] = useState("");
  const choice = { ...appearance, ...edited };

  function update(changes: Partial<Appearance>) {
    edit({ ...edited, ...changes });
    show("");
    if (previewing) onPreview({ ...choice, ...changes });
  }

  return (
    <form
      className="glass settings appearance-settings"
      onSubmit={(event) => {
        event.preventDefault();
        if (onSave(choice)) {
          edit({});
          onPreview(null);
          show("Đã lưu giao diện.");
        } else {
          show("Chưa lưu được giao diện.");
        }
      }}
    >
      <h2>
        <Palette /> Giao diện
      </h2>
      <label>
        Chế độ giao diện
        <select
          value={choice.theme}
          onChange={(event) =>
            update({ theme: event.target.value as ThemeChoice })
          }
        >
          {Object.entries(themeLabels).map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {choice.theme === "seasonal" && (
        <p>Theme Giáng sinh tự bật từ 15 đến 26 tháng 12 theo giờ Việt Nam.</p>
      )}
      {choice.theme !== "default" && (
        <label>
          Tuyết rơi
          <input
            type="checkbox"
            checked={choice.snow}
            onChange={(event) => update({ snow: event.target.checked })}
          />
        </label>
      )}
      {choice.theme !== "default" && choice.snow && (
        <>
          <label>
            Cường độ tuyết
            <select
              value={choice.snowIntensity}
              onChange={(event) =>
                update({ snowIntensity: event.target.value as SnowIntensity })
              }
            >
              {Object.entries(snowIntensityLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Kích thước hạt tuyết
            <select
              value={choice.snowSize}
              onChange={(event) =>
                update({ snowSize: event.target.value as SnowSize })
              }
            >
              {Object.entries(snowSizeLabels).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      {previewing && (
        <div className="appearance-preview" aria-hidden="true">
          {previewSnow && (
            <Snowfall
              preview
              intensity={choice.snowIntensity}
              size={choice.snowSize}
            />
          )}
        </div>
      )}
      <div className="chips appearance-actions">
        <button
          type="button"
          onClick={() => onPreview(previewing ? null : choice)}
          aria-pressed={previewing}
        >
          {previewing ? <EyeOff size={16} /> : <Eye size={16} />}
          {previewing ? "Dừng xem trước" : "Xem trước"}
        </button>
        <button type="submit" className="primary">
          Lưu giao diện
        </button>
      </div>
      <p role="status">{status}</p>
    </form>
  );
}
