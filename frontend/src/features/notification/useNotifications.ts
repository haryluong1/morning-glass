import { useEffect, useEffectEvent } from "react";
export function useNotifications(onOpen: () => void, msg: (s: string) => void) {
  const handleOpen = useEffectEvent(onOpen);
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .catch(() => msg("Không thể đăng ký dịch vụ thông báo."));
    const opened = (event: MessageEvent) => {
      if (event.data === "morning") handleOpen();
    };
    navigator.serviceWorker.addEventListener("message", opened);
    return () => navigator.serviceWorker.removeEventListener("message", opened);
  }, [msg]);
}
