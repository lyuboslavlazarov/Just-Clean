// Just Clean: известия за годишния план
self.addEventListener('push', (event) => {
  let d = { title: 'Just Clean', body: 'Време е за почистване', url: '/plan' };
  try { d = { ...d, ...event.data.json() }; } catch { /* празно съобщение */ }
  event.waitUntil(self.registration.showNotification(d.title, { body: d.body, data: { url: d.url }, lang: 'bg', tag: 'jc-today' }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/plan', self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.startsWith(self.location.origin)) { c.navigate(url); return c.focus(); }
    return clients.openWindow(url);
  }));
});
