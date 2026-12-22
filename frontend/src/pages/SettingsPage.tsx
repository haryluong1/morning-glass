import { Bell, Settings2, Radio } from "lucide-react";
import { topics, labels } from "../types/feeds";
import {
  useSettingsForm,
  type SettingsFormProps,
} from "../features/settings/useSettingsForm";
export function SettingsPage(props: SettingsFormProps & { showName: boolean }) {
  const { draft, edit, saving, submit } = useSettingsForm(props);
  return (
    <form
      className="glass settings"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h2>
        <Bell />
        Thông báo buổi sáng
      </h2>
      <label>
        Nhận thông báo đẩy
        <input
          type="checkbox"
          checked={draft.enabled}
          onChange={(e) => edit({ ...draft, enabled: e.target.checked })}
        />
      </label>
      <label>
        Giờ nhận mỗi ngày (Hà Nội)
        <input
          required
          type="time"
          value={draft.alarm}
          onChange={(e) => edit({ ...draft, alarm: e.target.value })}
        />
      </label>
      <p>
        Trên iPhone, thêm vào Màn hình chính, mở ứng dụng từ đó và cho phép
        thông báo. Máy chủ cần hoạt động vào giờ đã đặt.
      </p>
      <h2>
        <Settings2 />
        Cá nhân hóa
      </h2>
      {props.showName && (
        <label>
          Tên hiển thị
          <input
            maxLength={24}
            value={draft.name}
            placeholder="Tên của bạn"
            onChange={(e) => edit({ ...draft, name: e.target.value })}
          />
        </label>
      )}
      <label>
        Giờ về nhà
        <select
          value={draft.home}
          onChange={(e) => edit({ ...draft, home: +e.target.value })}
        >
          {Array.from({ length: 24 }, (_, i) => (
            <option key={i} value={i}>
              {i}h
            </option>
          ))}
        </select>
      </label>
      <label>
        Số tin mỗi sáng
        <input
          required
          type="number"
          min={1}
          max={20}
          value={draft.count || ""}
          onChange={(e) => edit({ ...draft, count: +e.target.value })}
        />
      </label>
      <label>
        Tốc độ đọc
        <select
          value={draft.rate}
          onChange={(e) => edit({ ...draft, rate: +e.target.value })}
        >
          {[0.8, 1, 1.25, 1.5].map((x) => (
            <option key={x} value={x}>
              {x}×
            </option>
          ))}
        </select>
      </label>
      {["localhost", "127.0.0.1"].includes(location.hostname) && (
        <>
          <label>
            Mô hình Ollama
            <input
              placeholder="Tùy chọn"
              value={draft.model}
              onChange={(e) => edit({ ...draft, model: e.target.value })}
            />
          </label>
          <p>
            Nhập tên mô hình đã cài trên máy để AI biên tập lời đọc. Nội dung do
            AI tạo có thể sai. Để trống để đọc trực tiếp bản tin.
          </p>
        </>
      )}
      <h2>
        <Radio />
        Chuyên mục bản tin
      </h2>
      <div className="chips">
        {topics.map((t) => (
          <button
            key={t}
            type="button"
            className={draft.topics.includes(t) ? "active" : ""}
            onClick={() =>
              edit({
                ...draft,
                topics: draft.topics.includes(t)
                  ? draft.topics.filter((x) => x !== t)
                  : [...draft.topics, t],
              })
            }
          >
            {labels[t]}
          </button>
        ))}
      </div>
      <button className="primary" disabled={saving || !draft.topics.length}>
        {saving ? "Đang lưu…" : "Lưu cài đặt"}
      </button>
    </form>
  );
}
