// Minimal service worker so browsers offer "Install app".
// It caches nothing: every request goes to the network, so updates are instant.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(
    fetch(e.request).catch(
      () =>
        new Response(
          '<!doctype html><meta name="viewport" content="width=device-width"><body style="background:#0a100d;color:#d6d5c9;font-family:sans-serif;display:grid;place-items:center;height:100vh;margin:0"><p>You\'re offline. Reconnect to keep listening.</p>',
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        ),
    ),
  );
});
