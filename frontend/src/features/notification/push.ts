import { api } from "../../services/api";
export async function push(enable: boolean, alarm: string) {
  if (
    !window.isSecureContext ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  )
    throw Error(
      "Cần HTTPS hoặc localhost. Trên iPhone, hãy thêm app vào Màn hình chính và mở từ đó.",
    );
  if (enable && (await Notification.requestPermission()) !== "granted")
    throw Error("Hãy cấp quyền thông báo trong cài đặt trình duyệt.");
  const worker = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(Error("Dịch vụ thông báo chưa sẵn sàng.")), 8000),
    ),
  ]);
  let sub = await worker.pushManager.getSubscription();
  if (enable && !sub) {
    const key = await api<string>("/key");
    sub = await worker.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: key,
    });
  }
  if (!sub) return;
  await api<boolean>("/device", {
    method: enable ? "POST" : "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...sub.toJSON(), alarm }),
  });

  if (!enable) await sub.unsubscribe();
}
