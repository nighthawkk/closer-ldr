self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Closer',
    body: 'Your favorite person sent you something sweet.',
    url: '/',
    tag: 'closer-default',
    forceShow: false,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = {
          title: typeof parsed.title === 'string' && parsed.title ? parsed.title : payload.title,
          body: typeof parsed.body === 'string' && parsed.body ? parsed.body : payload.body,
          url: typeof parsed.url === 'string' && parsed.url.startsWith('/') ? parsed.url : '/',
          tag: typeof parsed.tag === 'string' && parsed.tag ? parsed.tag : payload.tag,
          forceShow: Boolean(parsed.forceShow),
        };
      }
    } catch {
      try {
        const text = event.data.text();
        if (text) payload.body = text;
      } catch {
        // keep defaults
      }
    }
  }

  event.waitUntil(
    (async () => {
      if (!payload.forceShow) {
        const clientList = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        const isAppVisible = clientList.some(
          (client) =>
            client.url.startsWith(self.location.origin) &&
            (client.visibilityState === 'visible' || client.focused)
        );
        if (isAppVisible) {
          return;
        }
      }

      await self.registration.showNotification(payload.title, {
        body: payload.body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: payload.tag,
        renotify: true,
        data: { url: payload.url },
      });
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawUrl = event.notification?.data?.url;
  const targetPath = typeof rawUrl === 'string' && rawUrl.startsWith('/') ? rawUrl : '/';
  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(self.location.origin)) {
            if ('navigate' in client && client.url !== targetUrl) {
              return client.navigate(targetUrl).then((navClient) => {
                if (navClient && 'focus' in navClient) return navClient.focus();
                return client.focus();
              });
            }
            if ('focus' in client) return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
