/* Administrative push only. Never caches authenticated HTML or order data. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

async function firstDelivery(id) {
  const database = await new Promise((resolve, reject) => {
    const open = indexedDB.open("ka-admin-push", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("seen");
    open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = database.transaction("seen", "readwrite"), store = tx.objectStore("seen");
      const get = store.get(id); let fresh = false;
      get.onsuccess = () => { if (!get.result) { fresh = true; store.put(Date.now(), id); } };
      const all = store.openCursor();
      all.onsuccess = () => { const cursor = all.result; if (cursor) { if (cursor.value < Date.now() - 7 * 86400000) cursor.delete(); cursor.continue(); } };
      tx.oncomplete = () => resolve(fresh); tx.onerror = () => reject(tx.error);
    });
  } finally { database.close(); }
}
self.addEventListener("push", event => {
  event.waitUntil((async () => {
    try {
      const payload = event.data?.json();
      if (!payload || typeof payload.id !== "string" || payload.id.length > 100) return;
      const response = await fetch(`/api/admin/notifications?id=${encodeURIComponent(payload.id)}`, { credentials: "include", cache: "no-store" });
      if (!response.ok) return;
      const body = await response.json(), notification = body.data?.items?.find(item => item.id === payload.id);
      if (!notification || notification.readAt || !(await firstDelivery(payload.id))) return;
      await self.registration.showNotification("KA Bijoux — Nova atualização", {
        body: notification.type === "PAYMENT_CONFIRMED" ? "Pagamento confirmado. Abra o painel para consultar o pedido." : notification.type === "ORDER_CREATED" ? "Novo pedido recebido. O pagamento ainda precisa ser confirmado." : "Há uma nova notificação administrativa.",
        tag: `ka-admin-${payload.id}`, renotify: false,
        data: { url: notification.orderId ? `/admin/pedidos/${encodeURIComponent(notification.orderId)}` : "/admin/dashboard" },
      });
    } catch { /* No fallback containing stale data from a former account. */ }
  })());
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const path = event.notification.data?.url;
  const target = typeof path === "string" && path.startsWith("/admin/") && !path.includes("\\") ? path : "/admin/dashboard";
  event.waitUntil(self.clients.openWindow(new URL(target, self.location.origin).href));
});
