/* ==========================================================================
   SayatX push worker  (file name must stay: firebase-messaging-sw.js, in the same folder as index.html)

   What it does: when the store server sends a message through Firebase Cloud Messaging (FCM), this little program wakes up
   - even when the website is closed - shows it as a normal phone / computer notification, and opens the right page
   when the notification is tapped.

   If the shop is open and in front of you at that moment, the page shows its own banner at the top of the screen instead
   (it answers "I showed it" - see ask() below). If it doesn't answer in time, the phone's notification is shown anyway.

   It needs NO keys or settings. Everything it shows arrives inside the message itself.
   ========================================================================== */
"use strict";

const BUILD = "2026-12-09.1";      // must match APP_BUILD in app.js (Admin -> Settings -> "Website version" compares them)
const ICON = "/icon-192.png";
const BADGE = "/badge-96.png";
const IS_APPLE = /iPhone|iPad|iPod|Macintosh/i.test((self.navigator && self.navigator.userAgent) || "");
const ANSWER_WAIT_MS = 700;       // how long to wait for an open page to say "I showed it"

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
  return { title: pick("title"), body: pick("body"), link: pick("link"), tag: pick("tag"), nid: pick("nid"), icon: pick("icon"), ntype: pick("type") };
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

// Tell one open page "a push just arrived" and wait (briefly) for its answer { shown: true | false }.
function ask(client, payload) {
  return new Promise((resolve) => {
    let finished = false;
    const finish = (v) => { if (!finished) { finished = true; clearTimeout(timer); resolve(v); } };
    const timer = setTimeout(() => finish(false), ANSWER_WAIT_MS);
    try {
      const channel = new MessageChannel();
      channel.port1.onmessage = (e) => finish(!!(e.data && e.data.shown));
      client.postMessage(payload, [channel.port2]);
    } catch (e) { finish(false); }
  });
}

self.addEventListener("push", (event) => {
  const m = readMessage(event);
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const note = { type: "ys-push", nid: m.nid, title: m.title, body: m.body, link: m.link, tag: m.tag, ntype: m.ntype };
    // Pages in the background just get told (their bell updates at once). Pages in front are asked to show their banner.
    wins.filter((c) => c.visibilityState !== "visible").forEach((c) => { try { c.postMessage(note); } catch (e) { /* page went away */ } });
    const front = wins.filter((c) => c.visibilityState === "visible");
    const answers = await Promise.all(front.map(async (c) => ({ focused: !!c.focused, shown: await ask(c, note) })));
    // The shop is open AND in front AND showed its own banner: the phone's notification would only repeat it.
    // Exceptions: "Send a test" always pops up on the phone too (so you can see it really works), and Apple devices
    // insist on a real notification for every push.
    const isTest = m.tag === "test";
    if (!IS_APPLE && !isTest && answers.some((a) => a.shown && a.focused)) return;
    const options = {
      body: m.body || "Tap to open",
      icon: /^https:\/\//.test(m.icon) ? m.icon : ICON,
      badge: BADGE,
      data: { link: m.link, nid: m.nid },
      timestamp: Date.now(),
      vibrate: [120, 60, 120],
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

// The shop asks "which version are you?" (Admin -> Settings -> Website version). Answer on the channel it gave us.
self.addEventListener("message", (event) => {
  const d = event.data || {};
  if (d.type === "ys-version" && event.ports && event.ports[0]) { try { event.ports[0].postMessage({ build: BUILD }); } catch (e) { /* page went away */ } }
});
