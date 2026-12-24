import { useLayoutEffect, useState } from "react";
import { Square, RefreshCw } from "lucide-react";
import { Header, navigation, type Page } from "./components/Header";
import { Greeting } from "./components/Greeting";
import { useRadio } from "./features/radio/useRadio";
import { useNotifications } from "./features/notification/useNotifications";
import { useFeeds } from "./hooks/useFeeds";
import { useClock } from "./hooks/useClock";
import { useDashboard } from "./hooks/useDashboard";
import { HomePage } from "./pages/HomePage";
import { NewsPage } from "./pages/NewsPage";
import { FightingPage } from "./pages/FightingPage";
import { TrainingPage } from "./pages/TrainingPage";
import { SavedPage } from "./pages/SavedPage";
import { SettingsPage } from "./pages/SettingsPage";
import { AppearanceSettings } from "./features/settings/AppearanceSettings";
import { Snowfall } from "./features/settings/Snowfall";
import { resolveTheme, type Appearance } from "./config/themes";
import { AccountCard, useAccount } from "./features/account/Account";
import { MusicPage, MiniPlayer } from "./features/music/MusicPage";

export function App() {
  const [page, setPage] = useState<Page>("home");
  const [filter, setFilter] = useState("");
  const [preview, setPreview] = useState<Appearance | null>(null);
  const [message, msg] = useState(
    location.search.includes("login=error")
      ? "Đăng nhập Google chưa thành công. Vui lòng thử lại."
      : "",
  );
  const { user, cfg, setCfg, saved, save, refresh: sync } = useAccount();
  const { feeds, busy, staleNames, refresh } = useFeeds();
  const now = useClock();
  const data = useDashboard(feeds, cfg, now);
  const appearance = preview ?? cfg;
  const theme = resolveTheme(appearance.theme, data.day);
  const snow = theme === "christmas" && appearance.snow;
  const player = useRadio(cfg, msg);
  const library = { saved, save, busy };
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    return () => {
      delete root.dataset.theme;
    };
  }, [theme]);

  function go(next: Page, topic = "") {
    msg("");
    setPreview(null);
    setFilter(topic);
    setPage(next);
    window.scrollTo(0, 0);
  }
  useNotifications(() => {
    go("home");
    void refresh();
  }, msg);
  return (
    <div className="wrap">
      {snow && !preview && (
        <Snowfall
          intensity={appearance.snowIntensity}
          size={appearance.snowSize}
        />
      )}
      <Header
        page={page}
        go={go}
        enabled={cfg.enabled}
        player={player}
        christmas={theme === "christmas"}
      />
      {player.started && page !== "music" && (
        <MiniPlayer p={player} open={() => go("music")} />
      )}
      {message && (
        <div className="notice" role="status">
          {message}
          <button onClick={() => msg("")}>Đóng</button>
        </div>
      )}
      {player.reading && page !== "home" && (
        <button className="primary" onClick={player.stop}>
          <Square size={16} />
          Dừng đọc
        </button>
      )}
      {page === "home" ? (
        <Greeting
          data={data}
          name={cfg.name}
          christmas={theme === "christmas"}
        />
      ) : (
        <h1 className="heading">{navigation[page].label}</h1>
      )}
      {staleNames.length > 0 && (
        <div className="notice">
          <span>Chưa cập nhật được các mục {staleNames.join(", ")}.</span>
          <button
            disabled={busy}
            onClick={() => {
              void refresh();
              void sync();
            }}
          >
            Thử lại
          </button>
        </div>
      )}
      {page === "home" && (
        <HomePage data={data} library={library} player={player} go={go} />
      )}
      {page === "news" && (
        <NewsPage
          all={data.all}
          filter={filter}
          setFilter={setFilter}
          library={library}
        />
      )}
      {page === "fighting" && (
        <FightingPage
          data={data}
          filter={filter}
          setFilter={setFilter}
          library={library}
        />
      )}
      {page === "music" && <MusicPage p={player} />}
      {page === "training" && <TrainingPage today={data.day} />}
      {page === "saved" && <SavedPage library={library} />}
      {page === "settings" && (
        <>
          <AccountCard onContinue={() => go("home")} />
          <AppearanceSettings
            appearance={{
              theme: cfg.theme,
              snow: cfg.snow,
              snowIntensity: cfg.snowIntensity,
              snowSize: cfg.snowSize,
            }}
            previewing={preview !== null}
            previewSnow={snow}
            onPreview={setPreview}
            onSave={(choice) => setCfg({ ...cfg, ...choice })}
          />
          <SettingsPage cfg={cfg} setCfg={setCfg} msg={msg} showName={!!user} />
        </>
      )}
      <footer>
        <button
          onClick={() => {
            void refresh();
            void sync();
          }}
          disabled={busy}
        >
          <RefreshCw size={15} />
          {busy ? "Đang cập nhật" : "Làm mới"}
        </button>{" "}
        Open-Meteo · CAMS · VnExpress · Thanh Niên · Google News · ONE · ESPN
      </footer>
    </div>
  );
}
