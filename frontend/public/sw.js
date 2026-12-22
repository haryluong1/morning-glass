self.addEventListener("push", (e) => {
  const data = e.data.json();
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icon192.png",
      tag: "morning",
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        const app = list.find((c) => new URL(c.url).pathname === "/");
        if (!app) return clients.openWindow("/");
        app.postMessage("morning");
        return app.focus();
      }),
  );
});
