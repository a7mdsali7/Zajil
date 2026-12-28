/// <reference lib="webworker" />
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist, CacheFirst, ExpirationPlugin, NetworkFirst, StaleWhileRevalidate } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ url }) => url.pathname === "/api/snapshot",
      handler: new NetworkFirst({
        cacheName: "zajil-snapshot",
        networkTimeoutSeconds: 3,
      }),
    },
    {
      matcher: ({ url }) => url.pathname.startsWith("/fonts/"),
      handler: new CacheFirst({
        cacheName: "zajil-fonts",
        plugins: [new ExpirationPlugin({ maxEntries: 8, maxAgeSeconds: 31536000 })],
      }),
    },
    {
      matcher: ({ url }) => url.pathname === "/api/history",
      handler: new StaleWhileRevalidate({ cacheName: "zajil-history" }),
    },
    {
      matcher: ({ url }) =>
        url.pathname === "/manifest.webmanifest" ||
        url.pathname.startsWith("/icon-"),
      handler: new StaleWhileRevalidate({ cacheName: "zajil-install-assets" }),
    },
    ...defaultCache,
  ],
});

serwist.addEventListeners();

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) return client.focus();
      }
      return self.clients.openWindow("/");
    }),
  );
});

// Pushes are payload-less. First check for an unseen announcement
// (shown once per device, id kept in Cache); otherwise treat the push
// as a price change: fetch the latest snapshot and compare with the
// previous sell price.
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const annRes = await fetch("/api/announce", { cache: "no-store" });
        if (annRes.ok) {
          const ann = await annRes.json();
          if (ann?.id && ann?.title && ann?.body) {
            const cache = await caches.open("zajil-announce");
            const seen = await cache.match("/announce-seen");
            const seenId = seen ? await seen.text() : null;
            if (seenId !== ann.id) {
              await cache.put("/announce-seen", new Response(ann.id));
              await self.registration.showNotification(ann.title, {
                body: ann.body,
                icon: "/icon-192.svg",
                badge: "/icon-192.svg",
                dir: "rtl",
                lang: "ar",
                tag: "zajil-announce",
              });
              return;
            }
          }
        }
      } catch {}
      try {
        const res = await fetch("/api/snapshot", { cache: "no-store" });
        const data = await res.json();
        const current = data?.current;
        if (!current) return;
        const sell = current.bkUsdSell ?? current.bkUsd;
        const prevSnap = data?.previous;
        const last = prevSnap ? (prevSnap.bkUsdSell ?? prevSnap.bkUsd) : null;
        const fmt = (n: number) =>
          new Intl.NumberFormat("ar-EG-u-nu-arab").format(Math.round(n)).replace(/٬/g, ",");
        if (last == null || sell === last) {
          await self.registration.showNotification("زاجل — أسعار العملات", {
            body: `سعر بيع الدولار ${fmt(sell)} ج.س`,
            icon: "/icon-192.svg",
            badge: "/icon-192.svg",
            dir: "rtl",
            lang: "ar",
            tag: "zajil-price",
          });
          return;
        }
        const diff = sell - last;
        const pct = ((Math.abs(diff) / last) * 100).toFixed(2).replace(/\.?0+$/, "");
        const pctAr = pct.replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]).replace(".", "٫");
        await self.registration.showNotification(
          diff > 0
            ? `🔺 زيادة: الدولار ${fmt(sell)} ج.س`
            : `🔻 نقصان: الدولار ${fmt(sell)} ج.س`,
          {
            body: `سعر البيع ${fmt(sell)} ج.س بدل ${fmt(last)} ج.س · الفرق ${diff > 0 ? "+" : "−"}${fmt(Math.abs(diff))} (${pctAr}٪)`,
            icon: "/icon-192.svg",
            badge: "/icon-192.svg",
            dir: "rtl",
            lang: "ar",
            tag: diff > 0 ? "zajil-price-up" : "zajil-price-down",
          },
        );
      } catch {
        await self.registration.showNotification("زاجل — تحديث الأسعار", {
          body: "اتغيّر سعر الدولار، افتح التطبيق للتفاصيل.",
          icon: "/icon-192.svg",
          dir: "rtl",
          lang: "ar",
          tag: "zajil-price",
        });
      }
    })(),
  );
});
