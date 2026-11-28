/* ==========================================================================
   SayatX push worker  (file name must stay: firebase-messaging-sw.js, in the same folder as index.html)

   What it does: when the store server sends a message through Firebase Cloud Messaging (FCM), this little program wakes up
   - even when the website is closed - shows it as a normal phone / computer notification, and opens the right page
   when the notification is tapped.

   It needs NO keys or settings. Everything it shows arrives inside the message itself.
   ========================================================================== */
"use strict";

const ICON = "/icon-192.png";
const BADGE = "/badge-96.png";
const IS_APPLE = /iPhone|iPad|iPod|Macintosh/i.test((self.navigator && self.navigator.userAgent) || "");

self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (event) => { event.waitUntil(self.clients.claim()); });

// FCM wraps what the server sent: { data: {...} } (or { notification: {...} } for a test sent from the Firebase console).
function readMessage(event) {
  let raw = {};
  try { raw = event.data ? event.data.json() : {}; }
  catch (e) { try { raw = { data: { body: event.data.text() } }; } catch (e2) { raw = {}; } }
  if (!raw || typeof raw !== "object") raw = {};
  const data = raw.data && typeof raw.data === "object" ? raw.data : {};
  const note = raw.notification && typeof raw.notification === "object" ? raw.notification : {};
  const pick = (key) => {
    const v = data[key] != null ? data[key] : note[key] != null ? note[key] : typeof raw[key] === "string" ? raw[key] : "";
    return String(v == null ? "" : v);
  };
  return { title: pick("title"), body: pick("body"), link: pick("link"), tag: pick("tag"), nid: pick("nid"), icon: pick("icon") };
}

// Only ever open a page of this same website.
function targetOf(link) {
  try {
    const raw = String(link || "");
    const url = new URL(raw.startsWith("#") ? "/" + raw : raw || "/", self.location.origin);
    if (url.origin !== self.location.origin) return { url: self.location.origin + "/", hash: "" };
    return { url: url.href, hash: url.hash || "" };
  } catch (e) { return { url: self.location.origin + "/", hash: "" }; }
}

self.addEventListener("push", (event) => {
  const m = readMessage(event);
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    // Tell any open page, so its bell updates at once.
    wins.forEach((c) => { try { c.postMessage({ type: "ys-push", nid: m.nid, title: m.title, body: m.body, link: m.link }); } catch (e) { /* page went away */ } });
    // Looking at the shop right now? The page already shows the message itself. (Apple devices insist on a notification for every push.)
    if (!IS_APPLE && wins.some((c) => c.visibilityState === "visible" && c.focused)) return;
    const options = {
      body: m.body || "Tap to open",
      icon: /^https:\/\//.test(m.icon) ? m.icon : ICON,
      badge: BADGE,
      data: { link: m.link, nid: m.nid },
    };
    if (m.tag) { options.tag = m.tag; options.renotify = true; }
    await self.registration.showNotification(m.title || "SayatX", options);
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const t = targetOf(event.notification.data && event.notification.data.link);
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of wins) {
      let same = false;
      try { same = new URL(c.url).origin === self.location.origin; } catch (e) { same = false; }
      if (!same) continue;
      try { await c.focus(); } catch (e) { /* ignore */ }
      try { c.postMessage({ type: "ys-open", hash: t.hash }); return; } catch (e) { /* fall through and open a new window */ }
    }
    await self.clients.openWindow(t.url);
  })());
});
