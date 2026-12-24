import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { initial, type Settings } from "../../config/settings";
import { readStored } from "../../hooks/useStored";
import type { Story } from "../../types/feeds";
import { activeTrainingDays, type Workout } from "../training/workouts";
import {
  apply,
  changed,
  device,
  diff,
  empty,
  preferences,
  settingsFor,
  type Snapshot,
  type Edit,
  type Operation,
} from "./sync";

type User = { id: string; name: string; email: string };
type Identity = { user: User | null; enabled: boolean };
const guest: Identity = { user: null, enabled: false };
function guestData(): Snapshot {
  return {
    revision: 0,
    settings: preferences(readStored("settings", initial)),
    saved: readStored<Story[]>("saved", []),
    training: readStored<string[]>("training", []),
    workouts: readStored<Workout[]>("workouts", []),
    favorites: readStored<string[]>("favorites", []),
  };
}
function pending(uid: string) {
  const prefix = "mg:pending:" + uid + ":";
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix))
    .sort()
    .map((key) => ({
      key,
      op: JSON.parse(localStorage.getItem(key)!) as Operation,
    }))
    .filter((row) => row.op);
}
async function request(path: string, uid = "", method = "GET", body?: unknown) {
  const response = await fetch("/api/v1/" + path, {
    method,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json", "X-Morning-User": uid },
    body: JSON.stringify(body),
  });
  if (response.status === 401) {
    location.reload();
    throw Error("session");
  }
  if (!response.ok) throw Error(String(response.status));
  return response.json();
}
function useProfile({ user, enabled }: Identity) {
  const uid = user?.id ?? "";
  const [data, setData] = useState(() => (uid ? empty : guestData()));
  const [local, setLocal] = useState(() => readStored("settings", initial));
  const cfg = settingsFor(data, local);
  const [status, show] = useState("");
  const [ready, setReady] = useState(!uid);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const revision = useRef(0);
  const importKey = "mg:import:" + uid;
  const [prompt, ask] = useState(false);
  const [source] = useState(guestData);
  const [importId] = useState(() => (uid ? crypto.randomUUID() : ""));
  async function refresh(importing = false) {
    if (running.current) return;
    if (!uid) {
      try {
        if ((await request("auth/me")).user) location.reload();
      } catch {
        show("Chưa kết nối được máy chủ.");
      }
      return;
    }
    running.current = true;
    setBusy(true);
    try {
      let result: Snapshot;
      if (importing) {
        result = await request("sync/import", uid, "POST", {
          id: importId,
          settings: source.settings,
          saved: source.saved,
          training: diff([], source.training),
          workouts: source.workouts,
          favorites: diff([], source.favorites),
        });
        dismiss();
      } else {
        const batch = pending(uid).slice(0, 50);
        result = batch.length
          ? await request("sync", uid, "PATCH", {
              revision: revision.current,
              operations: batch.map((x) => x.op),
            })
          : await request("sync", uid);
        batch.forEach((x) => localStorage.removeItem(x.key));
      }
      revision.current = result.revision;
      const rest = pending(uid);
      setData(rest.reduce((s, x) => apply(s, x.op), { ...empty, ...result }));
      setReady(true);
      if (!localStorage.getItem(importKey)) {
        if (
          source.saved.length ||
          source.training.length ||
          source.workouts.length ||
          source.favorites.length ||
          Object.keys(changed(initial, { ...initial, ...source.settings }))
            .length
        )
          ask(true);
        else dismiss();
      }
      show("Đã đồng bộ lúc " + new Date().toLocaleTimeString("vi-VN"));
      if (rest.length) queueMicrotask(() => void refresh());
    } catch (e) {
      show(
        String(e).includes("422")
          ? "Có dữ liệu không hợp lệ. Chưa đồng bộ."
          : "Chưa đồng bộ. Kiểm tra kết nối và thử lại.",
      );
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  function dismiss() {
    localStorage.setItem(importKey, "done");
    ask(false);
  }
  useEffect(() => {
    const check = () => {
      if (!document.hidden) void refresh();
    };
    if (uid) void refresh();
    // A cookie can change in another tab while this one is still visible.
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("mg-session")
        : null;
    if (channel) {
      channel.onmessage = async ({ data }) => {
        if (data === uid) return;
        try {
          const current: Identity = await request("auth/me");
          if ((current.user?.id ?? "") !== uid) location.reload();
        } catch {
          show("Chưa xác nhận được phiên đăng nhập.");
        }
      };
      channel.postMessage(uid);
    }
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    window.addEventListener("pageshow", checkBack);
    function checkBack(e: PageTransitionEvent) {
      if (e.persisted) check();
    }
    const timer = setInterval(check, 900000);
    return () => {
      channel?.close();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
      window.removeEventListener("pageshow", checkBack);
    };
  }, [uid]);
  function mutate(op: Edit, next?: Settings) {
    const value = apply(data, op);
    try {
      if (next) {
        const stored = {
          ...readStored("settings", initial),
          ...device(next),
          ...(!uid ? preferences(next) : {}),
        };
        localStorage.setItem("settings", JSON.stringify(stored));
        setLocal(stored);
      }
      if (uid && next && !Object.keys(op.settings ?? {}).length) return true;
      if (uid) {
        const id = crypto.randomUUID();
        localStorage.setItem(
          "mg:pending:" + uid + ":" + Date.now() + ":" + id,
          JSON.stringify({ ...op, id }),
        );
        void refresh();
      } else {
        for (const key of ["saved", "favorites", "training"] as const)
          if (op[key] || (key === "saved" && op.removed))
            localStorage.setItem(key, JSON.stringify(value[key]));
        if (op.workouts || op.removedWorkouts)
          localStorage.setItem("workouts", JSON.stringify(value.workouts));
      }
      setData(value);
      return true;
    } catch {
      show("Bộ nhớ thiết bị không khả dụng. Chưa lưu thay đổi.");
      return false;
    }
  }
  async function logout() {
    try {
      await request("auth/logout", uid, "POST");
      location.reload();
    } catch {
      show("Chưa đăng xuất được. Hãy thử lại.");
    }
  }
  return {
    user,
    enabled,
    ready,
    busy,
    status,
    prompt,
    dismiss,
    source,
    refresh,
    logout,
    cfg,
    setCfg: (next: Settings) => mutate({ settings: changed(cfg, next) }, next),
    saved: data.saved,
    save: (rows: Story[]) =>
      mutate({
        saved: rows.filter((s) => !data.saved.some((x) => x.url === s.url)),
        removed: data.saved
          .filter((s) => !rows.some((x) => x.url === s.url))
          .map((s) => s.url),
      }),
    log: data.training,
    record: (days: string[]) => mutate({ training: diff(data.training, days) }),
    workouts: data.workouts,
    saveWorkout: (workout: Workout) => mutate({ workouts: [workout] }),
    removeWorkout: (id: string) => mutate({ removedWorkouts: [id] }),
    favorites: data.favorites,
    like: (key: string) =>
      mutate({ favorites: { [key]: !data.favorites.includes(key) } }),
  };
}
const Context = createContext<ReturnType<typeof useProfile> | null>(null);
export function useAccount() {
  return useContext(Context)!;
}
function Profile({
  identity,
  children,
}: {
  identity: Identity;
  children: ReactNode;
}) {
  const account = useProfile(identity);
  return (
    <Context.Provider value={account}>
      {account.ready ? (
        children
      ) : (
        <div className="wrap">
          <AccountCard />
        </div>
      )}
      {account.prompt && <ImportDialog />}
    </Context.Provider>
  );
}
export function AccountProvider({ children }: { children: ReactNode }) {
  const [identity, set] = useState<Identity>();
  useEffect(() => {
    request("auth/me")
      .then(set)
      .catch(() => set(guest));
  }, []);
  return identity ? (
    <Profile identity={identity}>{children}</Profile>
  ) : (
    <div className="wrap" role="status">
      Đang mở Morning Glass…
    </div>
  );
}
function counts(saved: Story[], days: Set<string>, songs: string[]) {
  return (
    saved.length +
    " tin đã lưu · " +
    days.size +
    " ngày tập · " +
    songs.length +
    " bài yêu thích"
  );
}
function ImportDialog() {
  const { source, dismiss, refresh, busy, user, status } = useAccount();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      className="glass account"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
    >
      <h2>Nhập dữ liệu trên máy này?</h2>
      <p>
        {counts(
          source.saved,
          activeTrainingDays(source.training, source.workouts),
          source.favorites,
        )}
      </p>
      {source.workouts.length > 0 && (
        <p>{source.workouts.length} buổi tập có chi tiết</p>
      )}
      <p>
        Thêm vào {user?.email}. Chỉ nhập cài đặt cá nhân nếu tài khoản mới. Dữ
        liệu khách vẫn còn trên máy.
      </p>
      <div className="chips">
        <button disabled={busy} onClick={dismiss}>
          Bỏ qua
        </button>
        <button
          disabled={busy}
          className="primary"
          onClick={() => refresh(true)}
        >
          Nhập vào tài khoản
        </button>
      </div>
      <small>{status}</small>
    </dialog>
  );
}
export function AccountCard({ onContinue }: { onContinue?: () => void }) {
  const {
    user,
    enabled,
    refresh,
    status,
    logout,
    busy,
    saved,
    log,
    workouts,
    favorites,
    cfg,
    setCfg,
  } = useAccount();
  return (
    <section className="glass settings account">
      <h2>{user?.name || (user ? "Tài khoản" : "Chế độ khách")}</h2>
      {user ? (
        <>
          <p>{user.email}</p>
          <p>{counts(saved, activeTrainingDays(log, workouts), favorites)}</p>
          <div className="chips">
            <button
              className="primary"
              disabled={busy}
              onClick={() => refresh()}
            >
              Đồng bộ ngay
            </button>
            <button disabled={busy} onClick={logout}>
              Đăng xuất
            </button>
          </div>
        </>
      ) : (
        <>
          <form
            key={cfg.name}
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const nameInput = form.elements.namedItem(
                "displayName",
              ) as HTMLInputElement;
              const name = nameInput.value.trim();
              if (!name) {
                nameInput.setCustomValidity("Hãy nhập tên của bạn.");
                nameInput.reportValidity();
                return;
              }
              if (setCfg({ ...cfg, name })) onContinue?.();
            }}
          >
            <label>
              Tên hiển thị
              <input
                name="displayName"
                autoComplete="nickname"
                placeholder="Tên của bạn"
                maxLength={24}
                defaultValue={cfg.name}
                required
                onInput={(event) => event.currentTarget.setCustomValidity("")}
              />
            </label>
            <div className="chips">
              <button className="primary" type="submit">
                Tiếp tục bằng tên
              </button>
              {cfg.name && (
                <button
                  type="button"
                  onClick={() => setCfg({ ...cfg, name: "" })}
                >
                  Xóa tên
                </button>
              )}
            </div>
          </form>
          <p>Tên và dữ liệu khách được lưu trong trình duyệt này.</p>
          {enabled ? (
            <a className="account-sync" href="/api/v1/auth/google">
              Dùng Google để đồng bộ giữa các thiết bị
            </a>
          ) : null}
        </>
      )}
      <small role="status">{busy ? "Đang đồng bộ…" : status}</small>
    </section>
  );
}
