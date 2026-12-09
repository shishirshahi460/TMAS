// Minimal service worker so the app can be installed.
// It deliberately does not cache anything: attendance data must always be fresh.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});