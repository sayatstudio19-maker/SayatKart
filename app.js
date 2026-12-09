/* ==========================================================================
   SAYATX — app.js  (the ONLY JavaScript file)

   This one file does two jobs, depending on where it runs:
     1) In the visitor's browser (index.html loads it)  -> the storefront + admin panel.
     2) On the server, as the "/api" function -> PayU payments, order creation, coupons,
        reviews, messages and notifications, using your secret environment variables.
        - Vercel:     api/index.js is a one-line pointer to this file.
        - Cloudflare: _worker.js is generated from the SERVER PART of this file (same code).
   Your PayU secret and Firebase service-account key are NEVER written in this file —
   they are read from your hosting's Environment Variables.

   Files you deploy:  index.html, style.css, app.js, config.js, package.json, vercel.json (Vercel)
                      or _worker.js, _routes.json, _headers (Cloudflare),
                      api/index.js (Vercel only; contains only: module.exports = require("../app.js");)
                      and, in the same folder as index.html (for notifications and "Add to Home Screen"):
                      firebase-messaging-sw.js, manifest.webmanifest, icon-192.png, icon-512.png,
                      icon-maskable-512.png, apple-touch-icon.png, badge-96.png

   config.js holds YOUR keys (Firebase config + PayU Merchant Key). Fill it in ONCE and never
   replace it again, so you can freely update app.js / index.html / style.css later.

   ==========================  SETUP GUIDE  ==========================
   # Setup guide (Firebase + PayU + Vercel)

   ## 1. Firebase
   1. https://console.firebase.google.com → **Add project**.
   2. **Build → Authentication → Get started** → Sign-in method → turn on **Email/Password** and **Google**.
   3. **Build → Firestore Database → Create database** (production mode, nearest region).
   4. **Build → Storage → Get started**.
   5. **Project settings (gear) → Your apps → Web (</>)** → register app → copy the firebaseConfig values into config.js (the file next to app.js).
   6. **Authentication → Settings → Authorized domains** → add your Vercel domain (e.g. your-store.vercel.app) and your own domain if you have one.
   7. **Firestore → Rules** → paste the firestore.rules text from further down in this file → Publish.
      **Storage → Rules** → paste the storage.rules text from further down in this file → Publish (if asked, allow Storage to read Firestore).

   ## 1b. Notifications (push to phones and computers)
   1. Firebase console -> Project settings -> **Cloud Messaging** -> Web configuration -> **Web Push certificates** -> Generate key pair (once).
      The PUBLIC key is already inside this file (VAPID_KEY). If you ever make a new pair, put the new public key in config.js as   vapidKey: "..."
   2. Google Cloud console -> APIs & Services -> Credentials -> your browser API key: if it is restricted, make sure it also allows
      "Firebase Installations API" and "Firebase Cloud Messaging Registration API" (or leave it unrestricted by API).
   3. The server key from step 2 below must be allowed to send messages: it normally is (role Firebase Admin SDK Administrator Service Agent).
      If sending fails, Google Cloud -> IAM -> that service account -> add the role "Firebase Cloud Messaging Admin".
   4. Owner: Admin -> Settings -> "Notifications for you" -> **Turn on for this device**, then **Send a test**.
      Shoppers are asked once, politely, a few seconds after they log in; they can also use Profile -> Notifications.
   5. iPhone / iPad: push works only after the website is added to the Home Screen (Share -> Add to Home Screen) and opened from there.

   ## 2. Server key for Vercel (lets api/index.js write orders safely)
   Firebase console → Project settings → **Service accounts → Generate new private key**. Keep that JSON file private.
   Vercel env var FIREBASE_SERVICE_ACCOUNT = the whole JSON contents.

   ## 3. PayU
   - PayU Client ID  = your **Merchant Key**  → paste into payuClientId in config.js (public) and also add it as Vercel env var PAYU_CLIENT_ID.
   - PayU Client Secret = your **Merchant Salt** → ONLY in Vercel env var PAYU_CLIENT_SECRET.
   - PAYU_MODE = test while testing, live when you go live (use your live key + salt then).

   ## 3b. How orders are fulfilled (everything is manual)
   There is NO print-on-demand or courier API in this site. You make / pack / ship every order yourself, then update it in Admin -> Orders:
     Cash on Delivery orders wait as "Pending approval" -> press Approve (or Reject) -> "Confirmed".
     Online orders become "Confirmed" by themselves once PayU confirms the payment (checked on the server).
     After that, move the order along by hand: Processing -> Packed -> Shipped -> Out for delivery -> Delivered.
     When you ship, type the courier name, tracking number and tracking link (Admin -> Order -> Add / edit tracking). The customer sees it on their order page.
   A shopper's own design (custom print products) is shown on the order with an "Open design" link, so you can download the original file and print it yourself.
   SKU in the product form is only YOUR OWN code (optional). It is shown on the order so you can pick the right item.
   Old Vercel variables from the earlier Qikink setup (QIKINK_*, CRON_SECRET) are no longer used: delete them in Vercel -> Settings -> Environment Variables.

   ## 4. Deploy on Vercel
   Put these files in one folder: index.html, style.css, app.js, config.js, package.json, vercel.json, and the api/ folder (it holds just one file, api/index.js — the server part).
   Push to GitHub → Vercel → **Add New Project** → import it → add the env vars above → Deploy.
   (Changing env vars needs a redeploy.)

   ## 4b. Deploy on Cloudflare (instead of Vercel)
   Put these files in the GitHub repo root: index.html, style.css, app.js, config.js, firebase-messaging-sw.js, manifest.webmanifest, the icons,
   plus _worker.js (the server part), _routes.json and _headers.
   Cloudflare → your project → Settings → Variables and Secrets → add FIREBASE_SERVICE_ACCOUNT, PAYU_CLIENT_SECRET (as Secrets),
   PAYU_CLIENT_ID, PAYU_MODE (live) and SITE_URL (https://your-domain) → redeploy. Then open https://your-domain/api — it must show a status page, not your shop.

   ## 5. Your first admin
   1. Open your site and **Sign up** with the email you want to use as owner.
   2. Firebase console → Authentication → Users → copy that user's **UID**.
   3. Firestore → **Start collection** admins → Document ID = that UID → add field email (string) = your email.
   4. On the site, scroll to the footer and click the copyright line **10 times quickly** (each click within ~2.5 seconds of the last). The admin sign-in box opens. Log in with that email and password.
   5. More admins later: Admin → Settings → Admin access → Add (they must sign up first).

   ## 6. First things to do in the admin panel
   Settings (store name, support details, shipping charge, policies, size guide) → Categories → Products → Homepage
   (opening images and videos, the three editions, the order of the sections).

   ## 7. Products with colours and sizes, and print-on-demand
   - Product form → Variants: use "Quick add: colours x sizes" to create every colour/size in one go, then set each price and stock.
     The shopper picks the colour and size on the product page.
   - Product form → Print on demand: switch it on for T-shirts, mugs etc. The shopper taps Customize, uploads a design (front,
     and optionally the back for an extra charge you set), sees it on the product and orders. Their design files appear on the
     order in Admin → Orders with an "Open design" link to download the original.
   - In Admin → Orders you can jump to any later status: Processing, Packed, Shipped, Out for delivery, Delivered.
   - Cash on Delivery: in the product form turn COD on and set the "COD fee per unit" (0 = no fee). The shopper pays nothing online;
     fee x quantity is added to the amount paid at delivery. COD orders wait as "Pending approval" until you press Approve.
   - Online orders: after PayU confirms the payment (checked on the server) the order becomes "Confirmed". You then pack and ship it yourself.
   - Product coupon: product form -> Product coupon (code + percent). It applies only to that product's line. Codes are kept in a private list shoppers can't read.
   - Cancelling: a customer can cancel from the order page within 24 hours of placing it (until it is packed). After that the button disappears. There are no returns.

   ## 8. Showing your products in Google search
   - Every published product also has its own address:  https://your-site/p/<product-name>-<id>
     (with title, description, photo, price and structured data). Sharing a product uses that address.
   - Search Console -> Sitemaps -> add:  sitemap.xml   (it lists every published product automatically).
   - Search Console -> URL inspection -> paste a product address -> Request indexing.
   - Google decides when and where products appear; it normally takes days to weeks.

   ## 9. Messages and notifications
   - Shopper: Profile -> Help -> Message -> subject + description. It appears in Admin -> Messages at once and you get a push notification.
   - You reply (or press Mark as resolved) in Admin -> Messages. The shopper gets a notification in the bell list and a push; it stays "new" until they have seen it.
   - Order updates (confirmed, shipped, delivered, ...) and offers you send from Admin -> Customers reach shoppers the same way.
     Shoppers can switch "news and new arrivals" off in Profile -> Notifications; order updates and replies always come.
   - Notifications are kept for 60 days, then removed automatically.

   ## 10. Homepage images and videos
   Admin -> Homepage -> Opening images & videos -> Add image / Add video. They fill the screen when the website opens and change one after
   another (swipe works too). Videos play silently on a loop: use MP4, 5-15 seconds, under 25 MB. Publish the storage.rules below first,
   otherwise the upload is refused. People who switched movement off or are saving data see the cover picture instead of the video.

   ==========================  firestore.rules  ==========================
   (Firebase console -> Firestore Database -> Rules -> select all, paste the text below -> Publish)

   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {

       // ---------- helpers ----------
       function signedIn() { return request.auth != null; }
       function isOwner(uid) { return signedIn() && request.auth.uid == uid; }
       // An admin is anyone who has a document at admins/{their UID}.
       function isAdmin() {
         return signedIn() && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
       }

       function validProfile(d) {
         return d.fullName is string && d.fullName.size() <= 100
           && (!('phone' in d) || (d.phone is string && d.phone.size() <= 20))
           && (!('photoURL' in d) || (d.photoURL is string && d.photoURL.size() <= 1000));
       }

       function validAddress(a) {
         return a.keys().hasOnly(['userId', 'fullName', 'phone', 'houseFlat', 'road', 'villageTown', 'area',
                                  'city', 'district', 'state', 'pin', 'landmark', 'addressType', 'isDefault'])
           && a.keys().hasAll(['userId', 'fullName', 'phone', 'pin'])
           && a.userId == request.auth.uid
           && a.fullName is string && a.fullName.size() > 0 && a.fullName.size() <= 100
           && a.phone is string && a.phone.matches('^[6-9][0-9]{9}$')
           && a.pin is string && a.pin.matches('^[1-9][0-9]{5}$')
           && (!('isDefault' in a) || a.isDefault is bool);
       }

       // ---------- public store data (only admins can change it) ----------
       match /settings/{id}   { allow read: if true; allow write: if isAdmin(); }
       match /categories/{id} { allow read: if true; allow write: if isAdmin(); }

       // Shoppers see only published products. Admins see everything.
       match /products/{id} {
         allow read: if resource.data.status == 'published' || isAdmin();
         allow write: if isAdmin();
       }

       // ---------- admins list ----------
       match /admins/{uid} {
         allow read: if isOwner(uid) || isAdmin();
         allow write: if isAdmin();
       }

       // ---------- customer profiles ----------
       match /users/{uid} {
         allow read: if isOwner(uid) || isAdmin();
         allow create: if isOwner(uid)
           && request.resource.data.keys().hasOnly(['fullName', 'email', 'phone', 'provider', 'photoURL', 'createdAt', 'updatedAt'])
           && request.resource.data.keys().hasAll(['fullName', 'email'])
           && request.resource.data.email == request.auth.token.email
           && validProfile(request.resource.data);
         allow update: if isOwner(uid)
           && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['fullName', 'phone', 'photoURL', 'updatedAt'])
           && validProfile(request.resource.data);
         allow delete: if false;
       }

       // ---------- delivery addresses (each shopper only sees and edits their own) ----------
       match /addresses/{id} {
         allow read: if signedIn() && (resource.data.userId == request.auth.uid || isAdmin());
         allow create: if signedIn() && validAddress(request.resource.data);
         allow update: if signedIn() && resource.data.userId == request.auth.uid && validAddress(request.resource.data);
         allow delete: if signedIn() && resource.data.userId == request.auth.uid;
       }

       // ---------- orders ----------
       // Created and marked paid ONLY by the server (api in app.js, using the PayU secret).
       // A shopper can read their own orders; only admins can change status / tracking.
       match /orders/{id} {
         allow read: if signedIn() && (resource.data.userId == request.auth.uid || isAdmin());
         allow create, delete: if false;
         allow update: if isAdmin();
       }

       // ---------- product coupons (codes are secret: only admins can read or write; the server checks them) ----------
       match /productCoupons/{id} { allow read, write: if isAdmin(); }

       // ---------- reviews ----------
       // Created only by the server after it checks the order was delivered.
       match /reviews/{id} {
         allow read: if resource.data.visible == true
           || (signedIn() && resource.data.userId == request.auth.uid)
           || isAdmin();
         allow create: if false;
         allow update, delete: if isAdmin();
       }

       // ---------- notifications, devices and preferences (one private folder per shopper) ----------
       // Notifications are written ONLY by the store server. The shopper reads them, marks them as seen (the "read" flag only) and may delete old ones.
       match /users/{uid}/notifications/{id} {
         allow read, delete: if isOwner(uid);
         allow update: if isOwner(uid)
           && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['read'])
           && request.resource.data.read is bool;
         allow create: if false;
       }
       // One document per phone / computer that turned notifications on (it holds that device's push address).
       match /users/{uid}/devices/{id} {
         allow read, delete: if isOwner(uid);
         allow create, update: if isOwner(uid)
           && request.resource.data.keys().hasOnly(['token', 'platform', 'createdAt', 'updatedAt', 'userAgent'])
           && request.resource.data.token is string && request.resource.data.token.size() < 400;
       }
       match /users/{uid}/prefs/{id} {
         allow read: if isOwner(uid);
         allow create, update: if isOwner(uid)
           && request.resource.data.keys().hasOnly(['offers'])
           && request.resource.data.offers is bool;
       }

       // ---------- messages between a shopper and the shop ----------
       // Created and answered ONLY by the store server (it saves the message and sends the notifications).
       // A shopper reads their own conversations, the owner reads all. Each side may only mark its own side as seen.
       match /tickets/{id} {
         allow read: if signedIn() && (resource.data.userId == request.auth.uid || isAdmin());
         allow create, delete: if false;
         allow update: if signedIn() && (
           (resource.data.userId == request.auth.uid
             && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['customerUnread'])
             && request.resource.data.customerUnread == false)
           || (isAdmin()
             && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['adminUnread'])
             && request.resource.data.adminUnread == false));
         match /messages/{mid} {
           allow read: if signedIn() && (get(/databases/$(database)/documents/tickets/$(id)).data.userId == request.auth.uid || isAdmin());
           allow write: if false;
         }
       }

       // ---------- everything else (e.g. the order counter, rate limits) is closed to browsers ----------
       match /{document=**} {
         allow read, write: if false;
       }
     }
   }

   ==========================  storage.rules  ==========================
   (Firebase console -> Storage -> Rules -> select all, paste the text below -> Publish)

   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {

       function signedIn() { return request.auth != null; }
       // Admin = a document at admins/{uid} in Firestore (the same list the website uses).
       function isAdmin() { return signedIn() && firestore.exists(/databases/(default)/documents/admins/$(request.auth.uid)); }
       function isImage(maxMB) {
         return request.resource.contentType.matches('image/(png|jpeg|webp)') && request.resource.size < maxMB * 1024 * 1024;
       }
       function isVideo(maxMB) {
         return request.resource.contentType.matches('video/(mp4|webm|quicktime)') && request.resource.size < maxMB * 1024 * 1024;
       }

       // Product photos, category images, homepage banners and the logo: everyone can see, only admins can change.
       match /products/{allPaths=**} {
         allow read: if true;
         allow create, update: if isAdmin() && isImage(10);
         allow delete: if isAdmin();
       }
       // (also the homepage videos: MP4 / WebM / MOV, up to 30 MB)
       match /site/{allPaths=**} {
         allow read: if true;
         allow create, update: if isAdmin() && (isImage(10) || isVideo(30));
         allow delete: if isAdmin();
       }

       // Review photos: a shopper can only write inside their own folder.
       match /reviews/{uid}/{allPaths=**} {
         allow read: if true;
         allow create: if signedIn() && request.auth.uid == uid && isImage(10);
         allow delete: if isAdmin() || (signedIn() && request.auth.uid == uid);
       }

       // Profile pictures.
       match /avatars/{uid}/{allPaths=**} {
         allow read: if true;
         allow create, update: if signedIn() && request.auth.uid == uid && isImage(5);
         allow delete: if signedIn() && request.auth.uid == uid;
       }

       // Print-on-demand designs: the owner uploads and reads their own; admins can read and delete all.
       match /designs/{uid}/{allPaths=**} {
         allow read: if signedIn() && (request.auth.uid == uid || isAdmin());
         allow create: if signedIn() && request.auth.uid == uid && isImage(15);
         allow delete: if signedIn() && (request.auth.uid == uid || isAdmin());
       }
     }
   }

   ========================================================================== */
"use strict";

/* ==========================================================================
   >>> EDIT THESE TWO BLOCKS <<<
   ========================================================================== */

// Firebase console -> Project settings -> Your apps -> Web app -> Config.
// (Safe to be public. Security comes from the Firestore / Storage rules above.)
const firebaseConfig = {
  apiKey: "AIzaSyBaKTle2LWrin03EjWEmuX3IUPJ63OC6Co",
  authDomain: "satx-19.firebaseapp.com",
  projectId: "satx-19",
  storageBucket: "satx-19.firebasestorage.app",
  messagingSenderId: "115025158741",
  appId: "1:115025158741:web:dc062ebba3a326c0fdeadc",
  measurementId: "G-RWZRV1J386"
};

// Your PayU Client ID (merchant key). Public by design.
// The Client Secret (salt) must ONLY live in your hosting's Environment Variables as PAYU_CLIENT_SECRET.
const PAYU_CLIENT_ID = "TYh3IB";

// The version of this set of files. The SAME text is written in index.html (<meta name="ys-build">), style.css (--ys-build) and
// firebase-messaging-sw.js (BUILD), and the server reports it at /api. Admin -> Settings -> "Website version" compares them all, so a file
// that was forgotten when uploading is shown as "old". When you change files again, change this text in all of them together.
const APP_BUILD = "2026-12-09.1";

/* ==========================================================================
   WHICH MODE? The server (Node) has no "window"  -> run the server.
               A browser has "window"         -> run the storefront.
   ========================================================================== */
if (typeof window === "undefined" && typeof module !== "undefined" && module.exports) {
  module.exports = buildServer();
} else {
  startClient().catch((err) => {
    console.error(err);
    const banner = document.getElementById("appOffline");
    if (banner) { banner.textContent = "The store couldn't load: " + ((err && err.message) || err) + ". Please refresh; if it keeps happening, send this message to the developer."; banner.hidden = false; }
  });
}

/* ==========================================================================
   PART A — SERVER (runs on the hosting server only: Vercel or Cloudflare)
   ========================================================================== */
function buildServer() {
const crypto = require("crypto");
// firebase-admin is loaded only when needed, so the status check still works (and says what's wrong) if it isn't installed.
let adminLib = null;
function getAdmin() { return adminLib || (adminLib = require("firebase-admin")); }
function readServiceAccount() {
  let raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  raw = raw.trim();
  if (!raw.startsWith("{")) raw = Buffer.from(raw, "base64").toString("utf8");
  return JSON.parse(raw);
}

/* ---------------------------- helpers ---------------------------- */
function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

function firebase() {
  const admin = getAdmin();
  if (admin.apps.length) return admin;
  let account;
  try { account = readServiceAccount(); } catch { throw httpError(503, "FIREBASE_SERVICE_ACCOUNT in your hosting settings is not valid JSON. Paste the whole key file again."); }
  if (!account) throw httpError(503, "The store server isn't configured yet (missing FIREBASE_SERVICE_ACCOUNT).");
  admin.initializeApp({ credential: admin.credential.cert(account) });
  admin.firestore().settings({ ignoreUndefinedProperties: true });
  return admin;
}

async function verifyUser(req) {
  const match = String(req.headers.authorization || "").match(/^Bearer (.+)$/);
  if (!match) throw httpError(401, "Please log in first.");
  // Two different things can go wrong and they must not look the same: (1) the server's own Firebase key is broken, (2) the shopper's login token is stale.
  let admin;
  try { admin = firebase(); }
  catch (err) {
    if (err && err.status) throw err;
    console.error("Firebase server key problem:", err && (err.code || err.message));
    throw httpError(503, "The store's server key isn't accepted by Firebase (FIREBASE_SERVICE_ACCOUNT in your hosting settings). The store owner must paste a fresh key and redeploy.");
  }
  try { return await admin.auth().verifyIdToken(match[1]); }
  catch (err) {
    const code = String((err && err.code) || ""), msg = String((err && err.message) || "");
    console.warn("Login check failed:", code, msg.slice(0, 300));
    if (code === "auth/id-token-expired") throw httpError(401, "Your session has expired. Please log in again.");
    if (/incorrect "(aud|iss)"/.test(msg)) throw httpError(503, "This website and the store server use different Firebase projects. The store owner must use the server key of the same project (see Admin → Settings).");
    throw httpError(401, "We couldn't verify your login" + (code ? " (" + code + ")" : "") + ". Please log out, log in again and try once more.");
  }
}

function sendError(res, err) {
  if (!err || !err.status) console.error(err);
  res.status((err && err.status) || 500).json({ error: err && err.status ? err.message : "Something went wrong on our side. Please try again." });
}

const siteOrigin = (req) => (process.env.SITE_URL ? process.env.SITE_URL.replace(/\/$/, "") : `https://${req.headers["x-forwarded-host"] || req.headers.host}`);
const sha512 = (s) => crypto.createHash("sha512").update(s).digest("hex");
const safeEqual = (a, b) => { const x = Buffer.from(String(a).toLowerCase()), y = Buffer.from(String(b).toLowerCase()); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const redirect = (res, url) => { res.statusCode = 303; res.setHeader("Location", url); res.end(); };

/* ---------------------------- pricing (same rules as app.js section 3) ---------------------------- */
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function calculateShipping(items, subtotalAfterDiscount, settings) {
  const s = settings || {};
  const allFree = items.length > 0 && items.every((it) => it.freeShipping);
  const threshold = Number(s.freeShippingThreshold);
  if (allFree || (threshold > 0 && subtotalAfterDiscount >= threshold)) return 0;
  const explicit = items.filter((it) => !it.freeShipping && it.shippingCharge !== undefined && it.shippingCharge !== null && it.shippingCharge !== "").map((it) => Number(it.shippingCharge) || 0);
  if (explicit.length) return round2(Math.max(...explicit));
  return round2(Number(s.defaultShippingCharge) || 0);
}

// items: { unitPrice, quantity, codHandlingFee, couponDiscount, freeShipping, shippingCharge }.
// Order total = items - coupon (- the prepaid saving when paying online) + shipping (+ COD fee for Cash on Delivery).
// The prepaid saving is a flat amount the owner sets in Admin -> Settings (0 = off) and it can never take the total below Rs 1.
// No automatic bulk discount, no COD advance.
function calculateOrderPricing(items, paymentMethod, settings) {
  const subtotal = round2(items.reduce((s, it) => s + it.unitPrice * it.quantity, 0));
  const discount = round2(items.reduce((s, it) => s + (Number(it.couponDiscount) || 0), 0));
  const afterDiscount = round2(subtotal - discount);
  const shipping = calculateShipping(items, afterDiscount, settings);
  const isCod = paymentMethod === "cod";
  const codFee = isCod ? round2(items.reduce((s, it) => s + Math.max(0, Number(it.codHandlingFee) || 0) * it.quantity, 0)) : 0;
  const wanted = Math.max(0, Number((settings || {}).prepaidDiscount) || 0);
  const prepaidDiscount = isCod ? 0 : round2(Math.min(wanted, Math.max(0, afterDiscount + shipping - 1)));
  const total = round2(afterDiscount - prepaidDiscount + shipping + codFee);
  return { subtotal, discount, prepaidDiscount, shipping, codFee, total, codAdvance: 0, payNow: isCod ? 0 : total, codRemaining: isCod ? total : 0 };
}

/* ---------------------------- GET /api : PayU status ---------------------------- */
// "Is the server key really accepted by Firebase?" One tiny read of the database, remembered for a minute so this public page can't be used to hammer it.
// The error text (never the key) is shown so a broken key is easy to recognise.
let fbCheck = null;
async function checkFirebaseAccess() {
  if (fbCheck && Date.now() - fbCheck.at < 60000) return fbCheck;
  let access = "ok", error = "", timer;
  try {
    await Promise.race([
      firebase().firestore().collection("meta").doc("orderCounter").get(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("no answer within 8 seconds")), 8000); }),
    ]);
  } catch (err) {
    access = "failed";
    error = (String((err && (err.code || err.status)) || "") + " " + String((err && err.message) || err)).replace(/[A-Za-z0-9_\-+/=]{40,}/g, "…").replace(/\s+/g, " ").trim().slice(0, 220);
  } finally { clearTimeout(timer); }
  fbCheck = { at: Date.now(), access, error };
  return fbCheck;
}
async function payuStatus(req, res) {
  let adminPackage = true;
  try { require.resolve("firebase-admin"); } catch { adminPackage = false; }
  let firebaseKey = "missing", firebaseProject = "";
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try { const a = readServiceAccount(); firebaseKey = a && a.private_key && a.client_email ? "ok" : "invalid"; firebaseProject = String((a && a.project_id) || ""); } catch { firebaseKey = "invalid"; }
  }
  let firebaseAccess = "unchecked", firebaseError = "";
  if (adminPackage && firebaseKey === "ok") { const c = await checkFirebaseAccess(); firebaseAccess = c.access; firebaseError = c.error; }
  res.status(200).json({
    configured: !!(process.env.PAYU_CLIENT_ID && process.env.PAYU_CLIENT_SECRET),
    hasKey: !!process.env.PAYU_CLIENT_ID, hasSecret: !!process.env.PAYU_CLIENT_SECRET,
    mode: process.env.PAYU_MODE === "live" ? "live" : "test",
    firebaseKey, firebaseProject, firebaseAccess, firebaseError, adminPackage, firebaseAdmin: firebaseKey === "ok",
    build: APP_BUILD,
  });
}

/* ---------------------------- print-on-demand design check ---------------------------- */
// A design is only accepted if it is a file this shopper uploaded to designs/<their uid>/ in Firebase Storage.
function cleanDesignSide(side, uid) {
  if (!side) return null;
  const url = String(side.url || "");
  if (!url.startsWith("https://firebasestorage.googleapis.com/v0/b/") || !url.includes("/o/designs%2F" + uid + "%2F")) {
    throw httpError(400, "The design file isn't valid. Please upload your design again.");
  }
  const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  return { url, cx: num(side.cx, 0, 100, 50), cy: num(side.cy, 0, 100, 50), scale: num(side.scale, 0.05, 1.5, 0.7) };
}

/* ---------------------------- action: coupon-check / payu-create ---------------------------- */
// Reads every line from Firestore (price, stock, COD rules, SKU). Nothing the browser sends is trusted except ids and quantities.
async function loadOrderItems(db, user, lines) {
  if (!lines.length || lines.length > 50) throw httpError(400, "Your cart is empty.");
  const items = [], seen = new Set();
  for (const line of lines) {
    const quantity = Number(line.quantity);
    if (!line.productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) throw httpError(400, "One of the cart quantities isn't valid.");
    const lineKey = `${line.productId}::${line.variantId || ""}::${(line.custom && line.custom.id) || ""}`;
    if (seen.has(lineKey)) throw httpError(400, "The same item appears twice in the cart. Please refresh and try again.");
    seen.add(lineKey);

    const snap = await db.collection("products").doc(String(line.productId)).get();
    if (!snap.exists || snap.data().status !== "published") throw httpError(409, "An item in your cart is no longer available. Please remove it and try again.");
    const p = { id: snap.id, ...snap.data() };
    const variant = line.variantId ? (p.variants || []).find((v) => v.variantId === line.variantId) : null;
    if (line.variantId && !variant) throw httpError(409, `"${p.name}" changed. Please remove it from the cart and add it again.`);
    const stock = Number(variant ? variant.stock : p.stock) || 0;
    if (stock < quantity) throw httpError(409, stock > 0 ? `Only ${stock} left of "${p.name}". Please reduce the quantity.` : `"${p.name}" is out of stock.`);

    // Print on demand: the design must belong to this shopper; the back-side surcharge comes from the product, never from the browser.
    const podOn = !!(p.pod && p.pod.enabled);
    let custom = null, extra = 0;
    const baseImage = (variant && variant.images && variant.images[0]) || (p.images && p.images[0] && p.images[0].url) || "";
    if (podOn) {
      const front = cleanDesignSide(line.custom && line.custom.front, user.uid);
      const backIn = line.custom && line.custom.back;
      if (backIn && p.pod.allowBack === false) throw httpError(400, `Back-side printing isn't available for "${p.name}".`);
      const back = cleanDesignSide(backIn, user.uid);
      if (!front && !back) throw httpError(400, `Please add your design to "${p.name}" before ordering.`);
      extra = back ? Math.max(0, Number(p.pod.backExtra) || 0) : 0;
      const a = p.pod.area || {};
      custom = {
        id: String((line.custom && line.custom.id) || "").slice(0, 60), front, back,
        area: { x: Number(a.x) || 30, y: Number(a.y) || 22, w: Number(a.w) || 40, h: Number(a.h) || 40 },
        mockupFront: baseImage, mockupBack: p.pod.backImage || baseImage, backExtra: extra,
      };
    } else if (line.custom) throw httpError(400, `"${p.name}" can't be customized.`);

    items.push({
      productId: p.id, variantId: line.variantId || null, quantity, custom,
      productName: p.name, brand: p.brand || "", sku: String((variant && variant.sku) || (!p.hasVariants && p.sku) || "").trim(),
      variant: variant ? [variant.color, variant.size].filter(Boolean).join(" / ") : "",
      unitPrice: (Number(variant ? variant.price : p.price) || 0) + extra, mrp: (Number(variant ? variant.mrp : p.mrp) || 0) + extra,
      codAvailable: !!p.codAvailable && !custom,
      // Older products that never had a COD fee set are charged NOTHING (never an assumed default).
      codHandlingFee: Math.max(0, Number(p.codHandlingFee) || 0),
      freeShipping: !!p.freeShipping, shippingCharge: p.shippingCharge,
      couponDiscount: 0, couponPercent: 0, couponCode: "",
      image: custom ? custom.mockupFront : (p.images && p.images[0] && p.images[0].url) || "",
    });
  }
  return items;
}

// Product coupons live in productCoupons/{productId} (admin-only in the rules, so shoppers can't read the codes).
// A code applies only to the line(s) of the product it belongs to; one coupon per line, nothing stacks.
async function applyCoupon(db, items, rawCode) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) return { code: "", lines: [] };
  if (!/^[A-Z0-9_-]{2,30}$/.test(code)) throw httpError(400, "That coupon code isn't valid.");
  const ids = [...new Set(items.map((i) => i.productId))];
  const snaps = await Promise.all(ids.map((id) => db.collection("productCoupons").doc(id).get()));
  const byProduct = new Map(snaps.filter((s) => s.exists).map((s) => [s.id, s.data()]));
  const lines = [];
  for (const it of items) {
    const c = byProduct.get(it.productId);
    const pct = c ? Number(c.percent) : 0;
    if (c && c.enabled === true && String(c.code || "").trim().toUpperCase() === code && pct > 0 && pct <= 90) {
      it.couponCode = code; it.couponPercent = pct;
      it.couponDiscount = round2((it.unitPrice * it.quantity * pct) / 100);
      lines.push({ productId: it.productId, variantId: it.variantId, percent: pct, discount: it.couponDiscount });
    }
  }
  if (!lines.length) throw httpError(400, "This coupon isn't valid for the items in your order.");
  return { code, lines };
}

async function couponCheck(req, res) {
  const user = await verifyUser(req);
  const body = req.body || {};
  const paymentMethod = body.paymentMethod === "cod" ? "cod" : "online";
  const db = firebase().firestore();
  const settings = (await db.collection("settings").doc("store").get()).data() || {};
  const items = await loadOrderItems(db, user, Array.isArray(body.items) ? body.items : []);
  const coupon = await applyCoupon(db, items, body.couponCode);
  res.status(200).json({ code: coupon.code, lines: coupon.lines, pricing: calculateOrderPricing(items, paymentMethod, settings) });
}

async function payuCreate(req, res) {
  const user = await verifyUser(req);
  const body = req.body || {};
  const paymentMethod = body.paymentMethod === "cod" ? "cod" : "online";
  const db = firebase().firestore();

  const key = process.env.PAYU_CLIENT_ID || body.clientId;
  const salt = process.env.PAYU_CLIENT_SECRET;
  if (paymentMethod === "online" && (!key || !salt || /^PASTE_/.test(String(key)))) throw httpError(503, "Online payments aren't set up yet. Please contact the store.");

  const addrSnap = await db.collection("addresses").doc(String(body.addressId || "-")).get();
  if (!addrSnap.exists || addrSnap.data().userId !== user.uid) throw httpError(400, "Please choose a valid delivery address.");
  const address = { id: addrSnap.id, ...addrSnap.data() };
  const settings = (await db.collection("settings").doc("store").get()).data() || {};

  const items = await loadOrderItems(db, user, Array.isArray(body.items) ? body.items : []);
  if (paymentMethod === "cod" && items.some((it) => !it.codAvailable)) throw httpError(400, "Cash on Delivery isn't available for one of the items in your order.");
  const coupon = await applyCoupon(db, items, body.couponCode);
  const pricing = calculateOrderPricing(items, paymentMethod, settings);
  if (paymentMethod === "online" && !(pricing.total >= 1)) throw httpError(400, "The amount to pay isn't valid.");

  const orderId = await db.runTransaction(async (tx) => {
    const ref = db.collection("meta").doc("orderCounter");
    const snap = await tx.get(ref);
    const n = (snap.exists ? snap.data().n : 0) + 1;
    tx.set(ref, { n });
    return "ORD" + (100000 + n);
  });

  const now = Date.now();
  const orderRef = db.collection("orders").doc(orderId);
  const orderDoc = {
    orderId, userId: user.uid, customerEmail: user.email || "",
    items: items.map((it) => ({
      productId: it.productId, variantId: it.variantId, productName: it.productName, brand: it.brand, sku: it.sku, variant: it.variant,
      quantity: it.quantity, unitPrice: it.unitPrice, mrp: it.mrp, discount: round2(Math.max(0, it.mrp - it.unitPrice) * it.quantity),
      couponCode: it.couponCode, couponPercent: it.couponPercent, couponDiscount: it.couponDiscount,
      codHandlingFee: it.codHandlingFee, itemTotal: round2(it.unitPrice * it.quantity - it.couponDiscount), image: it.image, custom: it.custom || null,
    })),
    shippingAddressSnapshot: address,
    pricing: { subtotal: pricing.subtotal, discount: pricing.discount, couponCode: coupon.code, prepaidDiscount: pricing.prepaidDiscount, shipping: pricing.shipping, codFee: pricing.codFee, total: pricing.total, codAdvance: 0, codRemaining: pricing.codRemaining, v: 2 },
    payment: { method: paymentMethod, status: "pending", transactionId: "", paidAmount: 0, expectedAmount: pricing.total },
    courier: { name: "", trackingNumber: "", trackingUrl: "", shipmentDate: "", estimatedDelivery: "" },
    orderStatus: "payment_pending", estimatedDelivery: "", isBuyNow: !!body.isBuyNow,
    createdAt: now, placedAt: now, updatedAt: now,
    statusHistory: [{ status: "payment_pending", note: "", at: now, by: "system" }],
  };

  if (paymentMethod === "cod") {
    // Cash on Delivery: nothing is paid online. The order waits for admin approval.
    // Stock is taken together with saving the order, so two shoppers can't buy the last piece at once.
    await db.runTransaction(async (tx) => {
      const refs = [...new Set(items.map((it) => it.productId))].map((id) => db.collection("products").doc(id));
      const snaps = await Promise.all(refs.map((r) => tx.get(r)));
      const products = new Map(snaps.filter((x) => x.exists).map((x) => [x.id, x.data()]));
      for (const it of items) {
        const prod = products.get(it.productId);
        if (!prod) throw httpError(409, "An item in your order is no longer available. Please remove it and try again.");
        if (it.variantId) {
          const v = (prod.variants || []).find((x) => x.variantId === it.variantId);
          if (!v || (Number(v.stock) || 0) < it.quantity) throw httpError(409, `"${it.productName}" just went out of stock. Please reduce the quantity.`);
          v.stock = (Number(v.stock) || 0) - it.quantity;
        } else {
          if ((Number(prod.stock) || 0) < it.quantity) throw httpError(409, `"${it.productName}" just went out of stock. Please reduce the quantity.`);
          prod.stock = (Number(prod.stock) || 0) - it.quantity;
        }
      }
      for (const ref of refs) { const prod = products.get(ref.id); tx.update(ref, { stock: prod.stock ?? 0, variants: prod.variants || [], updatedAt: now }); }
      tx.set(orderRef, {
        ...orderDoc, orderStatus: "pending_admin_approval", stockDeducted: true, stockRestored: false,
        payment: { method: "cod", status: "cod_pending", transactionId: "", paidAmount: 0, expectedAmount: pricing.total },
        statusHistory: [{ status: "pending_admin_approval", note: "Cash on Delivery order placed. Waiting for admin approval.", at: now, by: "system" }],
      });
    });
    // The shopper hears "Order placed", the admins hear "New order". Neither can ever stop the order from going through.
    await safely("cod-placed", () => Promise.all([
      notifyOrderStatus(db, { orderId, userId: user.uid }, "pending_admin_approval"),
      notifyAdminsNewOrder(db, orderDoc),
    ]));
    return res.status(200).json({ orderId, direct: true });
  }

  await orderRef.set(orderDoc);
  const origin = siteOrigin(req);
  const amountToPay = pricing.total;
  const fields = {
    key, txnid: orderId, amount: amountToPay.toFixed(2), productinfo: `Order ${orderId}`,
    firstname: String(address.fullName || "Customer").replace(/[^A-Za-z0-9 ]/g, "").trim().slice(0, 60) || "Customer",
    email: user.email || "", phone: String(address.phone || ""),
    surl: `${origin}/api`, furl: `${origin}/api`, udf1: orderId,
  };
  fields.hash = sha512([fields.key, fields.txnid, fields.amount, fields.productinfo, fields.firstname, fields.email, fields.udf1, "", "", "", "", "", "", "", "", "", salt].join("|"));
  const action = process.env.PAYU_MODE === "live" ? "https://secure.payu.in/_payment" : "https://test.payu.in/_payment";
  res.status(200).json({ orderId, action, fields });
}

/* ---------------------------- PayU result (PayU posts the shopper's browser here) ---------------------------- */
async function payuCallback(req, res) {
  const site = siteOrigin(req);
  const failedUrl = `${site}/#/checkout?payment=failed`;
  try {
    const b = req.body && typeof req.body === "object" ? req.body : {};
    const key = process.env.PAYU_CLIENT_ID || b.key;
    const salt = process.env.PAYU_CLIENT_SECRET;
    if (!salt || !b.txnid || !b.hash) return redirect(res, failedUrl);

    // PayU's signature: salt|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key
    const parts = [salt, b.status || "", "", "", "", "", "", b.udf5 || "", b.udf4 || "", b.udf3 || "", b.udf2 || "", b.udf1 || "", b.email || "", b.firstname || "", b.productinfo || "", b.amount || "", b.txnid, key];
    if (b.additionalCharges) parts.unshift(b.additionalCharges);
    if (!safeEqual(sha512(parts.join("|")), b.hash)) { console.warn("PayU callback with a bad signature for", b.txnid); return redirect(res, failedUrl); }

    const orderId = String(b.txnid);
    const status = String(b.status || "").toLowerCase();
    if (status === "pending") return redirect(res, `${site}/#/orders`);

    const db = firebase().firestore();
    const FieldValue = getAdmin().firestore.FieldValue;
    const orderRef = db.collection("orders").doc(orderId);

    let settled = null;   // the order, only when THIS request is the one that settled the payment (so the notices go out once)
    const outcome = await db.runTransaction(async (tx) => {
      settled = null;
      const snap = await tx.get(orderRef);
      if (!snap.exists) return "missing";
      const order = snap.data();
      if (order.payment.status !== "pending") return order.payment.status === "failed" ? "failed" : "paid"; // already handled (safe against repeat posts)

      const now = Date.now();
      const paidOk = status === "success" && order.payment.method === "online" && Math.abs(Number(b.amount) - Number(order.payment.expectedAmount)) < 0.01;
      if (!paidOk) {
        // A failed, mismatched or cancelled payment never confirms the order.
        tx.update(orderRef, {
          "payment.status": "failed", orderStatus: "payment_failed", updatedAt: now,
          statusHistory: FieldValue.arrayUnion({ status: "payment_failed", note: status === "success" ? "Amount mismatch" : "Payment was not completed", at: now, by: "system" }),
        });
        settled = order;
        return "failed";
      }

      const productRefs = [...new Set(order.items.map((it) => it.productId))].map((id) => db.collection("products").doc(id));
      const productSnaps = await Promise.all(productRefs.map((r) => tx.get(r)));
      const products = new Map(productSnaps.filter((s) => s.exists).map((s) => [s.id, s.data()]));
      let stockNote = "";
      for (const it of order.items) {
        const p = products.get(it.productId); if (!p) continue;
        if (it.variantId) {
          const v = (p.variants || []).find((x) => x.variantId === it.variantId);
          if (v) { if ((Number(v.stock) || 0) < it.quantity) stockNote = "Stock ran short, please check inventory."; v.stock = Math.max(0, (Number(v.stock) || 0) - it.quantity); }
        } else {
          if ((Number(p.stock) || 0) < it.quantity) stockNote = "Stock ran short, please check inventory.";
          p.stock = Math.max(0, (Number(p.stock) || 0) - it.quantity);
        }
      }
      for (const ref of productRefs) {
        const p = products.get(ref.id); if (!p) continue;
        tx.update(ref, { stock: p.stock ?? 0, variants: p.variants || [], updatedAt: now });
      }
      tx.update(orderRef, {
        "payment.status": "paid", "payment.transactionId": String(b.mihpayid || b.txnid), "payment.paidAmount": Number(b.amount), "payment.paidAt": now,
        orderStatus: "confirmed", placedAt: now, stockDeducted: true, stockRestored: false, updatedAt: now,
        statusHistory: FieldValue.arrayUnion({ status: "confirmed", note: ["Payment received and verified", stockNote].filter(Boolean).join(". "), at: now, by: "system" }),
      });
      settled = order;
      return "paid-new";
    });

    if (settled && (outcome === "paid-new" || outcome === "failed")) {
      await safely("payment-result", () => outcome === "paid-new"
        ? Promise.all([notifyOrderStatus(db, settled, "confirmed"), notifyAdminsNewOrder(db, settled)])
        : notifyOrderStatus(db, settled, "payment_failed"));
    }
    if (outcome === "paid" || outcome === "paid-new") return redirect(res, `${site}/#/order-details?id=${encodeURIComponent(orderId)}&placed=1`);
    return redirect(res, failedUrl);
  } catch (err) {
    console.error(err);
    return redirect(res, failedUrl);
  }
}

/* ---------------------------- order statuses ----------------------------
   Fulfilment is MANUAL: the admin prepares, ships and tracks every order by hand and moves it along in Admin -> Orders
   (Processing -> Packed -> Shipped -> Out for delivery -> Delivered), adding the courier name, tracking number and link himself.
   Nothing here talks to a print-on-demand or courier service. */
const FINAL_STATUSES = ["delivered", "cancelled", "rejected"];

/* ---------------------------- order cancel / reject / approve ---------------------------- */
const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000;
// "submit_failed" and "submitted_to_qikink" are statuses of old test orders from an earlier version; they are treated like "confirmed" / "processing".
const CUSTOMER_CANCELLABLE = ["pending_admin_approval", "pending_admin_confirmation", "confirmed", "submit_failed", "submitted_to_qikink", "processing"];

// Cancels (or rejects) an order and puts the stock back, once. Customers: only their own order, only within 24 hours of placing it, only before it is packed.
async function cancelOrder(db, orderId, opts) {
  const FieldValue = getAdmin().firestore.FieldValue;
  const ref = db.collection("orders").doc(orderId);
  let flags = {};
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (!s.exists) throw httpError(404, "Order not found.");
    const o = s.data(), now = Date.now();
    if (opts.uid) {
      if (o.userId !== opts.uid) throw httpError(403, "This isn't your order.");
      if (now - (o.placedAt || o.createdAt || 0) > CANCEL_WINDOW_MS) throw httpError(403, "This order can no longer be cancelled. Orders can only be cancelled within 24 hours of placing them.");
      if (!CUSTOMER_CANCELLABLE.includes(o.orderStatus)) throw httpError(409, o.orderStatus === "cancelled" ? "This order is already cancelled." : "This order can no longer be cancelled because it is already on its way.");
    } else if (FINAL_STATUSES.includes(o.orderStatus) || o.orderStatus === "payment_pending" || o.orderStatus === "payment_failed") {
      throw httpError(409, "This order can't be changed any more.");
    }
    const finalStatus = opts.finalStatus || "cancelled";
    const restore = o.stockRestored !== true && o.stockDeducted !== false;
    const refs = restore ? [...new Set(o.items.map((it) => it.productId))].map((id) => db.collection("products").doc(id)) : [];
    const snaps = await Promise.all(refs.map((r) => tx.get(r)));
    const products = new Map(snaps.filter((x) => x.exists).map((x) => [x.id, x.data()]));
    if (restore) {
      for (const it of o.items) {
        const p = products.get(it.productId); if (!p) continue;
        if (it.variantId) { const v = (p.variants || []).find((x) => x.variantId === it.variantId); if (v) v.stock = (Number(v.stock) || 0) + it.quantity; }
        else p.stock = (Number(p.stock) || 0) + it.quantity;
      }
      for (const r of refs) { const p = products.get(r.id); if (p) tx.update(r, { stock: p.stock ?? 0, variants: p.variants || [], updatedAt: now }); }
    }
    const paid = o.payment && o.payment.status === "paid";
    const note = opts.uid ? "Cancelled by customer" + (opts.reason ? ": " + opts.reason : "") : (finalStatus === "rejected" ? "Rejected by admin" : "Cancelled by admin") + (opts.note ? ": " + opts.note : "");
    const upd = {
      orderStatus: finalStatus, cancelledAt: now, cancelledBy: opts.uid ? "customer" : "admin", cancelReason: String(opts.reason || opts.note || "").slice(0, 200),
      stockRestored: true, updatedAt: now,
      statusHistory: FieldValue.arrayUnion({ status: finalStatus, note, at: now, by: opts.uid ? "customer" : "admin" }),
    };
    if (paid) upd["payment.refundStatus"] = "refund_pending";
    tx.update(ref, upd);
    flags = { refundPending: !!paid };
  });
  return flags;
}

async function verifyAdmin(req) {
  const user = await verifyUser(req);
  const snap = await firebase().firestore().collection("admins").doc(user.uid).get();
  if (!snap.exists) throw httpError(403, "Only store admins can do this.");
  return user;
}

async function cancelOrderAction(req, res) {
  const user = await verifyUser(req);
  const b = req.body || {};
  const db = firebase().firestore();
  const orderId = String(b.orderId || "");
  const result = await cancelOrder(db, orderId, { uid: user.uid, reason: String(b.reason || "").slice(0, 100) });
  // The shopper did this themselves, so only the admins hear about it.
  await safely("cancel-admins", () => notifyAdmins(db, {
    id: "adm_cancel_" + orderId, type: "order", title: `Order ${orderId} cancelled`,
    body: "The customer cancelled this order." + (result.refundPending ? " It was paid online, so a refund is due." : ""),
    link: adminOrderLink(orderId), tag: "admin-order-" + orderId, ref: { orderId },
  }));
  res.status(200).json({ ok: true, refundPending: result.refundPending });
}

// The steps the admin moves an order through by hand, in this order. ("confirmed" comes from Approve / a verified payment.)
const ADMIN_STEPS = ["processing", "packed", "shipped", "out_for_delivery", "delivered"];
const STEP_FLOW = ["confirmed", ...ADMIN_STEPS];
const WAITING_FOR_APPROVAL = ["pending_admin_approval", "pending_admin_confirmation"];

async function adminOrderAction(req, res) {
  const admin = await verifyAdmin(req);
  const b = req.body || {};
  const orderId = String(b.orderId || "");
  const db = firebase().firestore();
  const FieldValue = getAdmin().firestore.FieldValue;
  const ref = db.collection("orders").doc(orderId);
  const op = String(b.op || "");

  if (op === "reject" || op === "cancel") {
    const finalStatus = op === "reject" ? "rejected" : "cancelled";
    const note = String(b.note || "").slice(0, 200);
    const out = await cancelOrder(db, orderId, { finalStatus, note });
    await safely("admin-" + op, async () => notifyOrderStatus(db, (await ref.get()).data(), finalStatus, { reason: note }));
    return res.status(200).json({ ok: true, ...out });
  }
  if (op === "approve") {
    // Server-side admin check above. Approving moves a Cash on Delivery order from "waiting for approval" to "confirmed".
    // From there the admin prepares and ships it by hand (nothing is sent to any other service).
    let approved = null;
    await db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      if (!s.exists) throw httpError(404, "Order not found.");
      const o = s.data(), now = Date.now();
      if (!WAITING_FOR_APPROVAL.includes(o.orderStatus)) throw httpError(409, "This order isn't waiting for approval.");
      tx.update(ref, {
        orderStatus: "confirmed", approvedAt: now, approvedBy: admin.uid, updatedAt: now,
        statusHistory: FieldValue.arrayUnion({ status: "confirmed", note: "Approved by admin" + (b.note ? ": " + String(b.note).slice(0, 200) : ""), at: now, by: "admin" }),
      });
      approved = o;
    });
    await safely("admin-approve", () => notifyOrderStatus(db, approved, "confirmed"));
    return res.status(200).json({ ok: true, approved: true });
  }
  if (op === "status") {
    // Processing -> Packed -> Shipped -> Out for delivery -> Delivered. Any later step may be chosen, never an earlier one.
    const status = String(b.status || "");
    if (!ADMIN_STEPS.includes(status)) throw httpError(400, "Choose a valid order status.");
    let moved = null;
    await db.runTransaction(async (tx) => {
      const s = await tx.get(ref);
      if (!s.exists) throw httpError(404, "Order not found.");
      const o = s.data(), now = Date.now();
      if (WAITING_FOR_APPROVAL.includes(o.orderStatus)) throw httpError(409, "Approve this order first.");
      if (FINAL_STATUSES.includes(o.orderStatus) || ["payment_pending", "payment_failed", "returned"].includes(o.orderStatus)) throw httpError(409, "This order can't be changed any more.");
      const at = STEP_FLOW.indexOf(o.orderStatus);   // -1 for the statuses of very old orders: any step is fine then
      if (at > -1 && STEP_FLOW.indexOf(status) <= at) throw httpError(409, "This order has already passed that step.");
      tx.update(ref, {
        orderStatus: status, updatedAt: now,
        statusHistory: FieldValue.arrayUnion({ status, note: String(b.note || "").slice(0, 200), at: now, by: "admin" }),
      });
      moved = o;
    });
    await safely("admin-status", () => notifyOrderStatus(db, moved, status));
    return res.status(200).json({ ok: true, status });
  }
  if (op === "tracking") {
    // Courier name, tracking number and link, typed in by hand. The shopper sees them on their order page and is told once.
    const t = b.tracking && typeof b.tracking === "object" ? b.tracking : {};
    const url = clip(t.trackingUrl, 500);
    if (url && !/^https?:\/\/[^\s]+$/i.test(url)) throw httpError(400, "The tracking link must start with http:// or https://");
    const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "");
    const courier = { name: clip(t.name, 80), trackingNumber: clip(t.trackingNumber, 80), trackingUrl: url, shipmentDate: day(t.shipmentDate), estimatedDelivery: day(t.estimatedDelivery) };
    const snap = await ref.get();
    if (!snap.exists) throw httpError(404, "Order not found.");
    const order = snap.data();
    await ref.update({ courier, updatedAt: Date.now() });
    if (["shipped", "out_for_delivery"].includes(order.orderStatus)) await safely("admin-tracking", () => notifyTracking(db, order, courier));
    return res.status(200).json({ ok: true });
  }
  throw httpError(400, "Unknown order action.");
}

/* ---------------------------- notifications + push (FCM) ----------------------------
   Everything a shopper (or the admin) should hear about becomes a notification document at users/{uid}/notifications/{id}
   (the bell list in the app) and is ALSO pushed to every phone / computer that person turned notifications on for
   (users/{uid}/devices/{id} holds each device's FCM token), through Firebase Cloud Messaging.
   Golden rule: this code may NEVER stop an order, a payment or a reply from working. Every call is wrapped in safely(),
   so a failure is only written to the log. A notification with the same id is never created (or pushed) twice. */
const NOTIFY_LIMIT_MS = 3500;   // a slow notification may delay an order by this long at most (a serverless function is stopped after a short time limit)
const clip = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
const longText = (v, n) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, n);

// Photos inside a conversation. Only pictures uploaded to the sender's own "support/<uid>/" folder in our Firebase Storage are accepted.
const MAX_MESSAGE_PHOTOS = 4;
function messageImages(list, ownerUid) {
  if (list === undefined || list === null || list === "") return [];
  if (!Array.isArray(list)) throw httpError(400, "The photos could not be read. Please add them again.");
  if (list.length > MAX_MESSAGE_PHOTOS) throw httpError(400, `You can send up to ${MAX_MESSAGE_PHOTOS} photos at a time.`);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(String(ownerUid))) throw httpError(400, "Photos can't be added to this conversation.");
  const pattern = new RegExp("^https://firebasestorage\\.googleapis\\.com/v0/b/[A-Za-z0-9._-]+/o/support%2F" + ownerUid + "%2F[A-Za-z0-9._-]+\\?alt=media(&token=[A-Za-z0-9._-]+)?$");
  return list.map((raw) => {
    const url = String(raw == null ? "" : raw).trim();
    if (url.length > 800 || !pattern.test(url)) throw httpError(400, "One of the photos could not be used. Please add it again.");
    return url;
  });
}
// What a list row / notification shows for a message: the words, or "Photo" when only pictures were sent.
const messagePreview = (text, images, n) => clip(text, n) || (images.length > 1 ? `\uD83D\uDCF7 ${images.length} photos` : images.length ? "\uD83D\uDCF7 Photo" : "");
const rupees = (n) => "₹" + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString("en-IN");
const isAlreadyExists = (e) => !!e && (e.code === 6 || e.code === "already-exists" || /ALREADY_EXISTS/.test(String(e.message || "")));
// A notification may only point at a page of this website (a "#/..." address).
const safeLink = (v) => { const s = String(v || "").trim(); return /^#\/[A-Za-z0-9\-_/?=&%.]*$/.test(s) ? s.slice(0, 300) : ""; };
const orderLink = (id) => "#/order-details?id=" + encodeURIComponent(id);
const adminOrderLink = (id) => "#/admin/order-details?id=" + encodeURIComponent(id);

async function safely(label, fn) {
  let timer;
  const work = Promise.resolve().then(fn);
  // On Cloudflare the answer can be sent before a slow notification has finished: keepAlive() asks the platform to let it finish anyway.
  if (typeof keepAlive === "function") { try { keepAlive(work); } catch (e) { /* not important */ } }
  try { return await Promise.race([work, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("took too long")), NOTIFY_LIMIT_MS); })]); }
  catch (err) { console.error("[notify:" + label + "]", err && (err.code || err.message)); return null; }
  finally { clearTimeout(timer); }
}

// Sends one message to a list of devices [{ ref, token }]. Devices that FCM says no longer exist are forgotten.
// It never throws: it returns a report { tried, reached, removed, errors:[{ code, message }] }, so "Send a test" can say exactly what went wrong.
const DEAD_TOKEN = /registration-token-not-registered|invalid-registration-token/;
async function sendPush(devices, m) {
  const report = { tried: 0, reached: 0, removed: 0, errors: [] };
  const list = devices.filter((d) => typeof d.token === "string" && d.token.length > 20);
  if (!list.length) return report;
  report.tried = list.length;
  try {
    const messaging = getAdmin().messaging();
    // Data-only on purpose: the push worker (firebase-messaging-sw.js) draws the notification itself, so it can open the right page.
    const data = { title: clip(m.title, 120), body: clip(m.body, 300), link: String(m.link || ""), type: String(m.type || ""), nid: String(m.nid || ""), tag: String(m.tag || "") };
    for (let i = 0; i < list.length; i += 500) {
      const chunk = list.slice(i, i + 500);
      const res = await messaging.sendEachForMulticast({ tokens: chunk.map((d) => d.token), data, webpush: { headers: { Urgency: "high", TTL: "86400" } } });
      report.reached += res.successCount || 0;
      await Promise.all(res.responses.map((r, k) => {
        if (r.success) return null;
        const code = String((r.error && r.error.code) || ""), message = clip((r.error && r.error.message) || "", 220);
        if (DEAD_TOKEN.test(code || message)) { report.removed += 1; return chunk[k].ref.delete().catch(() => {}); }
        if (report.errors.length < 3 && !report.errors.some((e) => e.code === code && e.message === message)) report.errors.push({ code, message });
        return null;
      }));
    }
  } catch (err) {
    report.errors.push({ code: String((err && err.code) || "push-failed"), message: clip((err && err.message) || err, 220) });
  }
  if (report.errors.length) console.error("[push]", JSON.stringify(report.errors));
  return report;
}

// A phone shows which website a notification comes from (e.g. "sayat.store" or "sayatx.vercel.app"). Each registered device remembers
// the address it was turned on from (the page writes "@address ..." at the start of userAgent). When a person has a device on the main
// address AND an old one from a spare address (vercel.app / pages.dev), only the main one is used, so every message arrives once and
// says sayat.store. If their ONLY devices are from a spare address they are still used - nobody loses notifications.
// Devices with no address written (turned on before this existed) count as main devices.
const MAIN_HOST = "sayat.store";
function deviceHost(d) { const m = /^@([^\s]+)/.exec(String((d && d.userAgent) || "")); return m ? m[1].toLowerCase() : ""; }
function preferMainDevices(list) {
  const spare = (d) => { const h = deviceHost(d); return !!h && h !== MAIN_HOST && h !== "www." + MAIN_HOST && !/^(localhost|127\.0\.0\.1)$/.test(h); };
  const main = list.filter((d) => !spare(d));
  return main.length ? main : list;
}
// Same rule for many people at once: devices come from a group query, so they are sorted per person first.
function preferMainDevicesPerUser(list) {
  const byUser = new Map();
  list.forEach((d) => { const k = d.uid || ""; if (!byUser.has(k)) byUser.set(k, []); byUser.get(k).push(d); });
  return [].concat(...[...byUser.values()].map(preferMainDevices));
}
const deviceOf = (d) => { const x = d.data() || {}; return { ref: d.ref, token: x.token, userAgent: x.userAgent, uid: d.ref.parent && d.ref.parent.parent ? d.ref.parent.parent.id : "" }; };

// Writes the in-app notification (once per n.id) and pushes it. n = { id?, type, title, body, link, push?, tag?, ref? }
async function notifyUser(db, uid, n) {
  if (!uid) return { created: false, sent: 0, push: null };
  const col = db.collection("users").doc(uid).collection("notifications");
  const ref = n.id ? col.doc(String(n.id).slice(0, 150)) : col.doc();
  const doc = { type: n.type || "system", title: clip(n.title, 120), body: clip(n.body, 300), link: safeLink(n.link), read: false, createdAt: Date.now() };
  if (n.ref) doc.ref = n.ref;
  try { await ref.create(doc); } catch (err) { if (isAlreadyExists(err)) return { created: false, sent: 0, push: null }; throw err; }
  let sent = 0, push = null;
  if (n.push !== false) {
    const devs = await db.collection("users").doc(uid).collection("devices").get();
    push = await sendPush(preferMainDevices(devs.docs.map(deviceOf)), { ...doc, nid: ref.id, tag: n.tag });
    sent = push.reached;
  }
  return { created: true, sent, id: ref.id, push };
}
async function notifyAdmins(db, n) {
  const admins = await db.collection("admins").get();
  return Promise.all(admins.docs.map((a) => notifyUser(db, a.id, n).catch((err) => { console.error("[notify:admin]", err && (err.code || err.message)); return null; })));
}

// What the shopper hears at each step of an order. The third value says whether it is also pushed to the phone
// (Processing / Packed only go to the bell list: too many pushes annoy people).
const ORDER_NOTES = {
  pending_admin_approval: (id) => ["Order placed", `We've received order ${id}. We'll confirm it shortly.`, true],
  confirmed: (id) => ["Order confirmed", `Order ${id} is confirmed. We're getting it ready for you.`, true],
  processing: (id) => ["Getting your order ready", `Order ${id} is being prepared.`, false],
  packed: (id) => ["Order packed", `Order ${id} is packed and will ship soon.`, false],
  shipped: (id) => ["Order shipped", `Order ${id} is on its way to you.`, true],
  out_for_delivery: (id) => ["Out for delivery", `Order ${id} will reach you today.`, true],
  delivered: (id) => ["Order delivered", `Order ${id} has been delivered. Loved it? Tell us in a review.`, true],
  cancelled: (id) => ["Order cancelled", `Order ${id} was cancelled.`, true],
  rejected: (id) => ["Order not accepted", `We couldn't accept order ${id}.`, true],
  payment_failed: (id) => ["Payment not completed", `We couldn't confirm the payment for order ${id}. You can try again.`, false],
};
async function notifyOrderStatus(db, order, status, extra) {
  const make = ORDER_NOTES[status];
  if (!make || !order || !order.userId) return null;
  const [title, body, push] = make(order.orderId);
  const why = extra && extra.reason ? ` Reason: ${clip(extra.reason, 120)}` : "";
  return notifyUser(db, order.userId, { id: `ord_${order.orderId}_${status}`, type: "order", title, body: body + why, link: orderLink(order.orderId), push, tag: "order-" + order.orderId, ref: { orderId: order.orderId } });
}
async function notifyAdminsNewOrder(db, order) {
  const qty = (order.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0);
  const how = order.payment && order.payment.method === "cod" ? "Cash on Delivery" : "Paid online";
  const who = clip(order.shippingAddressSnapshot && order.shippingAddressSnapshot.fullName, 40);
  return notifyAdmins(db, {
    id: "adm_ord_" + order.orderId, type: "order", title: `New order ${order.orderId}`,
    body: [rupees(order.pricing && order.pricing.total), how, `${qty} item${qty === 1 ? "" : "s"}`, who].filter(Boolean).join(" · "),
    link: adminOrderLink(order.orderId), tag: "admin-order-" + order.orderId, ref: { orderId: order.orderId },
  });
}

// The admin adds (or changes) the courier name / tracking number: the shopper is told once for each distinct set of details.
async function notifyTracking(db, order, courier) {
  if (!order || !order.userId || !courier || !(courier.trackingNumber || courier.trackingUrl)) return null;
  const key = crypto.createHash("sha1").update([courier.name, courier.trackingNumber, courier.trackingUrl].join("|")).digest("hex").slice(0, 10);
  const body = [clip(courier.name, 40), courier.trackingNumber ? "Tracking no. " + clip(courier.trackingNumber, 40) : ""].filter(Boolean).join(" · ") || "Tap to follow your parcel.";
  return notifyUser(db, order.userId, { id: `trk_${order.orderId}_${key}`, type: "order", title: "Tracking details added", body, link: orderLink(order.orderId), tag: "order-" + order.orderId, ref: { orderId: order.orderId } });
}

// A simple "no more than `max` per window" counter per person, kept at rate/{uid} (closed to browsers by the rules).
async function throttle(db, uid, key, max, windowMs, message) {
  const ref = db.collection("rate").doc(uid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref), now = Date.now(), d = snap.exists ? snap.data() : {};
    const recent = (Array.isArray(d[key]) ? d[key] : []).filter((t) => now - t < windowMs);
    if (recent.length >= max) throw httpError(429, message || "You're doing that too quickly. Please wait a little and try again.");
    recent.push(now);
    tx.set(ref, { ...d, [key]: recent.slice(-max) });
  });
}

/* ---------------------------- action: support messages ---------------------------- */
// A shopper starts a conversation (subject + message) or adds to one of their own. The admins are told straight away.
async function supportSend(req, res) {
  const user = await verifyUser(req);
  const b = req.body || {};
  const db = firebase().firestore();
  const FieldValue = getAdmin().firestore.FieldValue;
  const text = longText(b.text, 2000);
  const images = messageImages(b.images, user.uid);
  if (text.length < 2 && !images.length) throw httpError(400, "Please write your message or add a photo.");
  const now = Date.now();
  const profile = (await db.collection("users").doc(user.uid).get()).data() || {};
  const name = clip(profile.fullName || user.name || String(user.email || "").split("@")[0] || "Customer", 80);
  let ticketId = clip(b.ticketId, 60), subject = "";
  if (!ticketId) {
    subject = clip(b.subject, 120);
    if (subject.length < 3) throw httpError(400, "Please add a short subject.");
    await throttle(db, user.uid, "ticket", 5, 3600000, "You've sent several messages in the last hour. Please wait a little, we'll reply here.");
    let orderId = "";
    if (b.orderId) { const os = await db.collection("orders").doc(String(b.orderId)).get(); if (os.exists && os.data().userId === user.uid) orderId = os.id; }
    const tref = db.collection("tickets").doc(), mref = tref.collection("messages").doc();
    const batch = db.batch();
    batch.set(tref, {
      userId: user.uid, userName: name, userEmail: clip(profile.email || user.email, 120), userPhone: clip(profile.phone, 20), subject, orderId,
      status: "open", lastMessage: messagePreview(text, images, 140), lastBy: "customer", lastAt: now, createdAt: now, updatedAt: now,
      customerUnread: false, adminUnread: true, messageCount: 1,
    });
    batch.set(mref, { userId: user.uid, by: "customer", byName: name, text, ...(images.length ? { images } : {}), at: now });
    await batch.commit();
    ticketId = tref.id;
  } else {
    await throttle(db, user.uid, "msg", 30, 3600000);
    const tref = db.collection("tickets").doc(ticketId), mref = tref.collection("messages").doc();
    await db.runTransaction(async (tx) => {
      const s = await tx.get(tref);
      if (!s.exists || s.data().userId !== user.uid) throw httpError(404, "We couldn't find that conversation.");
      const t = s.data(); subject = t.subject || "";
      if ((t.messageCount || 0) >= 200) throw httpError(409, "This conversation is full. Please start a new message.");
      tx.update(tref, { status: "open", lastMessage: messagePreview(text, images, 140), lastBy: "customer", lastAt: now, updatedAt: now, adminUnread: true, customerUnread: false, messageCount: FieldValue.increment(1) });
      tx.set(mref, { userId: user.uid, by: "customer", byName: name, text, ...(images.length ? { images } : {}), at: now });
    });
  }
  await safely("support-admins", () => notifyAdmins(db, {
    id: `adm_msg_${ticketId}_${now}`, type: "message", title: `New message from ${name}`, body: `${subject}: ${messagePreview(text, images, 120)}`,
    link: "#/admin/messages?id=" + ticketId, tag: "ticket-" + ticketId, ref: { ticketId },
  }));
  res.status(200).json({ ok: true, ticketId });
}

// The admin answers, marks a conversation resolved, or reopens it. The shopper is told on the bell and on their phone.
async function adminSupportAction(req, res) {
  await verifyAdmin(req);
  const b = req.body || {};
  const op = String(b.op || "");
  const db = firebase().firestore();
  const FieldValue = getAdmin().firestore.FieldValue;
  const ticketId = clip(b.ticketId, 60);
  if (!ticketId) throw httpError(400, "Choose a conversation.");
  const tref = db.collection("tickets").doc(ticketId);
  const snap = await tref.get();
  if (!snap.exists) throw httpError(404, "We couldn't find that conversation.");
  const t = snap.data(), now = Date.now();
  const storeName = clip(((await db.collection("settings").doc("store").get()).data() || {}).storeName, 40) || "SayatX";
  if (op === "reply") {
    const text = longText(b.text, 2000);
    const images = messageImages(b.images, t.userId);
    if (!text && !images.length) throw httpError(400, "Please write your reply or add a photo.");
    const mref = tref.collection("messages").doc();
    const batch = db.batch();
    batch.update(tref, { status: "replied", lastMessage: messagePreview(text, images, 140), lastBy: "admin", lastAt: now, updatedAt: now, customerUnread: true, adminUnread: false, messageCount: FieldValue.increment(1) });
    batch.set(mref, { userId: t.userId, by: "admin", byName: storeName + " Support", text, ...(images.length ? { images } : {}), at: now });
    await batch.commit();
    await safely("support-reply", () => notifyUser(db, t.userId, {
      id: `msg_${ticketId}_${now}`, type: "message", title: `Reply from ${storeName}`, body: `${t.subject}: ${messagePreview(text, images, 140)}`,
      link: "#/messages/" + ticketId, tag: "ticket-" + ticketId, ref: { ticketId },
    }));
    return res.status(200).json({ ok: true });
  }
  if (op === "resolve") {
    // With a text ("Send & resolve") the reply and the closing are ONE update and ONE notification that carries the reply.
    const reply = longText(b.text, 2000);
    const replyImages = messageImages(b.images, t.userId);
    const hasReply = !!reply || replyImages.length > 0;
    const batch = db.batch();
    const upd = { status: "resolved", updatedAt: now, adminUnread: false, customerUnread: true, messageCount: FieldValue.increment(hasReply ? 2 : 1) };
    if (hasReply) {
      Object.assign(upd, { lastMessage: messagePreview(reply, replyImages, 140), lastBy: "admin", lastAt: now });
      batch.set(tref.collection("messages").doc(), { userId: t.userId, by: "admin", byName: storeName + " Support", text: reply, ...(replyImages.length ? { images: replyImages } : {}), at: now });
    }
    batch.update(tref, upd);
    batch.set(tref.collection("messages").doc(), { userId: t.userId, by: "system", byName: storeName, text: "Marked as resolved", at: now + 1 });
    await batch.commit();
    await safely("support-resolved", () => notifyUser(db, t.userId, hasReply
      ? { id: `msg_${ticketId}_${now}`, type: "message", title: `Reply from ${storeName}`, body: `${t.subject}: ${messagePreview(reply, replyImages, 140)}`, link: "#/messages/" + ticketId, tag: "ticket-" + ticketId, ref: { ticketId } }
      : { id: `res_${ticketId}_${now}`, type: "message", title: "Your message was resolved", body: `"${clip(t.subject, 80)}" is marked resolved. Reply there if you still need help.`, link: "#/messages/" + ticketId, tag: "ticket-" + ticketId, ref: { ticketId } }));
    return res.status(200).json({ ok: true });
  }
  if (op === "reopen") {
    await tref.update({ status: "open", updatedAt: now });
    return res.status(200).json({ ok: true });
  }
  throw httpError(400, "Unknown message action.");
}

/* ---------------------------- action: admin sends a message / offer ---------------------------- */
async function adminNotifyAction(req, res) {
  await verifyAdmin(req);
  const b = req.body || {};
  const title = clip(b.title, 80), body = clip(b.body, 240), link = safeLink(b.link);
  if (title.length < 2 || body.length < 2) throw httpError(400, "Please write a title and a message.");
  const db = firebase().firestore();
  if (b.target === "user") {
    const uid = clip(b.userId, 128);
    if (!uid) throw httpError(400, "Choose a customer.");
    const u = await db.collection("users").doc(uid).get();
    if (!u.exists) throw httpError(404, "That customer wasn't found.");
    const r = await notifyUser(db, uid, { type: "message", title, body, link, tag: "note-" + Date.now() });
    return res.status(200).json({ ok: true, recipients: 1, pushed: r.sent, devices: r.push ? r.push.tried : 0, error: r.push && r.push.errors[0] ? r.push.errors[0] : null });
  }
  if (b.target !== "all") throw httpError(400, "Choose who should get this message.");
  // Everyone except admins and shoppers who switched "Offers" off. One write per shopper, one push call per 500 devices.
  const MAX = 1500;
  const [users, prefs, devices, admins] = await Promise.all([
    db.collection("users").limit(MAX + 1).get(), db.collectionGroup("prefs").get(), db.collectionGroup("devices").get(), db.collection("admins").get(),
  ]);
  const skip = new Set(admins.docs.map((a) => a.id));
  prefs.docs.forEach((p) => { if (p.id === "notifications" && (p.data() || {}).offers === false) skip.add(p.ref.parent.parent.id); });
  const all = users.docs.map((u) => u.id).filter((id) => !skip.has(id));
  const truncated = all.length > MAX, recipients = all.slice(0, MAX);
  const stamp = Date.now(), nid = "offer_" + stamp;
  const doc = { type: "offer", title, body, link, read: false, createdAt: stamp };
  for (let i = 0; i < recipients.length; i += 400) {
    const batch = db.batch();
    recipients.slice(i, i + 400).forEach((uid) => batch.set(db.collection("users").doc(uid).collection("notifications").doc(nid), doc));
    await batch.commit();
  }
  const want = new Set(recipients);
  const targets = preferMainDevicesPerUser(devices.docs.filter((d) => want.has(d.ref.parent.parent.id)).map(deviceOf));
  const report = await safely("offer-push", () => sendPush(targets, { ...doc, nid, tag: "offer" }));
  res.status(200).json({ ok: true, recipients: recipients.length, pushed: report ? report.reached : 0, devices: report ? report.tried : 0, error: report && report.errors[0] ? report.errors[0] : null, truncated });
}

// "Send me a test": proves the whole chain (bell list + push to this person's devices) works, and says exactly where it stops.
//   devices = phones / computers registered for this account, sent = how many Google accepted, error = the first reason it was refused.
async function notifyTest(req, res) {
  const user = await verifyUser(req);
  const db = firebase().firestore();
  await throttle(db, user.uid, "test", 8, 600000, "Please wait a few minutes before sending another test.");
  const r = await notifyUser(db, user.uid, { type: "system", title: "Notifications are on", body: "This is a test. You'll get order updates and replies here.", link: "#/notifications", tag: "test" });
  const p = r.push || { tried: 0, reached: 0, removed: 0, errors: [] };
  res.status(200).json({ ok: true, devices: p.tried, sent: p.reached, removed: p.removed, error: p.errors[0] || null });
}

/* ---------------------------- action: review ---------------------------- */
async function addReview(req, res) {
  const user = await verifyUser(req);
  const b = req.body || {};
  const rating = Number(b.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, "Please choose a star rating.");
  const text = String(b.text || "").trim().slice(0, 2000);
  const title = String(b.title || "").trim().slice(0, 120);
  const images = (Array.isArray(b.images) ? b.images : []).slice(0, 3).filter((u) => typeof u === "string" && u.startsWith("https://firebasestorage.googleapis.com/"));

  const db = firebase().firestore();
  const orderSnap = await db.collection("orders").doc(String(b.orderId || "-")).get();
  const order = orderSnap.exists ? orderSnap.data() : null;
  if (!order || order.userId !== user.uid || order.orderStatus !== "delivered" || !(order.items || []).some((it) => it.productId === b.productId)) {
    throw httpError(403, "You can review a product once your order has been delivered.");
  }
  const dup = await db.collection("reviews").where("userId", "==", user.uid).where("productId", "==", b.productId).where("orderId", "==", b.orderId).limit(1).get();
  if (!dup.empty) throw httpError(409, "You've already reviewed this product.");

  const profile = await db.collection("users").doc(user.uid).get();
  const userName = (profile.exists && profile.data().fullName) || user.name || (user.email || "").split("@")[0] || "Shopper";
  const review = {
    productId: String(b.productId), userId: user.uid, userName, orderId: String(b.orderId), variantId: b.variantId || null,
    rating, title, text, images, verifiedPurchase: true, visible: true, createdAt: Date.now(),
  };
  const ref = await db.collection("reviews").add(review);

  const all = await db.collection("reviews").where("productId", "==", review.productId).where("visible", "==", true).get();
  const ratings = all.docs.map((d) => Number(d.data().rating) || 0);
  const summary = { average: Math.round((ratings.reduce((s, r) => s + r, 0) / (ratings.length || 1)) * 100) / 100, count: ratings.length };
  // The review is already saved. If the product has since been removed from the shop there is simply no rating to update.
  try { await db.collection("products").doc(review.productId).update({ rating: summary }); } catch (e) { /* product no longer exists */ }
  res.status(200).json({ review: { id: ref.id, ...review }, rating: summary });
}

/* ---------------------------- search-engine pages ----------------------------
   Google can't read "#/product?id=..." addresses, so every published product also has a normal address:
       /p/<product-name>-<id>      a ready-made page with title, description, price, photos and structured data
       /sitemap.xml                a list of all those addresses (submit it in Search Console)
       /robots.txt                 points Google at the sitemap
   vercel.json rewrites these three paths to this function. People who open /p/... land on the normal shop page. */
const seoEsc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const seoSlug = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "") || "product";
const ldJson = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
const plainText = (t, n) => String(t || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim().slice(0, n);

let shellCache = { html: "", at: 0 };
async function loadShell(req) {
  if (shellCache.html && Date.now() - shellCache.at < 60000) return shellCache.html;
  const r = await fetch(siteOrigin(req) + "/index.html");
  if (!r.ok) throw httpError(502, "Couldn't load the page template.");
  shellCache = { html: await r.text(), at: Date.now() };
  return shellCache.html;
}
function sendHtml(res, status, html, cache) {
  res.statusCode = status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (cache) res.setHeader("Cache-Control", cache);
  res.end(html);
}
function seoNotFound(res) {
  sendHtml(res, 404, '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Product not found</title><p style="font-family:sans-serif;padding:2rem">This product isn\'t available any more. <a href="/">Go to the shop</a></p>');
}

async function seoProduct(req, res, slugParam) {
  const id = String(slugParam || "").split("-").pop();
  if (!/^[A-Za-z0-9_]{3,80}$/.test(id)) return seoNotFound(res);
  const db = firebase().firestore();
  const snap = await db.collection("products").doc(id).get();
  const p = snap.exists ? snap.data() : null;
  if (!p || p.status !== "published") return seoNotFound(res);

  const origin = siteOrigin(req);
  const canonicalSlug = `${seoSlug(p.name)}-${id}`;
  if (String(slugParam) !== canonicalSlug) { res.statusCode = 301; res.setHeader("Location", `${origin}/p/${canonicalSlug}`); return res.end(); }

  const settings = (await db.collection("settings").doc("store").get()).data() || {};
  const storeName = settings.storeName || "Online store";
  const variants = p.hasVariants && Array.isArray(p.variants) ? p.variants : [];
  const prices = (variants.length ? variants.map((v) => Number(v.price) || 0) : [Number(p.price) || 0]).filter((x) => x > 0);
  const low = prices.length ? Math.min(...prices) : 0, high = prices.length ? Math.max(...prices) : 0;
  const stock = variants.length ? variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0) : Number(p.stock) || 0;
  const images = [...new Set([...(p.images || []).map((i) => i && i.url), ...variants.flatMap((v) => v.images || [])].filter((u) => typeof u === "string" && /^https?:\/\//.test(u)))].slice(0, 8);
  const desc = plainText(p.shortDescription || p.description, 300) || `${p.name} from ${storeName}. Fast delivery and secure online payment.`;
  const title = `${p.name} – ${storeName}`.slice(0, 70);
  const url = `${origin}/p/${canonicalSlug}`;
  const availability = stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const offers = low !== high
    ? { "@type": "AggregateOffer", lowPrice: low, highPrice: high, priceCurrency: "INR", offerCount: variants.length, availability, url }
    : { "@type": "Offer", price: low, priceCurrency: "INR", availability, url, itemCondition: "https://schema.org/NewCondition" };
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: desc, sku: String(p.sku || p.productCode || id), url, offers };
  if (images.length) ld.image = images;
  if (p.brand) ld.brand = { "@type": "Brand", name: p.brand };
  if (p.rating && Number(p.rating.count) > 0) ld.aggregateRating = { "@type": "AggregateRating", ratingValue: Number(p.rating.average) || 0, reviewCount: Number(p.rating.count) };

  const head = [
    '<base href="/">',
    `<link rel="canonical" href="${seoEsc(url)}">`,
    '<meta property="og:type" content="product">',
    `<meta property="og:site_name" content="${seoEsc(storeName)}">`,
    `<meta property="og:title" content="${seoEsc(title)}">`,
    `<meta property="og:description" content="${seoEsc(desc)}">`,
    `<meta property="og:url" content="${seoEsc(url)}">`,
    images[0] ? `<meta property="og:image" content="${seoEsc(images[0])}">` : "",
    `<meta name="twitter:card" content="${images[0] ? "summary_large_image" : "summary"}">`,
    `<meta property="product:price:amount" content="${low}">`, '<meta property="product:price:currency" content="INR">',
    `<script type="application/ld+json">${ldJson(ld)}</script>`,
    // People land on the normal shop page for this product; search engines read the page content below.
    `<script>try{history.replaceState(null,"","/#/product?id=${id}")}catch(e){}</script>`,
  ].filter(Boolean).join("\n");

  const content = `<main class="page" id="app" tabindex="-1"><article class="container" style="padding:1.5rem 0"><h1>${seoEsc(p.name)}</h1>` +
    (images[0] ? `<img src="${seoEsc(images[0])}" alt="${seoEsc(p.name)}" width="400" height="400" style="max-width:100%;height:auto">` : "") +
    `<p><strong>&#8377;${low}</strong>${low !== high ? " onwards" : ""}${stock > 0 ? " &middot; In stock" : " &middot; Out of stock"}</p><p>${seoEsc(desc)}</p><p><a href="/#/products">See all products</a></p></article></main>`;

  let html = await loadShell(req);
  html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${seoEsc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${seoEsc(desc)}">`)
    .replace("<head>", () => "<head>\n" + head)
    .replace(/<main class="page" id="app"[^>]*><\/main>/, () => content);
  sendHtml(res, 200, html, "public, s-maxage=300, stale-while-revalidate=86400");
}

async function seoSitemap(req, res) {
  const origin = siteOrigin(req);
  const snap = await firebase().firestore().collection("products").where("status", "==", "published").get();
  const urls = [`<url><loc>${seoEsc(origin)}/</loc></url>`];
  snap.docs.forEach((d) => {
    const p = d.data();
    const last = Number(p.updatedAt) ? `<lastmod>${new Date(Number(p.updatedAt)).toISOString()}</lastmod>` : "";
    urls.push(`<url><loc>${seoEsc(origin)}/p/${seoEsc(seoSlug(p.name))}-${seoEsc(d.id)}</loc>${last}</url>`);
  });
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=86400");
  res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
}

function seoRobots(req, res) {
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600");
  res.end(`User-agent: *\nAllow: /\nDisallow: /api\n\nSitemap: ${siteOrigin(req)}/sitemap.xml\n`);
}

/* ---------------------------- the one entry point ---------------------------- */
return async (req, res) => {
  try {
    if (req.method === "GET") {
      const q = new URL(req.url || "/", "http://x").searchParams, seo = q.get("seo");
      if (seo === "product") return await seoProduct(req, res, q.get("slug"));
      if (seo === "sitemap") return await seoSitemap(req, res);
      if (seo === "robots") return seoRobots(req, res);
      return await payuStatus(req, res);
    }
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
    const b = req.body && typeof req.body === "object" ? req.body : {};
    if (b.txnid && b.hash && !b.action) return await payuCallback(req, res);   // PayU's own result post
    if (b.action === "payu-create") return await payuCreate(req, res);
    if (b.action === "review") return await addReview(req, res);
    if (b.action === "coupon-check") return await couponCheck(req, res);
    if (b.action === "cancel-order") return await cancelOrderAction(req, res);
    if (b.action === "admin-order") return await adminOrderAction(req, res);
    if (b.action === "support-send") return await supportSend(req, res);
    if (b.action === "admin-support") return await adminSupportAction(req, res);
    if (b.action === "admin-notify") return await adminNotifyAction(req, res);
    if (b.action === "notify-test") return await notifyTest(req, res);
    throw httpError(400, "Unknown request.");
  } catch (err) {
    sendError(res, err);
  }
};

}

/* ==========================================================================
   PART B — STOREFRONT + ADMIN PANEL (runs in the browser only)
   Firebase is loaded from Google's CDN right below; there is no build step.
   ========================================================================== */
async function startClient() {
  // Firebase is loaded from Google's CDN. If that (or its start-up) fails, the page still opens and
  // shows the exact reason in the banner instead of dying silently.
  let FIREBASE_ERROR = "";
  const firebaseMissing = () => { throw new Error("Firebase isn't available: " + (FIREBASE_ERROR || "it was not loaded.")); };
  let initializeApp = firebaseMissing,
    initializeAuth = firebaseMissing, indexedDBLocalPersistence = null, browserLocalPersistence = null, browserPopupRedirectResolver = null, onAuthStateChanged = firebaseMissing, signInWithEmailAndPassword = firebaseMissing,
    createUserWithEmailAndPassword = firebaseMissing, fbSignOut = firebaseMissing, GoogleAuthProvider = firebaseMissing,
    signInWithPopup = firebaseMissing, sendPasswordResetEmail = firebaseMissing, updateProfile = firebaseMissing,
    updatePassword = firebaseMissing, reauthenticateWithCredential = firebaseMissing, EmailAuthProvider = {},
    initializeFirestore = firebaseMissing, persistentLocalCache = null, persistentMultipleTabManager = null, collection = firebaseMissing, doc = firebaseMissing, getDoc = firebaseMissing,
    getDocs = firebaseMissing, setDoc = firebaseMissing, updateDoc = firebaseMissing, deleteDoc = firebaseMissing,
    onSnapshot = firebaseMissing, query = firebaseMissing, where = firebaseMissing, arrayUnion = firebaseMissing,
    orderBy = firebaseMissing, limit = firebaseMissing, writeBatch = firebaseMissing,
    getStorage = firebaseMissing, storageRef = firebaseMissing, uploadBytes = firebaseMissing, uploadBytesResumable = firebaseMissing, getDownloadURL = firebaseMissing;
  // The download starts right now but is NOT awaited here: the page draws its first screen (from the copy saved on the
  // device, or a skeleton) while Firebase arrives. Backend.start() waits for it before the first Firebase call.
  const fbBase = "https://www.gstatic.com/firebasejs/10.14.1/";
  // Storage (image uploads) is big and only needed in the admin panel / design uploads, so it loads later, on demand.
  const firebaseLoaded = Promise.all([
    import(fbBase + "firebase-app.js"), import(fbBase + "firebase-auth.js"), import(fbBase + "firebase-firestore.js"),
  ]).then(([appM, authM, fsM]) => {
    ({ initializeApp } = appM);
    ({ initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut: fbSignOut,
       GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail, updateProfile, updatePassword,
       reauthenticateWithCredential, EmailAuthProvider } = authM);
    ({ initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, query, where, orderBy, limit, writeBatch, arrayUnion } = fsM);
  }).catch((err) => {
    console.error("Could not load Firebase:", err);
    FIREBASE_ERROR = "could not download Firebase from Google (" + ((err && err.message) || err) + ")";
  });

/* ==========================================================================
   1. CONFIG & CONSTANTS
   ========================================================================== */

const STORE_NAME = "SayatX";
const CURRENCY = "₹";

// ---- Pricing rules ----
// No automatic bulk discount and no COD advance. Discounts come only from a product coupon the shopper types in at checkout.
// Cash on Delivery: each product sets a COD fee PER UNIT (product form). Fee x quantity is added to the amount paid at delivery.
// A product with no fee set is charged nothing. Everything is recalculated on the server from Firestore before an order is saved.

// Only things that are fine to live on the shopper's device:
const LS_KEYS = {
  cart: "ys_cart_v1",
  wishlist: "ys_wishlist_v1",
  recentlyViewed: "ys_recently_viewed_v1",
  recentSearches: "ys_recent_searches_v1",
};

/* ==========================================================================
   2. UTILITIES
   ========================================================================== */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function formatMoney(amount) {
  const n = Math.round((Number(amount) || 0) * 100) / 100;
  const isWhole = Number.isInteger(n);
  return CURRENCY + n.toLocaleString("en-IN", {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value, opts) {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", opts || { day: "numeric", month: "short", year: "numeric" });
}

function formatDateTime(value) {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function debounce(fn, wait = 250) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

function genId(prefix) {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function slugify(str) {
  return String(str || "")
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function writeLS(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full/disabled — degrade silently */ }
}

// ---- Toast ----
function toast(message, tone = "default", timeout = 3200) {
  const region = $("#toastRegion");
  if (!region) return;
  const el = document.createElement("div");
  el.className = "toast" + (tone === "error" ? " toast--error" : tone === "success" ? " toast--success" : "");
  el.setAttribute("role", tone === "error" ? "alert" : "status");
  el.textContent = message;
  region.appendChild(el);
  setTimeout(() => el.remove(), timeout);
}

// ---- Dialogs (native <dialog>): generic open/close wiring ----
function openDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
}
function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
}
function wireDialogDismiss(root = document) {
  $$("[data-dialog-close]", root).forEach((btn) => {
    if (btn.dataset.wired) return;
    btn.dataset.wired = "1";
    btn.addEventListener("click", () => closeDialog(btn.closest("dialog")));
  });
  $$("dialog", root).forEach((dlg) => {
    if (dlg.dataset.wiredBackdrop) return;
    dlg.dataset.wiredBackdrop = "1";
    dlg.addEventListener("click", (e) => { if (e.target === dlg) closeDialog(dlg); });
  });
}

// ---- Bottom sheet (filters) open/close, shared pattern ----
function openSheet(sheet, backdrop) {
  if (!sheet) return;
  if (backdrop) backdrop.hidden = false;
  sheet.dataset.open = "true";
  sheet.querySelector("input, select, button, [tabindex]")?.focus({ preventScroll: true });
  document.body.style.overflow = "hidden";
}
function closeSheet(sheet, backdrop) {
  if (!sheet) return;
  sheet.dataset.open = "false";
  if (backdrop) backdrop.hidden = true;
  document.body.style.overflow = "";
}

/* ==========================================================================
   3. PRICING ENGINE
   - Subtotal = sum of (price x quantity).
   - Coupon discount: only on the line of the product the coupon belongs to (the server decides it; the browser just shows it).
   - Cash on Delivery: nothing is paid online. Each product's COD fee per unit x quantity is added, and the shopper pays the
     whole amount at delivery. COD is blocked if any item doesn't support it.
   All figures come from this one function so every screen agrees; the server uses the same rules.
   ========================================================================== */

function lineTotal(item) { return item.unitPrice * item.quantity; }
function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
function codBlockedItems(items) { return items.filter((it) => !it.codAvailable); }

function calculateShipping(items, subtotalAfterDiscount, settings) {
  const s = settings || {};
  const allFreeShipping = items.length > 0 && items.every((it) => it.freeShipping);
  const threshold = Number(s.freeShippingThreshold);
  const overThreshold = threshold > 0 && subtotalAfterDiscount >= threshold;
  if (allFreeShipping || overThreshold) return 0;
  // Only items that explicitly set their own shippingCharge opt out of the site default.
  const explicitCharges = items
    .filter((it) => !it.freeShipping && it.shippingCharge !== undefined && it.shippingCharge !== null && it.shippingCharge !== "")
    .map((it) => Number(it.shippingCharge) || 0);
  if (explicitCharges.length) return round2(Math.max(...explicitCharges));
  return round2(Number(s.defaultShippingCharge) || 0);
}

// items: { unitPrice, quantity, codAvailable, codHandlingFee, couponDiscount, freeShipping, shippingCharge }
function calculateOrderPricing(items, paymentMethod, settings) {
  const subtotal = round2(items.reduce((sum, it) => sum + lineTotal(it), 0));
  const discount = round2(items.reduce((sum, it) => sum + (Number(it.couponDiscount) || 0), 0));
  const afterDiscount = round2(subtotal - discount);
  const shipping = calculateShipping(items, afterDiscount, settings);
  const isCod = paymentMethod === "cod";
  const blocked = codBlockedItems(items);
  const codFee = isCod ? round2(items.reduce((sum, it) => sum + Math.max(0, Number(it.codHandlingFee) || 0) * it.quantity, 0)) : 0;
  // A flat saving the owner sets in Admin -> Settings for paying online. Never for Cash on Delivery, never below Rs 1 in total.
  const wanted = Math.max(0, Number((settings || {}).prepaidDiscount) || 0);
  const prepaidDiscount = isCod ? 0 : round2(Math.min(wanted, Math.max(0, afterDiscount + shipping - 1)));
  const total = round2(afterDiscount - prepaidDiscount + shipping + codFee);
  return {
    subtotal, discount, prepaidDiscount, shipping, codFee, total, paymentMethod,
    codBlocked: blocked, codBlockedNames: blocked.map((b) => b.productName || b.name),
    payNow: isCod ? 0 : total, codRemaining: isCod ? total : 0,
  };
}

// Orders saved before this upgrade (pricing.v missing) kept the COD fee outside "total" and had an online advance. Keep them readable.
function orderTotalOf(o) { return o.pricing.v >= 2 ? o.pricing.total : round2(o.pricing.total + (Number(o.pricing.codFee) || 0)); }
function orderDueAtDelivery(o) {
  if (!o.payment || o.payment.method !== "cod") return 0;
  return o.pricing.v >= 2 ? o.pricing.total : round2(o.pricing.total - (Number(o.pricing.codAdvance) || 0));
}
// Customers may cancel within 24 hours of placing the order, and only before it is packed.
const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000;
// "submit_failed" and "submitted_to_qikink" only exist on old test orders from an earlier version; they behave like "confirmed" / "processing".
const CUSTOMER_CANCELLABLE = ["pending_admin_approval", "pending_admin_confirmation", "confirmed", "submit_failed", "submitted_to_qikink", "processing"];
function cancelDeadlineOf(o) { return (o.placedAt || o.createdAt || 0) + CANCEL_WINDOW_MS; }
function canCustomerCancel(o) { return CUSTOMER_CANCELLABLE.includes(o.orderStatus) && Date.now() < cancelDeadlineOf(o); }

/* ==========================================================================
   4. FIREBASE + DATA LAYER
   The pages call DB.* synchronously. Behind that, Firestore listeners keep an
   in-memory cache fresh in real time, and every write goes to Firestore at
   once (a failed write shows an error and the cache snaps back to the truth).
   ========================================================================== */
// Find the config even if it was pasted under another name (Firebase's own console calls it "firebaseConfig").
// config.js (loaded before this file) is where the keys should live, so replacing app.js never wipes them.
const EXTERNAL_CONFIG = (typeof window !== "undefined" && window.STORE_CONFIG) || {};
const configFilled = (c) => !!c && !!c.apiKey && !!c.projectId && !!c.appId && !Object.values(c).some((v) => /^PASTE_/.test(String(v)));
const configCandidates = [EXTERNAL_CONFIG.firebase, typeof FIREBASE_CONFIG !== "undefined" ? FIREBASE_CONFIG : null, typeof firebaseConfig !== "undefined" ? firebaseConfig : null].filter(Boolean);
const FB_CONFIG = configCandidates.find(configFilled) || configCandidates[0] || null;
const PAYU_KEY = [EXTERNAL_CONFIG.payuClientId, typeof PAYU_CLIENT_ID !== "undefined" ? PAYU_CLIENT_ID : ""].find((v) => v && !/^PASTE_/.test(String(v))) || "";
const CONFIG_MISSING = !FB_CONFIG;
const CONFIG_FILLED = !CONFIG_MISSING && !!FB_CONFIG.apiKey && !!FB_CONFIG.projectId && !!FB_CONFIG.appId
  && !Object.values(FB_CONFIG).some((v) => /^PASTE_/.test(String(v)));
let fbApp, fbAuth, fbDb, fbStorage;
let FIREBASE_READY = false;
// Waits for the Firebase download, then connects. Safe to call more than once.
let firebaseInit = null;
function initFirebase() {
  if (firebaseInit) return firebaseInit;
  firebaseInit = (async () => {
    await firebaseLoaded;
    if (!FIREBASE_ERROR && CONFIG_FILLED) {
      try {
        fbApp = initializeApp(FB_CONFIG);
        // No popup resolver at start-up: with it Firebase first loads a hidden Google page before it can say who is signed in.
        fbAuth = initializeAuth(fbApp, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
        // Keep a copy of the data on the device: a returning visitor sees the shop instantly while fresh data loads behind it.
        try { fbDb = initializeFirestore(fbApp, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
        catch (cacheErr) { console.warn("On-device cache unavailable:", cacheErr); fbDb = initializeFirestore(fbApp, { ignoreUndefinedProperties: true }); }
      } catch (err) {
        console.error("Firebase start-up failed:", err);
        FIREBASE_ERROR = (err && (err.code || err.message)) ? `${err.code || ""} ${err.message || ""}`.trim() : String(err);
      }
    }
    FIREBASE_READY = CONFIG_FILLED && !FIREBASE_ERROR;
    return FIREBASE_READY;
  })();
  return firebaseInit;
}

function defaultSettings() {
  return {
    storeName: STORE_NAME, supportEmail: "", supportPhone: "", supportWhatsapp: "", storeAddress: "",
    // the thin line above the header; empty text hides the bar, a link makes it tappable
    announcementText: "Delivered in 3–7 days\u00A0\u00A0|\u00A0\u00A0Online or cash on delivery", announcementLink: "",
    deliveryDaysMin: 3, deliveryDaysMax: 7, defaultShippingCharge: 0, freeShippingThreshold: 0,
    taxEnabled: false, gstin: "", taxLabel: "GST", taxRate: 0,
    policyShipping: "", policyReturns: "", policyPrivacy: "", policyTerms: "",
    // the owner's wording for the product page, and the flat saving for paying online (0 = off)
    prepaidDiscount: 0, prepaidPriority: true, careInstructions: "", packagingNote: "", sizeGuide: "",
    homepage: { hero: [], promo: [], editions: [], sections: {} },
  };
}

const Store = {
  settings: defaultSettings(), categories: [], products: [],
  // productsReady: we have a product list to show (saved copy or live). productsConfirmed: the live server list has arrived.
  productsReady: false, productsConfirmed: false, couponsReady: false, settingsReady: false,
  profile: null, users: [], admins: [], addresses: [], orders: [], reviews: [], publicReviews: {}, coupons: {},
  notifications: [], tickets: [], prefs: {},
};

const docsOf = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

function normalizeCategory(c) {
  return { parentId: null, image: "", sortOrder: 0, active: true, description: "", featured: false, ...c, slug: c.slug || slugify(c.name || c.id) };
}
function normalizeProduct(p) {
  const out = {
    sku: "", productCode: "", shortDescription: "", description: "", brand: "", lowStockThreshold: 5,
    hasVariants: false, material: "", dimensions: "", weight: "", countryOfOrigin: "", manufacturer: "", packContents: "",
    warranty: "", deliveryDaysMin: 3, deliveryDaysMax: 7, freeShipping: false,
    seoTitle: "", metaDescription: "", keywords: "", status: "draft", codAvailable: false, codHandlingFee: 0,
    mrp: 0, price: 0, stock: 0, ...p,
  };
  ["images", "variants", "flags", "tags", "highlights", "specifications", "offers"].forEach((k) => { if (!Array.isArray(out[k])) out[k] = []; });
  out.slug = out.slug || slugify(out.name || out.id || "");
  // The optional product video (and its cover picture): only real https links are kept.
  out.video = /^https:\/\//i.test(String(out.video || "")) ? String(out.video) : "";
  out.videoPoster = out.video && /^https:\/\//i.test(String(out.videoPoster || "")) ? String(out.videoPoster) : "";
  out.rating = out.rating && typeof out.rating === "object" ? { average: Number(out.rating.average) || 0, count: Number(out.rating.count) || 0 } : { average: 0, count: 0 };
  out.reviewCount = out.rating.count;
  const podIn = out.pod && typeof out.pod === "object" ? out.pod : {};
  out.pod = {
    enabled: !!podIn.enabled, allowBack: podIn.allowBack !== false, backExtra: podIn.backExtra === undefined ? 100 : Math.max(0, Number(podIn.backExtra) || 0),
    area: { x: 30, y: 22, w: 40, h: 40, ...(podIn.area || {}) }, backImage: podIn.backImage || "",
  };
  out.createdAt = Number(out.createdAt) || 0; out.updatedAt = Number(out.updatedAt) || 0;
  // The coupon shown to shoppers (a public copy of the product's coupon: code + percent). The server still checks the real coupon.
  const hintIn = out.couponHint && typeof out.couponHint === "object" ? out.couponHint : null;
  out.couponHint = hintIn && /^[A-Z0-9_-]{2,30}$/.test(String(hintIn.code || "")) && Number(hintIn.percent) > 0
    ? { code: String(hintIn.code), percent: Math.min(90, Number(hintIn.percent)) } : null;
  // The shop shows the FIRST variant's price when a product has variants, so the "% off" must use that same price.
  const shown = out.hasVariants && out.variants[0] ? out.variants[0] : out;
  out.codHandlingFee = Math.max(0, Number(out.codHandlingFee) || 0);  // no fee set = no fee
  out.discountPercent = shown.mrp > 0 ? Math.max(0, Math.round(((shown.mrp - shown.price) / shown.mrp) * 100)) : 0;
  out.variants = out.variants.map((v) => ({ ...v, discountPercent: v.mrp > 0 ? Math.max(0, Math.round(((v.mrp - v.price) / v.mrp) * 100)) : 0 }));
  return out;
}

/* ---- Realtime listeners (grouped so they can be stopped on sign-out) ---- */
const Live = (() => {
  const subs = { public: {}, user: {}, admin: {} };
  function watch(group, key, target, apply) {
    const prev = subs[group][key];
    if (prev) { prev.unsub(); prev.done(true); }
    return new Promise((resolve) => {
      let first = true;
      const done = (ok) => { if (first) { first = false; resolve(ok); } };
      const unsub = onSnapshot(target,
        (snap) => { apply(snap); document.dispatchEvent(new CustomEvent("db:change", { detail: { key } })); done(true); },
        (err) => { console.error("Firestore listener failed:", key, err); done(false); });
      subs[group][key] = { unsub, done };
    });
  }
  function stop(group) { Object.values(subs[group]).forEach((s) => { s.unsub(); s.done(false); }); subs[group] = {}; }
  return { watch, stop };
})();

const productsTarget = (admin) => (admin ? collection(fbDb, "products") : query(collection(fbDb, "products"), where("status", "==", "published")));
const applyProducts = (snap) => {
  Store.products = docsOf(snap).map(normalizeProduct);
  Store.productsReady = true;
  // A snapshot answered only from the phone's saved copy (fromCache) is not proof that a product is gone.
  if (!snap.metadata || snap.metadata.fromCache === false) Store.productsConfirmed = true;
};

let publicStarted = false;
function startPublic(admin) {
  publicStarted = true;
  return Promise.all([
    Live.watch("public", "settings", doc(fbDb, "settings", "store"), (s) => { Store.settings = { ...defaultSettings(), ...(s.exists() ? s.data() : {}) }; Store.settingsReady = true; }),
    Live.watch("public", "categories", collection(fbDb, "categories"), (s) => { Store.categories = docsOf(s).map(normalizeCategory); }),
    Live.watch("public", "products", productsTarget(admin), applyProducts),
  ]);
}

async function startUser(uid, admin) {
  Alerts.reset();   // what is already in the list when it first loads is not "new": only later arrivals pop up
  const jobs = [Live.watch("user", "profile", doc(fbDb, "users", uid), (s) => { Store.profile = s.exists() ? { uid, ...s.data() } : null; })];
  const orders = (s) => { Store.orders = docsOf(s).map((o) => ({ ...o, orderId: o.orderId || o.id })); };
  if (admin) {
    jobs.push(
      Live.watch("admin", "orders", collection(fbDb, "orders"), orders),
      Live.watch("admin", "users", collection(fbDb, "users"), (s) => { Store.users = docsOf(s).map((u) => ({ ...u, uid: u.id })); }),
      Live.watch("admin", "admins", collection(fbDb, "admins"), (s) => { Store.admins = docsOf(s).map((a) => ({ ...a, uid: a.id })); }),
      Live.watch("admin", "reviews", collection(fbDb, "reviews"), (s) => { Store.reviews = docsOf(s); }),
      Live.watch("admin", "addresses", collection(fbDb, "addresses"), (s) => { Store.addresses = docsOf(s); }),
      Live.watch("admin", "coupons", collection(fbDb, "productCoupons"), (s) => { Store.coupons = Object.fromEntries(s.docs.map((d) => [d.id, d.data()])); Store.couponsReady = true; }),
    );
  } else {
    jobs.push(
      Live.watch("user", "orders", query(collection(fbDb, "orders"), where("userId", "==", uid)), orders),
      Live.watch("user", "reviews", query(collection(fbDb, "reviews"), where("userId", "==", uid)), (s) => { Store.reviews = docsOf(s); }),
      Live.watch("user", "addresses", query(collection(fbDb, "addresses"), where("userId", "==", uid)), (s) => { Store.addresses = docsOf(s); }),
    );
  }
  // The bell list, the conversations (the admin sees every one) and the "Offers" choice. They load in the background: nothing waits
  // for them, so the shop opens exactly as fast as before. (If the Firestore rules aren't published yet they just stay empty.)
  Live.watch("user", "notifications", query(collection(fbDb, "users", uid, "notifications"), orderBy("createdAt", "desc"), limit(80)), (s) => { Store.notifications = docsOf(s); Alerts.fromList(Store.notifications); })
    .then((ok) => { if (ok) Inbox.pruneOld(); });
  Live.watch("user", "prefs", doc(fbDb, "users", uid, "prefs", "notifications"), (s) => { Store.prefs = s.exists() ? s.data() : {}; });
  if (admin) Live.watch("admin", "tickets", query(collection(fbDb, "tickets"), orderBy("lastAt", "desc"), limit(300)), (s) => { Store.tickets = docsOf(s); });
  else Live.watch("user", "tickets", query(collection(fbDb, "tickets"), where("userId", "==", uid)), (s) => { Store.tickets = docsOf(s); });
  // The owner is told once per visit if a file of the website was not updated (shoppers never see this).
  if (admin) setTimeout(() => {
    try {
      if (sessionStorage.getItem("ys_build_warned")) return;
      const bad = BuildCheck.quick();
      if (!bad.length) return;
      sessionStorage.setItem("ys_build_warned", "1");
      toast(`Not the newest version yet: ${bad.join(" and ")}. Upload it again, wait a minute, then refresh twice. Details: Admin → Settings → Website version.`, "error", 12000);
    } catch { /* this check must never get in the way */ }
  }, 5000);
  await Promise.all(jobs);
}

/* ---- Helpers for friendly errors and image upload ---- */
function friendlyFirestoreError(err) {
  const code = err && err.code || "";
  if (code.includes("permission-denied")) return "You don't have permission to do that.";
  if (code.includes("unavailable") || code.includes("network")) return "No connection. Check your internet and try again.";
  if (code.includes("unauthenticated")) return "Please log in again.";
  return "Please try again.";
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process the image."))), type, quality));
}

// Any picture a phone can take or save: its type may be "image/heic", or even empty on some Android file managers (then the file name decides).
const PHOTO_EXT = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
const isPhotoFile = (f) => !!f && (/^image\//.test(f.type || "") || (!f.type && PHOTO_EXT.test(f.name || "")));

function friendlyStorageError(err, folder) {
  const code = (err && err.code) || "";
  if (code === "storage/unauthorized" && /^support\//.test(folder || "")) return "The photo couldn’t be uploaded: Firebase Storage refused it (storage/unauthorized). Owner: publish the latest storage.rules in Firebase → Storage → Rules, and make sure you are logged in. You can still send the message without the photo.";
  if (code === "storage/unauthorized") return "The upload was blocked by the Storage rules. Publish the latest storage.rules (Firebase → Storage → Rules). Videos need the new rules, and you must be logged in as admin.";
  if (code === "storage/unauthenticated") return "Please log in again and try once more.";
  if (code === "storage/quota-exceeded") return "The store's image storage is full. Please contact the store.";
  if (code === "storage/retry-limit-exceeded" || code === "storage/network-request-failed") return "The upload timed out. Check your internet and try again.";
  if (code === "storage/bucket-not-found" || code === "storage/project-not-found") return "Firebase Storage isn't set up yet. Check storageBucket in config.js and make sure Storage is enabled in Firebase.";
  if (code === "storage/canceled") return "The upload was cancelled.";
  return null;
}

let storageLoading = null;
function loadStorage() {
  if (!storageLoading) {
    storageLoading = import("https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js").then((m) => {
      fbStorage = m.getStorage(fbApp); storageRef = m.ref; uploadBytes = m.uploadBytes; uploadBytesResumable = m.uploadBytesResumable; getDownloadURL = m.getDownloadURL;
    }).catch((err) => { storageLoading = null; throw new Error("Couldn't load the upload tool. Check your internet and try again."); });
  }
  return storageLoading;
}

/** Resize in the browser, upload to Firebase Storage, return the public download URL. */
async function uploadImage(file, folder, maxW = 800, quality = 0.8) {
  if (!isPhotoFile(file)) throw new Error("Please choose a picture (JPG, PNG or WebP).");
  const bitmap = await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(/hei[cf]/i.test(file.type + " " + file.name) ? "This photo format (HEIC) can’t be opened here. Please choose a JPG or PNG picture." : "We couldn’t read that picture. Please choose another one (JPG or PNG).")); };
    img.src = url;
  });
  const scale = Math.min(1, maxW / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await canvasToBlob(canvas, "image/jpeg", quality);
  await loadStorage();
  const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
  const r = storageRef(fbStorage, path);
  try {
    await uploadBytes(r, blob, { contentType: "image/jpeg", cacheControl: "public,max-age=31536000" });
    return await getDownloadURL(r);
  } catch (err) { console.error("Storage upload failed:", err); throw new Error(friendlyStorageError(err, folder) || (err && err.message) || "The upload failed. Please try again."); }
}

/** A short product video (MP4 / WebM / MOV, up to PRODUCT_VIDEO_MB) goes to Storage under site/product-videos/ (the rules already allow videos there).
    A cover picture is taken from the first moments of the clip. Returns { url, poster } ("poster" is "" if no cover could be made). */
const PRODUCT_VIDEO_MB = 30;
async function uploadProductVideo(file, onPercent) {
  if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) throw new Error("Please choose an MP4, WebM or MOV video.");
  if (file.size > PRODUCT_VIDEO_MB * 1024 * 1024) throw new Error(`That video is ${(file.size / 1048576).toFixed(0)} MB. Please keep it under ${PRODUCT_VIDEO_MB} MB (a 10–30 second clip is plenty).`);
  await loadStorage();
  const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const ext = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
  const r = storageRef(fbStorage, `site/product-videos/${stamp}.${ext}`);
  const task = uploadBytesResumable(r, file, { contentType: file.type, cacheControl: "public,max-age=31536000" });
  await new Promise((resolve, reject) => {
    task.on("state_changed", (snap) => { if (onPercent && snap.totalBytes) onPercent((snap.bytesTransferred / snap.totalBytes) * 100); }, reject, resolve);
  });
  const url = await getDownloadURL(r);
  let poster = "";
  const local = URL.createObjectURL(file);
  try {
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = local;
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("timeout")), 6000);
      v.onloadeddata = () => { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 4); } catch { /* seeking is not allowed: the first frame will do */ } };
      v.onseeked = () => { clearTimeout(t); resolve(); };
      v.onerror = () => { clearTimeout(t); reject(new Error("unreadable")); };
    });
    const w = Math.min(900, v.videoWidth || 900), h = Math.max(1, Math.round(w * ((v.videoHeight || 1125) / (v.videoWidth || 900))));
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    canvas.getContext("2d").drawImage(v, 0, 0, w, h);
    const blob = await canvasToBlob(canvas, "image/jpeg", 0.82);
    const pr = storageRef(fbStorage, `site/product-videos/${stamp}_cover.jpg`);
    await uploadBytes(pr, blob, { contentType: "image/jpeg", cacheControl: "public,max-age=31536000" });
    poster = await getDownloadURL(pr);
  } catch (err) { console.warn("No cover picture for the video:", err && err.message); }   // the video itself still works
  finally { URL.revokeObjectURL(local); }
  return { url, poster };
}

/** Customer print design: keep PNG/WebP transparency, shrink very large files (max 2400px, under ~9 MB), upload to designs/<uid>/. */
async function uploadDesignImage(file, uid) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Please choose a PNG, JPG or WebP image.");
  const img = await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); resolve(im); };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("We couldn't read that image. Try another file.")); };
    im.src = url;
  });
  const type = file.type === "image/jpeg" ? "image/jpeg" : "image/png";
  const canvas = document.createElement("canvas");
  let maxSide = 2400, blob;
  for (;;) {
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    blob = await canvasToBlob(canvas, type, 0.92);
    if (blob.size <= 9 * 1024 * 1024 || maxSide <= 800) break;
    maxSide = Math.round(maxSide * 0.75);
  }
  await loadStorage();
  const path = `designs/${uid}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${type === "image/jpeg" ? "jpg" : "png"}`;
  const r = storageRef(fbStorage, path);
  try {
    await uploadBytes(r, blob, { contentType: type, cacheControl: "private,max-age=31536000" });
    return { url: await getDownloadURL(r), width: canvas.width, height: canvas.height };
  } catch (err) { console.error("Design upload failed:", err); throw new Error(friendlyStorageError(err) || (err && err.message) || "The upload failed. Please try again."); }
}

/* ---- Calls to our own server functions (always with the shopper's ID token) ---- */
const Api = {
  async request(method, path, body) {
    const send = async (forceFresh) => {
      const headers = { "Content-Type": "application/json" };
      const user = fbAuth.currentUser;
      if (user) headers.Authorization = "Bearer " + (await user.getIdToken(forceFresh));
      const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
      let data = {};
      try { data = await res.json(); } catch { /* empty body */ }
      return { res, data };
    };
    let { res, data } = await send(false);
    // The server answers 401 before it does anything, so repeating the call is safe. A stale login token (the phone slept, or its clock is off)
    // is swapped for a fresh one from Firebase and the call is tried once more, so the shopper isn't thrown back to the login page for nothing.
    if (res.status === 401 && fbAuth.currentUser) {
      try { ({ res, data } = await send(true)); } catch { /* keep the first answer */ }
    }
    if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
  },
  post(path, body) { return this.request("POST", path, body || {}); },
  get(path) { return this.request("GET", path); },
};

/* ---- The DB facade the pages use ---- */
const DB = (() => {
  const isAdminView = () => location.hash.startsWith("#/admin");
  function guard(promise, what) {
    Promise.resolve(promise).catch((err) => { console.error(err); toast(`Couldn't save ${what}. ${friendlyFirestoreError(err)}`, "error", 6000); });
  }
  const newId = (coll) => doc(collection(fbDb, coll)).id;
  const strip = (obj) => { const { id, ...rest } = obj; return rest; };
  function upsert(arr, item, key = "id") { const i = arr.findIndex((x) => x[key] === item[key]); if (i === -1) arr.push(item); else arr[i] = item; }

  // ---- Settings ----
  function getSettings() { return Store.settings; }
  function saveSettings(patch) {
    Store.settings = { ...Store.settings, ...patch };
    guard(setDoc(doc(fbDb, "settings", "store"), patch, { merge: true }), "the settings");
    return Store.settings;
  }

  // ---- Categories ----
  function getCategories() {
    return Store.categories.filter((c) => c.active || isAdminView()).sort((a, b) => (a.sortOrder - b.sortOrder) || String(a.name).localeCompare(String(b.name)));
  }
  function getCategoryTree() {
    const cats = getCategories();
    return cats.filter((c) => !c.parentId).map((c) => ({ ...c, subcategories: cats.filter((s) => s.parentId === c.id) }));
  }
  function getCategoryById(id) { return Store.categories.find((c) => c.id === id) || null; }
  function getCategoryBySlug(slug) { return Store.categories.find((c) => c.slug === slug) || null; }
  function saveCategory(cat) {
    const c = normalizeCategory({ ...cat, id: cat.id || newId("categories") });
    upsert(Store.categories, c);
    guard(setDoc(doc(fbDb, "categories", c.id), strip(c)), "the category");
    return c;
  }
  function deleteCategory(id) {
    const gone = Store.categories.filter((c) => c.id === id || c.parentId === id);
    Store.categories = Store.categories.filter((c) => !gone.includes(c));
    gone.forEach((c) => guard(deleteDoc(doc(fbDb, "categories", c.id)), "the category"));
  }

  // ---- Products ----
  function toFlagKey(collectionName) {
    return { "trending": "trending", "best-sellers": "best_seller", "new-arrivals": "new_arrival", "special-offers": "special_offer", "recommended": "recommended" }[collectionName] || collectionName;
  }
  function effectivePrice(p) { return p.hasVariants && p.variants[0] ? p.variants[0].price : p.price; }
  // the crossed-out "original price" that goes with effectivePrice (0 when the owner did not set one)
  function effectiveMrp(p) { return Number(p.hasVariants && p.variants[0] ? p.variants[0].mrp : p.mrp) || 0; }
  function totalStock(p) { return p.hasVariants ? p.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0) : Number(p.stock) || 0; }
  function sortProducts(list, sort) {
    const arr = [...list];
    switch (sort) {
      case "newest": return arr.sort((a, b) => b.createdAt - a.createdAt);
      case "price_asc": return arr.sort((a, b) => effectivePrice(a) - effectivePrice(b));
      case "price_desc": return arr.sort((a, b) => effectivePrice(b) - effectivePrice(a));
      case "rating": return arr.sort((a, b) => b.rating.average - a.rating.average);
      case "popularity": return arr.sort((a, b) => b.rating.count - a.rating.count);
      default: return arr;
    }
  }
  function getProducts(filter = {}) {
    let list = Store.products.filter((p) => p.status === "published");
    if (filter.categoryId) {
      const target = Store.categories.find((c) => c.id === filter.categoryId);
      if (target && target.parentId) list = list.filter((p) => p.subcategoryId === filter.categoryId);
      else list = list.filter((p) => p.categoryId === filter.categoryId);
    }
    if (filter.subcategoryId) list = list.filter((p) => p.subcategoryId === filter.subcategoryId);
    if (filter.collection) list = list.filter((p) => p.flags.includes(toFlagKey(filter.collection)));
    if (filter.brand) list = list.filter((p) => filter.brand.includes(p.brand));
    if (filter.minPrice != null) list = list.filter((p) => effectivePrice(p) >= filter.minPrice);
    if (filter.maxPrice != null) list = list.filter((p) => effectivePrice(p) <= filter.maxPrice);
    if (filter.minRating) list = list.filter((p) => p.rating.average >= filter.minRating);
    if (filter.minDiscount) list = list.filter((p) => p.discountPercent >= filter.minDiscount);
    if (filter.inStockOnly) list = list.filter((p) => totalStock(p) > 0);
    if (filter.q) {
      const q = filter.q.toLowerCase();
      list = list.filter((p) => [p.name, p.brand, p.sku, p.productCode, ...(p.tags || [])].filter(Boolean).some((f) => String(f).toLowerCase().includes(q)));
    }
    return sortProducts(list, filter.sort);
  }
  function getAllProducts() { return [...Store.products]; } // admin: includes draft / archived
  function getProductById(id) { return Store.products.find((p) => p.id === id) || null; }
  function getRelatedProducts(product, limit = 8) { return getProducts({ categoryId: product.categoryId }).filter((p) => p.id !== product.id).slice(0, limit); }
  function getAllBrands() { return Array.from(new Set(Store.products.map((p) => p.brand).filter(Boolean))).sort(); }

  function saveProduct(product) {
    const existing = product.id && Store.products.find((p) => p.id === product.id);
    const now = Date.now();
    const p = normalizeProduct({ ...product, id: product.id || newId("products") });
    p.updatedAt = now;
    p.createdAt = existing ? existing.createdAt || now : now;
    upsert(Store.products, p);
    guard(setDoc(doc(fbDb, "products", p.id), strip(p)), "the product");
    return p;
  }
  function deleteProduct(id) {
    Store.products = Store.products.filter((p) => p.id !== id);
    guard(deleteDoc(doc(fbDb, "products", id)), "the deletion");
    if (Store.coupons[id]) deleteCoupon(id);
  }
  // Product coupons are kept in their own admin-only collection so shoppers can never read the codes from the product data.
  function getCoupon(productId) { return Store.coupons[productId] || null; }
  function saveCoupon(productId, c) {
    const data = { enabled: !!c.enabled, code: String(c.code || "").trim().toUpperCase(), percent: Number(c.percent) || 0, updatedAt: Date.now() };
    Store.coupons[productId] = data;
    guard(setDoc(doc(fbDb, "productCoupons", productId), data), "the coupon");
  }
  function deleteCoupon(productId) {
    delete Store.coupons[productId];
    guard(deleteDoc(doc(fbDb, "productCoupons", productId)), "the coupon");
  }
  // Shoppers see a coupon's code next to "Apply" at checkout, so every product carries a public copy of its coupon (couponHint).
  // This keeps those copies in step with the private coupons (and fills them in for coupons created before this existed). Admin only.
  const hintTried = new Set();
  function syncCouponHints() {
    if (!Store.couponsReady || !Store.productsConfirmed) return;
    Store.products.forEach((p) => {
      const c = Store.coupons[p.id];
      const want = c && c.enabled && /^[A-Z0-9_-]{2,30}$/.test(c.code || "") && Number(c.percent) > 0 ? { code: c.code, percent: Number(c.percent) } : null;
      const have = p.couponHint;
      if ((!want && !have) || (want && have && want.code === have.code && want.percent === have.percent)) return;
      const sig = p.id + JSON.stringify(want);
      if (hintTried.has(sig)) return;
      hintTried.add(sig);
      p.couponHint = want;
      guard(updateDoc(doc(fbDb, "products", p.id), { couponHint: want }), "the coupon label");
    });
  }
  function updateProductStock(id, variantId, newStock) {
    const p = Store.products.find((x) => x.id === id); if (!p) return;
    if (variantId) {
      const v = p.variants.find((x) => x.variantId === variantId); if (!v) return;
      v.stock = newStock;
      guard(updateDoc(doc(fbDb, "products", id), { variants: p.variants, updatedAt: Date.now() }), "the stock");
    } else {
      p.stock = newStock;
      guard(updateDoc(doc(fbDb, "products", id), { stock: newStock, updatedAt: Date.now() }), "the stock");
    }
  }
  function setLowStockThreshold(id, variantId, value) {
    const p = Store.products.find((x) => x.id === id); if (!p) return;
    if (variantId) {
      const v = p.variants.find((x) => x.variantId === variantId); if (!v) return;
      v.lowStockThreshold = value;
      guard(updateDoc(doc(fbDb, "products", id), { variants: p.variants }), "the threshold");
    } else {
      p.lowStockThreshold = value;
      guard(updateDoc(doc(fbDb, "products", id), { lowStockThreshold: value }), "the threshold");
    }
  }

  // ---- Users & admins ----
  function getUserById(uid) {
    return Store.users.find((u) => u.uid === uid) || (Store.profile && Store.profile.uid === uid ? Store.profile : null);
  }
  function findUserByEmail(email) { return Store.users.find((u) => String(u.email).toLowerCase() === String(email).toLowerCase()) || null; }
  function updateUser(uid, patch) {
    Store.profile = { ...(Store.profile || { uid }), ...patch };
    guard(setDoc(doc(fbDb, "users", uid), { ...patch, updatedAt: Date.now() }, { merge: true }), "your profile");
    return Store.profile;
  }
  function getAdmins() { return Store.admins; }
  function getAllCustomers() { const adminIds = new Set(Store.admins.map((a) => a.uid)); return Store.users.filter((u) => !adminIds.has(u.uid)); }
  function setAdmin(uid, email, on) {
    if (on) {
      upsert(Store.admins, { uid, email }, "uid");
      guard(setDoc(doc(fbDb, "admins", uid), { email, grantedBy: fbAuth.currentUser?.uid || "", createdAt: Date.now() }), "the admin access");
    } else {
      Store.admins = Store.admins.filter((a) => a.uid !== uid);
      guard(deleteDoc(doc(fbDb, "admins", uid)), "the admin access");
    }
  }

  // ---- Addresses ----
  function getAddresses(uid) { return Store.addresses.filter((a) => a.userId === uid).sort((a, b) => Number(!!b.isDefault) - Number(!!a.isDefault)); }
  function getAddressById(id) { return Store.addresses.find((a) => a.id === id) || null; }
  function saveAddress(address) {
    const isNew = !address.id || !Store.addresses.some((a) => a.id === address.id);
    const id = address.id || newId("addresses");
    const mine = Store.addresses.filter((a) => a.userId === address.userId);
    const a = { ...address, id };
    if (isNew && mine.length === 0) a.isDefault = true;
    if (a.isDefault) mine.forEach((o) => { if (o.id !== id && o.isDefault) { o.isDefault = false; guard(updateDoc(doc(fbDb, "addresses", o.id), { isDefault: false }), "the address"); } });
    upsert(Store.addresses, a);
    guard(setDoc(doc(fbDb, "addresses", id), strip(a)), "the address");
    return a;
  }
  function deleteAddress(id) {
    const gone = Store.addresses.find((a) => a.id === id); if (!gone) return;
    Store.addresses = Store.addresses.filter((a) => a.id !== id);
    guard(deleteDoc(doc(fbDb, "addresses", id)), "the deletion");
    if (gone.isDefault) {
      const next = Store.addresses.find((a) => a.userId === gone.userId);
      if (next) { next.isDefault = true; guard(updateDoc(doc(fbDb, "addresses", next.id), { isDefault: true }), "the address"); }
    }
  }

  // ---- Orders (created by the server after payment; the admin updates them) ----
  const UNPAID = ["payment_pending", "payment_failed"];
  function getOrders(filter = {}) {
    let list = Store.orders.filter((o) => !UNPAID.includes(o.orderStatus));
    if (filter.userId) list = list.filter((o) => o.userId === filter.userId);
    if (filter.status) list = list.filter((o) => o.orderStatus === filter.status);
    if (filter.q) {
      const q = filter.q.toLowerCase();
      list = list.filter((o) => [o.orderId, o.shippingAddressSnapshot?.fullName, o.shippingAddressSnapshot?.phone, o.customerEmail].filter(Boolean).some((f) => String(f).toLowerCase().includes(q)));
    }
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }
  function getOrderById(id) { return Store.orders.find((o) => o.orderId === id) || null; }
  function updateOrderStatus(orderId, status, note, by) {
    const o = getOrderById(orderId); if (!o) return null;
    const entry = { status, note: note || "", at: Date.now(), by: by || "admin" };
    o.orderStatus = status; o.updatedAt = entry.at;
    o.statusHistory = [...(o.statusHistory || []), entry];
    guard(updateDoc(doc(fbDb, "orders", orderId), { orderStatus: status, updatedAt: entry.at, statusHistory: arrayUnion(entry) }), "the order status");
    return o;
  }
  function updateOrderTracking(orderId, tracking) {
    const o = getOrderById(orderId); if (!o) return null;
    o.courier = tracking; o.updatedAt = Date.now();
    guard(updateDoc(doc(fbDb, "orders", orderId), { courier: tracking, updatedAt: o.updatedAt }), "the tracking details");
    return o;
  }

  // ---- Reviews ----
  function getReviewsForProduct(productId) {
    return Store.publicReviews[productId] || Store.reviews.filter((r) => r.productId === productId && r.visible);
  }
  async function loadReviewsForProduct(productId) {
    try {
      const snap = await getDocs(query(collection(fbDb, "reviews"), where("productId", "==", productId), where("visible", "==", true)));
      Store.publicReviews[productId] = docsOf(snap);
    } catch (err) { console.error(err); }
    return getReviewsForProduct(productId);
  }
  function getAllReviews(filter = {}) {
    let list = [...Store.reviews];
    if (filter.visible != null) list = list.filter((r) => r.visible === filter.visible);
    if (filter.minRating) list = list.filter((r) => r.rating >= filter.minRating);
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }
  function getReviewsByUser(uid) { return Store.reviews.filter((r) => r.userId === uid).sort((a, b) => b.createdAt - a.createdAt); }
  function hasReviewed(uid, productId, orderId) { return Store.reviews.some((r) => r.userId === uid && r.productId === productId && r.orderId === orderId); }
  async function addReview(review) {
    const res = await Api.post("/api", { ...review, action: "review" });
    const saved = res.review;
    upsert(Store.reviews, saved);
    if (Store.publicReviews[saved.productId]) upsert(Store.publicReviews[saved.productId], saved);
    const p = Store.products.find((x) => x.id === saved.productId);
    if (p && res.rating) p.rating = res.rating;
    return saved;
  }
  function recomputeRating(productId) {
    const p = Store.products.find((x) => x.id === productId); if (!p) return;
    const list = Store.reviews.filter((r) => r.productId === productId && r.visible);
    p.rating = list.length ? { average: round2(list.reduce((s, r) => s + r.rating, 0) / list.length), count: list.length } : { average: 0, count: 0 };
    guard(updateDoc(doc(fbDb, "products", productId), { rating: p.rating }), "the rating");
  }
  function setReviewVisibility(id, visible) {
    const r = Store.reviews.find((x) => x.id === id); if (!r) return;
    r.visible = visible;
    guard(updateDoc(doc(fbDb, "reviews", id), { visible }), "the review");
    recomputeRating(r.productId);
  }
  function deleteReview(id) {
    const r = Store.reviews.find((x) => x.id === id); if (!r) return;
    Store.reviews = Store.reviews.filter((x) => x.id !== id);
    guard(deleteDoc(doc(fbDb, "reviews", id)), "the deletion");
    recomputeRating(r.productId);
  }

  return {
    getSettings, saveSettings,
    getCategories, getCategoryTree, getCategoryById, getCategoryBySlug, saveCategory, deleteCategory,
    getProducts, getAllProducts, getProductById, getRelatedProducts, getAllBrands, saveProduct, deleteProduct, getCoupon, saveCoupon, deleteCoupon, syncCouponHints,
    updateProductStock, setLowStockThreshold, effectivePrice, effectiveMrp, totalStock,
    getUserById, findUserByEmail, updateUser, getAdmins, getAllCustomers, setAdmin,
    getAddresses, getAddressById, saveAddress, deleteAddress,
    getOrders, getOrderById, updateOrderStatus, updateOrderTracking,
    getReviewsForProduct, loadReviewsForProduct, getAllReviews, getReviewsByUser, hasReviewed, addReview, setReviewVisibility, deleteReview,
  };
})();

/* ==========================================================================
   5. AUTH (Firebase Authentication: email + password, and Google)
   Admin = a document at admins/{uid} in Firestore (create the first one by
   hand in the Firebase console — see SETUP.md). The rules enforce it.
   ========================================================================== */
const Auth = (() => {
  const Session = { fbUser: null, isAdmin: false, adminCheck: null, userLoaded: true, userPromise: Promise.resolve() };
  let listeners = [];
  let suppress = false;          // true while we sign in/out ourselves and apply the session manually
  let chain = Promise.resolve();

  function currentUser() {
    const u = Session.fbUser; if (!u) return null;
    const p = Store.profile || {};
    return {
      uid: u.uid, email: u.email || p.email || "",
      fullName: p.fullName || u.displayName || (u.email || "").split("@")[0] || "Shopper",
      phone: p.phone || "", photoURL: p.photoURL || u.photoURL || "", createdAt: p.createdAt || 0,
      provider: (u.providerData || []).some((x) => x.providerId === "google.com") ? "google.com" : "password",
      isAdmin: Session.isAdmin,
    };
  }
  function isAdmin() { return Session.isAdmin; }
  function onChange(fn) { listeners.push(fn); fn(currentUser()); return () => { listeners = listeners.filter((f) => f !== fn); }; }

  async function doApply(fbUser) {
    Live.stop("user"); Live.stop("admin"); Alerts.reset();
    Object.assign(Store, { profile: null, users: [], admins: [], addresses: [], orders: [], reviews: [], notifications: [], tickets: [], prefs: {} });
    const wasAdmin = Session.isAdmin;
    Session.fbUser = fbUser; Session.isAdmin = false;
    if (fbUser) {
      // Remember WHY someone isn't an admin, so the admin sign-in box can say exactly what to fix.
      Session.adminCheck = { uid: fbUser.uid, exists: false, error: "" };
      try {
        Session.isAdmin = (await getDoc(doc(fbDb, "admins", fbUser.uid))).exists();
        Session.adminCheck.exists = Session.isAdmin;
      } catch (err) {
        console.error("Admin check failed:", err);
        Session.isAdmin = false;
        Session.adminCheck.error = (err && (err.code || err.message)) || "unknown error";
      }
      // Orders/addresses/reviews load in the background so the shop appears sooner. Pages that need them wait (see navigate()).
      Session.userLoaded = false;
      Session.userPromise = startUser(fbUser.uid, Session.isAdmin).then(() => { Session.userLoaded = true; });
      const needsNow = Session.isAdmin || /^#\/(product(\?|$)|orders|order-details|profile|addresses|checkout|reviews|wishlist)/.test(location.hash);
      if (needsNow) await Session.userPromise;
    } else { Session.userLoaded = true; Session.userPromise = Promise.resolve(); }
    if (publicStarted && Session.isAdmin !== wasAdmin) await Live.watch("public", "products", productsTarget(Session.isAdmin), applyProducts);
    listeners.forEach((fn) => fn(currentUser()));
  }
  function applySession(fbUser) { chain = chain.then(() => doApply(fbUser)).catch((e) => console.error(e)); return chain; }

  const MESSAGES = {
    "auth/invalid-credential": "Incorrect email or password.", "auth/wrong-password": "Incorrect email or password.",
    "auth/user-not-found": "Incorrect email or password.", "auth/invalid-email": "Enter a valid email address.",
    "auth/email-already-in-use": "An account with this email already exists.", "auth/weak-password": "Choose a stronger password (at least 8 characters).",
    "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.", "auth/network-request-failed": "Network problem. Check your connection and try again.",
    "auth/popup-closed-by-user": "The sign-in window was closed before finishing.", "auth/cancelled-popup-request": "The sign-in window was closed before finishing.",
    "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again.", "auth/user-disabled": "This account has been disabled.",
    "auth/unauthorized-domain": "This website's address isn't allowed yet in Firebase → Authentication → Settings → Authorized domains.",
    "auth/operation-not-allowed": "This sign-in method isn't turned on in Firebase → Authentication → Sign-in method.",
  };
  const authError = (err) => {
    console.error(err);
    if (!FIREBASE_READY) return new Error("Sign-in isn't available yet: the store isn't connected to Firebase (see the red message at the top of the page).");
    return new Error(MESSAGES[err && err.code] || "Something went wrong. Please try again.");
  };

  async function ensureProfile(fbUser, extra = {}) {
    const ref = doc(fbDb, "users", fbUser.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        fullName: extra.fullName || fbUser.displayName || (fbUser.email || "").split("@")[0], email: fbUser.email || "",
        phone: extra.phone || "", provider: extra.provider || "password", photoURL: fbUser.photoURL || "", createdAt: Date.now(),
      });
    }
  }

  async function signIn(email, password) {
    suppress = true;
    try {
      const cred = await signInWithEmailAndPassword(fbAuth, email, password);
      await ensureProfile(cred.user).catch(() => {});
      await applySession(cred.user);
      return currentUser();
    } catch (err) { throw authError(err); } finally { suppress = false; }
  }
  async function signUp({ fullName, email, phone, password }) {
    suppress = true;
    try {
      const cred = await createUserWithEmailAndPassword(fbAuth, email, password);
      await updateProfile(cred.user, { displayName: fullName });
      await ensureProfile(cred.user, { fullName, phone, provider: "password" });
      await applySession(cred.user);
      return currentUser();
    } catch (err) { throw authError(err); } finally { suppress = false; }
  }
  async function signInWithGoogle() {
    suppress = true;
    try {
      const cred = await signInWithPopup(fbAuth, new GoogleAuthProvider(), browserPopupRedirectResolver);
      await ensureProfile(cred.user, { provider: "google.com" });
      await applySession(cred.user);
      return currentUser();
    } catch (err) { throw authError(err); } finally { suppress = false; }
  }
  async function signOut() {
    suppress = true;
    try {
      // This phone / computer must stop receiving THIS person's notifications (tried briefly; it never blocks signing out).
      try { await Promise.race([Push.forget(), new Promise((r) => setTimeout(r, 2500))]); } catch { /* signing out matters more */ }
      await fbSignOut(fbAuth); await applySession(null);
    } catch (err) { throw authError(err); } finally { suppress = false; }
  }
  async function sendPasswordReset(email) {
    try { await sendPasswordResetEmail(fbAuth, email); return true; } catch (err) { throw authError(err); }
  }
  async function changePassword(currentPassword, newPassword) {
    const user = fbAuth.currentUser;
    if (!user || !user.email) throw new Error("Please log in again.");
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
      await updatePassword(user, newPassword);
    } catch (err) {
      if (err && (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password")) throw new Error("Current password is incorrect.");
      throw authError(err);
    }
  }

  // Resolves once Firebase has told us who (if anyone) is signed in.
  let readyResolve; const ready = new Promise((r) => (readyResolve = r));
  function watchFirebaseAuth() {
    onAuthStateChanged(fbAuth, (u) => { if (suppress) return; applySession(u).then(() => readyResolve()); });
  }

  return { userDataPending: () => !!Session.fbUser && !Session.userLoaded, userDataReady: () => Session.userPromise, currentUser, isAdmin, adminCheck: () => ({ ...(Session.adminCheck || {}) }), onChange, signIn, signUp, signInWithGoogle, signOut, sendPasswordReset, changePassword, ready, watchFirebaseAuth };
})();

/* ==========================================================================
   5b. NOTIFICATIONS: the bell list, conversations with the shop, and push (Firebase Cloud Messaging)
   Everything the shop tells a shopper (order steps, replies, offers) is a document at users/{uid}/notifications/{id}, written by the
   store server. It shows up in the bell list AND is pushed to every phone / computer the shopper turned notifications on for
   (each one is a document at users/{uid}/devices/{id} holding that device's FCM token).
   Conversations (Profile -> Help -> Message) live at tickets/{id} with the thread in tickets/{id}/messages/{id}.
   ========================================================================== */
// The public "Web Push certificate" key (Firebase -> Project settings -> Cloud Messaging). It is NOT a secret.
// config.js can replace it with   vapidKey: "..."   inside window.STORE_CONFIG.
const VAPID_KEY = String(EXTERNAL_CONFIG.vapidKey || "BDKLQ1nUeaQiF9nSt0Ck5SZFjzU0N4_-ogeYqHUZJOyG2vGd35bqmAho233Gnf6OmTRZJ-p3VQUzSXYkgJxhiGs").trim();
const NOTE_KEEP_MS = 60 * 24 * 60 * 60 * 1000;   // a notification stays in the list for 60 days
// A notification may only open a page of this website.
const safeHash = (v) => (/^#\/[A-Za-z0-9\-_/?=&%.]*$/.test(String(v || "")) ? String(v) : "");
const notifyChanged = (key) => document.dispatchEvent(new CustomEvent("db:change", { detail: { key } }));

const Inbox = (() => {
  const uidNow = () => (fbAuth && fbAuth.currentUser && fbAuth.currentUser.uid) || "";
  const newest = (a, b) => (b.createdAt || 0) - (a.createdAt || 0);
  const lastFirst = (a, b) => (b.lastAt || 0) - (a.lastAt || 0);

  // ---- the bell list ----
  const notifications = () => Store.notifications.slice().sort(newest);
  const unreadCount = () => Store.notifications.reduce((n, x) => n + (x.read === true ? 0 : 1), 0);
  // Seen = no longer "new". The badge drops at once; the saved copy follows.
  function markRead(ids) {
    const uid = uidNow(); if (!uid) return Promise.resolve();
    const todo = Store.notifications.filter((n) => ids.includes(n.id) && n.read !== true);
    if (!todo.length) return Promise.resolve();
    todo.forEach((n) => { n.read = true; });
    notifyChanged("notifications");
    const batch = writeBatch(fbDb);
    todo.forEach((n) => batch.update(doc(fbDb, "users", uid, "notifications", n.id), { read: true }));
    return batch.commit().catch((err) => console.warn("Couldn't mark notifications as seen:", err && err.code));
  }
  const markAllRead = () => markRead(Store.notifications.filter((n) => n.read !== true).map((n) => n.id));
  // A notification is kept for 60 days; older ones are removed (a few at a time, once per visit).
  let pruned = "";
  async function pruneOld() {
    const uid = uidNow(); if (!uid || pruned === uid) return;
    pruned = uid;
    try {
      const old = await getDocs(query(collection(fbDb, "users", uid, "notifications"), where("createdAt", "<", Date.now() - NOTE_KEEP_MS), limit(40)));
      if (old.empty) return;
      const batch = writeBatch(fbDb);
      old.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    } catch (err) { console.warn("Old notifications weren't cleaned up:", err && err.code); }
  }
  // "Offers": shoppers can switch off marketing messages (order updates and replies always come).
  const offersOn = () => !(Store.prefs && Store.prefs.offers === false);
  function setOffers(on) {
    const uid = uidNow(); if (!uid) return Promise.reject(new Error("Please log in first."));
    Store.prefs = { ...(Store.prefs || {}), offers: !!on };
    return setDoc(doc(fbDb, "users", uid, "prefs", "notifications"), { offers: !!on }, { merge: true });
  }

  // ---- conversations ----
  const myTickets = () => { const uid = uidNow(); return Store.tickets.filter((t) => t.userId === uid).sort(lastFirst); };
  const allTickets = () => Store.tickets.slice().sort(lastFirst);
  const ticketById = (id) => Store.tickets.find((t) => t.id === id) || null;
  const unreadTicketCount = () => myTickets().filter((t) => t.customerUnread === true).length;
  const adminUnreadCount = () => Store.tickets.filter((t) => t.adminUnread === true).length;
  // Opening a conversation makes it "seen" (for the shopper, and for the admin on his side), and the matching bell entries too.
  function markTicketSeen(ticket, side) {
    if (!ticket) return;
    const field = side === "admin" ? "adminUnread" : "customerUnread";
    if (ticket[field] === true) {
      ticket[field] = false;
      notifyChanged("tickets");
      updateDoc(doc(fbDb, "tickets", ticket.id), { [field]: false }).catch((err) => console.warn("Couldn't mark the conversation as seen:", err && err.code));
    }
    markRead(Store.notifications.filter((n) => n.ref && n.ref.ticketId === ticket.id).map((n) => n.id));
  }
  // Live thread (oldest first). apply(messages) on every change; returns the function that stops listening.
  function watchThread(ticketId, apply) {
    return onSnapshot(query(collection(fbDb, "tickets", ticketId, "messages"), orderBy("at", "asc")),
      (snap) => apply(docsOf(snap)),
      (err) => { console.error("Conversation listener failed:", err); apply(null, err); });
  }

  // ---- calls to the store server (it checks who is asking, limits how often, and sends the push) ----
  const send = (p) => Api.post("/api", { action: "support-send", ...p });
  const withPhotos = (images) => (images && images.length ? { images } : {});
  const adminReply = (ticketId, text, images) => Api.post("/api", { action: "admin-support", op: "reply", ticketId, text, ...withPhotos(images) });
  const adminSet = (ticketId, op, text, images) => Api.post("/api", { action: "admin-support", op, ticketId, ...(text ? { text } : {}), ...withPhotos(images) });
  const adminNotify = (p) => Api.post("/api", { action: "admin-notify", ...p });
  const sendTest = () => Api.post("/api", { action: "notify-test" });

  return {
    notifications, unreadCount, markRead, markAllRead, pruneOld, offersOn, setOffers,
    myTickets, allTickets, ticketById, unreadTicketCount, adminUnreadCount, markTicketSeen, watchThread,
    send, adminReply, adminSet, adminNotify, sendTest,
  };
})();

/* A message that arrives while the shop is open: a pop-up banner at the top of the screen, like the phone's own notification.
   It comes from TWO sources, so it appears even if one of them fails:
     1. the live notification list (a new notification document appeared in Firestore), and
     2. the push worker (firebase-messaging-sw.js) telling the open page "a push just arrived".
   Each message is shown once (they are matched by id). Nothing is shown while the shopper is already reading that very conversation. */
const Alerts = (() => {
  const known = new Set();     // notification ids already in the list (so only NEW ones pop up)
  const shownIds = new Set();  // ids already announced
  let primed = false, hideTimer = 0;
  const FRESH_MS = 3 * 60 * 1000;
  const cut = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);

  // Is the shopper looking at that conversation right now? Then the new bubble is already in front of them.
  function viewing(link) {
    if (!/^#\/(messages\/|admin\/messages\?id=)/.test(link)) return false;
    let here = location.hash || "", target = link;
    try { here = decodeURIComponent(here); target = decodeURIComponent(link); } catch { /* compare as typed */ }
    return here === target || here.startsWith(target + "?");
  }
  function box() {
    let el = document.getElementById("pushBanner");
    if (el) return el;
    el = document.createElement("div");
    el.id = "pushBanner"; el.className = "pushbanner"; el.hidden = true; el.setAttribute("role", "alert");
    el.innerHTML = '<button type="button" class="pushbanner__main" data-banner-open><span class="pushbanner__icon" aria-hidden="true"><svg class="icon" width="22" height="22" focusable="false"><use href="#i-bell"></use></svg></span>'
      + '<span class="pushbanner__text"><strong class="pushbanner__title"></strong><span class="pushbanner__body"></span></span></button>'
      + '<button type="button" class="pushbanner__close" data-banner-close aria-label="Dismiss">×</button>';
    document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-banner-close]")) { hide(); return; }
      if (e.target.closest("[data-banner-open]")) { const link = el.dataset.link; hide(); if (link) goTo(link); }
    });
    return el;
  }
  function hide() {
    clearTimeout(hideTimer);
    const el = document.getElementById("pushBanner");
    if (el) { el.hidden = true; el.classList.remove("is-in"); }
  }
  // Returns true when the page has dealt with the message (shown, already shown, or not needed), so the push worker can skip the phone's own notification.
  function show(d) {
    d = d || {};
    if (document.visibilityState === "hidden") return false;
    const id = String(d.nid || "");
    if (id && shownIds.has(id)) return true;
    if (id) shownIds.add(id);
    const link = safeHash(d.link);
    if (d.tag !== "test" && link && viewing(link)) return true;
    const el = box();
    // A pop-up window (dialog) that is open sits above everything else on the page, so while one is open the banner goes inside it.
    const open = document.querySelector("dialog[open]"), home = open || document.body;
    if (el.parentNode !== home) home.appendChild(el);
    el.querySelector(".pushbanner__title").textContent = cut(d.title || STORE_NAME, 80);
    el.querySelector(".pushbanner__body").textContent = cut(d.body, 140);
    el.querySelector("use").setAttribute("href", "#" + (NOTE_ICONS[d.type] || "i-bell"));
    el.dataset.link = link; el.dataset.type = d.type || "";
    el.hidden = false;
    el.classList.remove("is-in"); void el.offsetWidth; el.classList.add("is-in");   // plays the slide-in again for a second message
    clearTimeout(hideTimer); hideTimer = setTimeout(hide, 8000);
    return true;
  }
  // Called with the whole notification list each time it changes.
  function fromList(list) {
    if (!primed) { list.forEach((n) => known.add(n.id)); primed = true; return; }   // what was already there is not "new"
    const now = Date.now();
    const fresh = list.filter((n) => !known.has(n.id));
    fresh.forEach((n) => known.add(n.id));
    const latest = fresh.filter((n) => n.read !== true && now - (Number(n.createdAt) || 0) < FRESH_MS).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)).pop();
    if (latest) show({ nid: latest.id, title: latest.title, body: latest.body, link: latest.link, type: latest.type });
  }
  function reset() { known.clear(); primed = false; hide(); }
  return { show, hide, fromList, reset };
})();

/* Which version of each file is online? A file forgotten while uploading shows up as "old".
   quick() is instant (page + styles) and is used to warn the owner once; full() asks the server and the phone-alert worker too (Admin -> Settings). */
const BuildCheck = (() => {
  const want = APP_BUILD;
  const pageBuild = () => { const m = document.querySelector('meta[name="ys-build"]'); return m ? String(m.getAttribute("content") || "").trim() : ""; };
  const styleBuild = () => { try { return String(getComputedStyle(document.documentElement).getPropertyValue("--ys-build") || "").replace(/["'\s]/g, ""); } catch { return ""; } };
  const getJson = async (url) => { try { const r = await fetch(url, { cache: "no-store" }); return r.ok ? await r.json() : null; } catch { return null; } };
  const getText = async (url) => { try { const r = await fetch(url + "?v=" + Date.now(), { cache: "no-store" }); return r.ok ? await r.text() : ""; } catch { return ""; } };
  // The copy of firebase-messaging-sw.js that is running on this phone / computer right now ("" if there is none).
  async function runningWorker() {
    try {
      if (!("serviceWorker" in navigator)) return "";
      const regs = await navigator.serviceWorker.getRegistrations();
      const reg = regs.find((r) => r.active && /firebase-messaging-sw\.js/.test(r.active.scriptURL));
      if (!reg) return "";
      return await new Promise((resolve) => {
        const timer = setTimeout(() => resolve(""), 2000);
        try {
          const channel = new MessageChannel();
          channel.port1.onmessage = (e) => { clearTimeout(timer); resolve(String((e.data && e.data.build) || "")); };
          reg.active.postMessage({ type: "ys-version" }, [channel.port2]);
        } catch { clearTimeout(timer); resolve(""); }
      });
    } catch { return ""; }
  }
  const quick = () => { const bad = []; if (pageBuild() !== want) bad.push("index.html"); if (styleBuild() !== want) bad.push("style.css"); return bad; };
  async function full() {
    const [api, swText, running] = await Promise.all([getJson("/api"), getText("/firebase-messaging-sw.js"), runningWorker()]);
    const swFile = (/\bBUILD\s*=\s*"([^"]+)"/.exec(swText) || [])[1] || "";
    const rows = [
      { name: "Page (index.html)", got: pageBuild(), fix: "Upload index.html again." },
      { name: "Styles (style.css)", got: styleBuild(), fix: "Upload style.css again." },
      { name: "Code (app.js)", got: want, fix: "" },
      { name: "Store server (/api)", got: api ? String(api.build || "") : "", fix: api ? "Upload the new _worker.js (it is the store server on Cloudflare) and wait for the deploy to finish." : "The server did not answer. Open Cloudflare → your project → Deployments and look for a failed deploy." },
      { name: "Alert worker file (firebase-messaging-sw.js)", got: swFile, fix: "Upload firebase-messaging-sw.js again." },
    ];
    if (running) rows.push({ name: "Alert worker running on this device", got: running, fix: "Swipe the shop away completely and open it again; it updates by itself." });
    return rows;
  }
  return { want, quick, full };
})();

const Push = (() => {
  const SW_URL = "/firebase-messaging-sw.js";
  const SAVED = "ys_push_v1", ASKED = "ys_push_asked_v1", DEVICE = "ys_device_v1", OFF = "ys_push_off_v1";
  const ua = navigator.userAgent || "";
  const apple = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = () => { try { return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch { return false; } };
  const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const permission = () => (typeof Notification === "undefined" ? "denied" : Notification.permission);
  const changed = () => document.dispatchEvent(new CustomEvent("push:change"));
  const platformName = () => (/iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android phone" : /Windows/.test(ua) ? "Windows computer" : /Macintosh/.test(ua) ? "Mac" : /Linux|CrOS/.test(ua) ? "Linux computer" : "Device");

  // One stable id per browser, so signing in again never adds a second copy of the same phone.
  let memoryId = "";
  function deviceId() {
    let id = "";
    try { id = localStorage.getItem(DEVICE) || ""; } catch { /* storage blocked */ }
    if (!id) {
      id = memoryId || ("d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
      memoryId = id;
      try { localStorage.setItem(DEVICE, id); } catch { /* fine: lives for this visit only */ }
    }
    return id;
  }

  /* A notification belongs to ONE website address: the one where it was turned on. It shows that address under the message and opens that
     address when tapped. The store's real address is sayat.store, so notifications are only offered there. On the spare copy of the
     shop (the vercel.app / pages.dev address) the person is sent to sayat.store instead, and anything registered from the spare
     address is switched off, so nobody gets the same message twice. (To use a different domain, change PRIMARY_HOST.) */
  const PRIMARY_HOST = "sayat.store";
  const here = location.hostname.toLowerCase();
  const elsewhere = () => !!PRIMARY_HOST && here !== PRIMARY_HOST && here !== "www." + PRIMARY_HOST && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(here);
  const mainUrl = () => "https://" + PRIMARY_HOST + "/#/notifications";
  // The device record carries the address it was registered from, in front of the browser name ("@sayat.store Mozilla/5.0 …").
  const tagUa = () => ("@" + here + " " + ua).slice(0, 160);

  // signed-out | elsewhere (not on sayat.store) | install (iPhone/iPad outside the Home Screen) | unsupported | blocked | on | off
  function state() {
    const user = Auth.currentUser();
    if (!user) return "signed-out";
    if (elsewhere()) return "elsewhere";
    if (!supported()) return apple && !installed() ? "install" : "unsupported";
    if (permission() === "denied") return "blocked";
    const saved = readLS(SAVED, null);
    return permission() === "granted" && saved && saved.uid === user.uid && saved.token ? "on" : "off";
  }

  async function registerWorker() {
    try {
      const reg = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
      await navigator.serviceWorker.ready;
      return reg;
    } catch (err) {
      console.error("Notification worker failed:", err);
      throw new Error("The notification worker (firebase-messaging-sw.js) couldn't start. Make sure that file is uploaded next to index.html.");
    }
  }

  let moduleLoading = null;
  async function messaging() {
    if (!moduleLoading) moduleLoading = import("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js");
    let m;
    try { m = await moduleLoading; } catch (err) { moduleLoading = null; throw new Error("Couldn't load the notification tool. Check your internet and try again."); }
    return { m, instance: m.getMessaging(fbApp) };
  }

  function friendlyError(err) {
    const code = String((err && err.code) || ""), msg = String((err && err.message) || "");
    console.error("Push registration failed:", code, msg);
    if (/permission-blocked/.test(code)) return "Notifications are blocked for this website. Allow them in your browser's site settings, then try again.";
    if (/unsupported/.test(code)) return "This browser can't receive notifications.";
    if (/sw-registration|service-worker/.test(code)) return "The notification worker (firebase-messaging-sw.js) couldn't start. Make sure that file is uploaded next to index.html.";
    if (/token-subscribe-failed|token-unsubscribe-failed/.test(code) || /installations|registrations|API key|PERMISSION_DENIED/i.test(msg)) {
      return "Firebase refused to register this device. In Google Cloud → APIs & Services → Credentials, the browser API key must be allowed to use \"Firebase Installations API\" and \"FCM Registration API\" (or have no API restriction).";
    }
    return "Couldn't turn notifications on. Please try again.";
  }

  async function fetchToken() {
    const reg = await registerWorker();
    const { m, instance } = await messaging();
    if (typeof m.isSupported === "function" && !(await m.isSupported())) throw new Error("This browser can't receive notifications.");
    try { return await m.getToken(instance, { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg }); }
    catch (err) { throw new Error(friendlyError(err)); }
  }

  async function saveDevice(uid, token) {
    const prev = readLS(SAVED, null), now = Date.now();
    const since = prev && prev.uid === uid && prev.since ? prev.since : now;
    const myId = deviceId();
    await setDoc(doc(fbDb, "users", uid, "devices", myId), { token, platform: platformName(), createdAt: since, updatedAt: now, userAgent: tagUa() }, { merge: true });
    writeLS(SAVED, { uid, token, at: now, since });
    // Registered here, on sayat.store: drop this phone's OLD records (made before records carried an address, e.g. from the vercel.app copy),
    // so the same message isn't delivered twice. Only records of the same browser and without an address are touched.
    try {
      const all = await getDocs(collection(fbDb, "users", uid, "devices"));
      await Promise.all(all.docs.filter((d) => d.id !== myId && !/^@/.test(String((d.data() || {}).userAgent || "")) && String((d.data() || {}).userAgent || "") === ua.slice(0, 160)).map((d) => deleteDoc(d.ref)));
    } catch (err) { console.warn("Old device records were kept:", err && err.message); }
  }

  // Must be called from a tap/click: the browser only shows its "Allow notifications?" box for a real user action.
  async function enable() {
    const user = Auth.currentUser();
    if (!user) throw new Error("Please log in first.");
    const s = state();
    if (s === "elsewhere") throw new Error("Notifications are sent from sayat.store. Open sayat.store, log in, and turn them on there.");
    if (s === "install") throw new Error("On iPhone and iPad, first add this website to your Home Screen (Share → Add to Home Screen), open it from there, then turn notifications on.");
    if (s === "unsupported") throw new Error("This browser can't show notifications.");
    if (permission() === "denied") throw new Error("Notifications are blocked for this website. Allow them in your browser's site settings, then try again.");
    if (permission() !== "granted") {
      const answer = await Notification.requestPermission();
      if (answer !== "granted") {
        writeLS(ASKED, Date.now());
        throw new Error(answer === "denied" ? "Notifications were blocked. You can allow them later in your browser's site settings." : "Notifications weren't turned on.");
      }
    }
    const token = await fetchToken();
    if (!token) throw new Error("Couldn't turn notifications on. Please try again.");
    await saveDevice(user.uid, token);
    try { localStorage.removeItem(OFF); } catch { /* fine */ }
    changed();
    return true;
  }

  // Stop notifications on THIS device. The device document goes first: that is what makes the server stop sending to it.
  async function remove(uid) {
    if (uid) { try { await deleteDoc(doc(fbDb, "users", uid, "devices", deviceId())); } catch (err) { console.warn("Couldn't remove this device:", err && err.code); } }
    try { const { m, instance } = await messaging(); await m.deleteToken(instance); } catch (err) { /* the token may already be gone */ }
    try { localStorage.removeItem(SAVED); } catch { /* fine */ }
    changed();
  }
  // "Turn off" is remembered, so this phone is not switched on again by itself for this person.
  const disable = () => { const uid = (Auth.currentUser() || {}).uid; if (uid) writeLS(OFF, uid); return remove(uid); };
  // Signing out: this phone must stop receiving THAT person's notifications.
  function forget() { const saved = readLS(SAVED, null); return saved && saved.uid ? remove(saved.uid) : Promise.resolve(); }

  // Each time someone is signed in:
  //  - if this device was turned on for them, quietly renew its token (tokens change now and then) and make sure the server still has it;
  //  - if the phone has ALREADY allowed notifications for this website but this account isn't registered on it yet (allowed in the browser's
  //    own box, or a different account used it before), register it now, quietly. Only skipped when this person pressed "Turn off".
  let syncedFor = "";
  async function sync() {
    const user = Auth.currentUser();
    if (!user || syncedFor === user.uid || !supported()) return;
    // On the spare copy of the shop: switch off whatever was registered from here earlier, so only sayat.store sends notifications.
    if (elsewhere()) {
      const old = readLS(SAVED, null);
      if (old && old.uid === user.uid) { syncedFor = user.uid; try { await remove(user.uid); } catch (err) { console.warn("Spare-address notifications were kept:", err && err.message); } }
      return;
    }
    if (permission() !== "granted") return;
    const saved = readLS(SAVED, null);
    const mine = !!(saved && saved.uid === user.uid && saved.token);
    if (!mine && readLS(OFF, "") === user.uid) return;
    syncedFor = user.uid;
    try {
      const token = await fetchToken();
      if (!token) return;
      let missing = !mine;
      if (mine) { const snap = await getDoc(doc(fbDb, "users", user.uid, "devices", deviceId())); missing = !snap.exists(); }
      if (missing || token !== saved.token || Date.now() - (saved.at || 0) > 7 * 24 * 60 * 60 * 1000) { await saveDevice(user.uid, token); changed(); }
    } catch (err) { syncedFor = ""; console.warn("Push refresh skipped:", err && err.message); }
  }

  // What "Send a test" found, in plain words (used by the Notifications page and by the owner's Settings).
  function testResult(r) {
    r = r || {};
    const devices = Number(r.devices) || 0, sent = Number(r.sent) || 0, e = r.error || {};
    if (sent > 0) return { ok: true, text: `Test sent to ${sent} device${sent === 1 ? "" : "s"}. A notification should appear in a few seconds. If it doesn't, open your phone's Settings, then Apps, then your browser, then Notifications, and allow them (tips below).` };
    if (!devices) return { ok: false, text: "No phone or computer is registered for this account yet. Tap “Turn on” on this phone first, then send the test again." };
    if (r.removed) return { ok: false, text: "This device's notification address had expired, so it was removed. Tap “Turn off”, then “Turn on” again, then send the test." };
    const why = [e.code, e.message].filter(Boolean).join(": ");
    return { ok: false, text: "The message was prepared, but Google did not accept it" + (why ? " (" + why.slice(0, 220) + ")" : "") + ". Send a screenshot of this to the person who set up the website." };
  }

  // A friendly one-time question, never the browser's raw box: shown a few seconds after sign-in, not while paying or signing in,
  // and not again for 14 days once someone says "Not now".
  let offerTimer = 0, offerTries = 0;
  const hidePrompt = () => { const box = document.getElementById("pushPrompt"); if (box) box.hidden = true; };
  function offerSoon() {
    clearTimeout(offerTimer);
    offerTimer = setTimeout(offerNow, 9000);
  }
  function offerNow() {
    const box = document.getElementById("pushPrompt"); if (!box || !box.hidden) return;
    if (state() !== "off" || permission() === "denied") return;
    const asked = Number(readLS(ASKED, 0)) || 0;
    if (asked && Date.now() - asked < 14 * 24 * 60 * 60 * 1000) return;
    if (/^#\/(checkout|login|register|admin)/.test(location.hash) || document.querySelector("dialog[open]")) { if (++offerTries < 6) offerSoon(); return; }
    box.hidden = false;
  }
  function wirePrompt() {
    const yes = document.getElementById("pushPromptYes"), no = document.getElementById("pushPromptNo");
    yes?.addEventListener("click", async () => {
      yes.disabled = true;
      try { await enable(); toast("Notifications are on", "success"); }
      catch (err) { toast(err.message || "Couldn't turn notifications on.", "error", 7000); }
      yes.disabled = false; hidePrompt();
    });
    no?.addEventListener("click", () => { writeLS(ASKED, Date.now()); hidePrompt(); });
  }

  // The worker talks to the open page: "open this page" (a notification was tapped) and "a push just arrived".
  // For a push, the worker waits a moment for our answer { shown: true }: if the banner is up, the phone's own notification isn't needed.
  function listen() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.addEventListener("message", (e) => {
      const d = e.data || {};
      if (d.type === "ys-open") { const h = safeHash(d.hash); if (h) goTo(h); return; }
      if (d.type === "ys-push") {
        let shown = false;
        try { shown = Alerts.show({ nid: d.nid, title: d.title, body: d.body, link: d.link, tag: d.tag, type: d.ntype }); } catch (err) { console.warn("Banner failed:", err && err.message); }
        const port = e.ports && e.ports[0];
        if (port) { try { port.postMessage({ shown }); } catch { /* the worker stopped waiting */ } }
      }
    });
  }

  return { state, supported, enable, disable, forget, sync, offerSoon, wirePrompt, listen, hidePrompt, testResult, mainUrl, deviceCount: () => (readLS(SAVED, null) ? 1 : 0) };
})();

// Shared wording: the prepaid line on the product page and in the bag. Empty when the owner hasn't set a prepaid saving.
function prepaidNoteText(settings) {
  const save = Math.max(0, Number((settings || {}).prepaidDiscount) || 0);
  if (!save) return "";
  return `Save ${formatMoney(save)} instantly on Prepaid UPI/Card checkout` + ((settings || {}).prepaidPriority !== false ? " + Priority Dispatch." : ".");
}

/* ==========================================================================
   5c. THE BAG (slide-out drawer)
   One drawer for the whole shop. It reads the same Cart as the full bag page and checkout.
   ========================================================================== */
const Bag = (() => {
  const el = () => document.getElementById("bagDrawer");
  const isOpen = () => !!(el() && el().open);
  const lineKey = (row) => row && [row.dataset.id, row.dataset.variantId || "", row.dataset.customId || ""].join("|");

  function render() {
    const dlg = el(); if (!dlg) return;
    const settings = DB.getSettings();
    const items = Store.productsReady ? Cart.getItems() : [];
    const linesEl = dlg.querySelector("#bagLines"), tpl = document.getElementById("tpl-bag-line");
    // keep the keyboard focus on the same button after the list is redrawn
    const active = document.activeElement && dlg.contains(document.activeElement) ? document.activeElement : null;
    const focusKey = active ? lineKey(active.closest("[data-bag-line]")) : "", focusWhat = active ? (active.dataset.action || (active.matches("input") ? "input" : "")) : "";
    linesEl.innerHTML = "";
    let count = 0, subtotal = 0;
    items.forEach((it) => {
      count += it.quantity; subtotal += it.unitPrice * it.quantity;
      const node = tpl.content.cloneNode(true);
      const li = node.querySelector("[data-bag-line]");
      li.dataset.id = it.productId; li.dataset.variantId = it.variantId || ""; li.dataset.customId = it.customId || "";
      const href = buildHash("/product", { id: it.productId });
      node.querySelector('[data-field="link"]').href = href;
      const title = node.querySelector('[data-field="titleLink"]'); title.href = href; title.textContent = it.productName;
      const img = node.querySelector('[data-field="image"]'); if (it.image) { img.src = it.image; img.alt = it.productName; }
      const variant = it.variant ? [it.variant.color, it.variant.size].filter(Boolean).join(" / ") : "";
      node.querySelector('[data-field="variant"]').textContent = [variant, it.custom ? "Your design" : ""].filter(Boolean).join(" · ");
      const input = node.querySelector('[data-field="qty"]'); input.value = it.quantity; if (it.stock > 0) input.dataset.max = String(it.stock);
      node.querySelector('[data-field="lineTotal"]').textContent = formatMoney(it.unitPrice * it.quantity);
      const wasEl = node.querySelector('[data-field="mrp"]'), wasTotal = (Number(it.mrp) || 0) * it.quantity;
      if (wasEl && wasTotal > it.unitPrice * it.quantity) { wasEl.hidden = false; wasEl.textContent = formatMoney(wasTotal); }
      const note = node.querySelector('[data-field="notice"]');
      if (it.stock <= 0) { note.hidden = false; note.textContent = "Out of stock"; }
      else if (it.stock <= 3) { note.hidden = false; note.textContent = `Only ${it.stock} left`; }
      linesEl.appendChild(node);
    });
    wireDialogDismiss(dlg);

    dlg.querySelector("#bagCount").textContent = count ? `(${count})` : "";
    const empty = !items.length;
    dlg.querySelector("#bagEmpty").hidden = !empty || !Store.productsReady;
    dlg.querySelector("#bagFoot").hidden = empty;
    dlg.querySelector("#bagSubtotal").textContent = formatMoney(subtotal);

    // the free-shipping meter
    const threshold = Number(settings.freeShippingThreshold) || 0, allFree = items.length > 0 && items.every((i) => i.freeShipping);
    const perk = dlg.querySelector("#bagPerk");
    if (!empty && threshold > 0 && !allFree) {
      const left = Math.max(0, round2(threshold - subtotal)), pct = Math.min(100, Math.round((subtotal / threshold) * 100));
      perk.hidden = false;
      dlg.querySelector("#bagPerkText").textContent = left > 0 ? `You're ${formatMoney(left)} away from free shipping` : "You've unlocked free shipping";
      dlg.querySelector("#bagMeterFill").style.width = pct + "%";
      dlg.querySelector("#bagMeter").setAttribute("aria-valuenow", String(pct));
    } else perk.hidden = true;

    // the prepaid benefit (only when the owner set one)
    const note = prepaidNoteText(settings), prepaid = dlg.querySelector("#bagPrepaid");
    prepaid.hidden = empty || !note;
    if (note) dlg.querySelector("#bagPrepaidText").textContent = note;

    if (focusKey) {
      const row = Array.from(linesEl.children).find((r) => lineKey(r) === focusKey);
      const target = row && (focusWhat === "input" ? row.querySelector("input") : row.querySelector(`[data-action="${focusWhat}"]`));
      target?.focus({ preventScroll: true });
    }
  }

  function open() {
    const dlg = el();
    if (!dlg) { location.hash = buildHash("/cart"); return; }
    render();
    if (!dlg.open) openDialog(dlg);
  }
  const close = () => { const dlg = el(); if (dlg && dlg.open) closeDialog(dlg); };

  // Redraw while open whenever the bag or the shop's prices / stock change.
  document.addEventListener("cart:change", () => { if (isOpen()) render(); });
  document.addEventListener("db:change", (e) => { const k = e.detail && e.detail.key; if (isOpen() && (k === "products" || k === "settings")) render(); });

  // The bag links in the header and bottom bar open the drawer (on the bag and checkout pages they just go there).
  document.addEventListener("click", (e) => {
    const link = e.target.closest && e.target.closest("[data-open-bag]");
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (/^#\/(cart|checkout)/.test(location.hash)) return;
    e.preventDefault();
    open();
  });

  return { open, close, render, isOpen };
})();

/* ---- Startup: connect to Firebase (its download began at page load) and start the live data ---- */
const Backend = {
  // Returns { publicData, auth } — two promises the page waits on only when it needs them — or null if Firebase can't start.
  async start() {
    const banner = document.getElementById("appOffline");
    await initFirebase();
    if (!FIREBASE_READY) {
      if (banner) {
        banner.textContent = FIREBASE_ERROR
          ? "Firebase couldn't start: " + FIREBASE_ERROR + ". Check the Firebase values in config.js."
          : CONFIG_MISSING
            ? "The Firebase config was not found. Open config.js and paste your Firebase values into it."
            : "Some Firebase values in config.js are still empty or say PASTE_... Replace every one of them with your own value.";
        banner.hidden = false;
      }
      return null;
    }
    Auth.watchFirebaseAuth();
    return { publicData: startPublic(false).then(() => true), auth: Auth.ready };
  },
};

/* ---- A copy of the public shop data (settings, categories, published products) kept on the device ----
   On the next visit the shop is drawn from this copy at once, while the live data loads behind it (the page is
   redrawn only if something really changed). The logo + store name are kept separately so the header is right from the first paint. */
const BOOT_CACHE_KEY = "ys_boot_v1", BRAND_KEY = "ys_brand_v1";
const BOOT_CACHE_MAX_AGE = 14 * 24 * 60 * 60 * 1000;
// What the very first paint needs: store name, logo address + shape, announcement text. index.html's head script reads the same key.
const Brand = {
  data: (() => { try { return JSON.parse(localStorage.getItem(BRAND_KEY) || "null") || {}; } catch { return {}; } })(),
  save(patch) { Object.assign(this.data, patch); try { localStorage.setItem(BRAND_KEY, JSON.stringify(this.data)); } catch { /* storage blocked: harmless */ } },
};
function hydrateFromCache() {
  try {
    const c = JSON.parse(localStorage.getItem(BOOT_CACHE_KEY) || "null");
    if (!c || c.v !== 1 || !Array.isArray(c.products) || !Array.isArray(c.categories) || Date.now() - (Number(c.t) || 0) > BOOT_CACHE_MAX_AGE) return false;
    Store.settings = { ...defaultSettings(), ...(c.settings || {}) };
    Store.categories = c.categories.map(normalizeCategory);
    Store.products = c.products.map(normalizeProduct);
    Store.productsReady = true;   // drawn from the saved copy, but NOT confirmed: nothing is pruned until the live list arrives
    Store.settingsReady = true;
    return true;
  } catch { return false; }
}
function publicSignature() {
  try { return JSON.stringify([Store.settings, Store.categories, Store.products.filter((p) => p.status === "published")]); } catch { return ""; }
}
function saveBootCache() {
  if (!Store.productsConfirmed) return;
  try {
    const json = JSON.stringify({ v: 1, t: Date.now(), settings: Store.settings, categories: Store.categories, products: Store.products.filter((p) => p.status === "published") });
    if (json.length < 3000000) localStorage.setItem(BOOT_CACHE_KEY, json);
  } catch { /* storage full or blocked: the shop simply loads the normal way next time */ }
}

/* ==========================================================================
   6. CART & WISHLIST (guest-friendly: localStorage now, mergeable into a
   Firestore-backed per-user cart later without changing callers)
   ========================================================================== */
const Cart = (() => {
  function raw() { return readLS(LS_KEYS.cart, []); }
  function set(items) { writeLS(LS_KEYS.cart, items); document.dispatchEvent(new CustomEvent("cart:change")); }

  // A printed product is a different line each time (every design is unique).
  const lineKey = (productId, variantId, customId) => productId + "::" + (variantId || "") + "::" + (customId || "");
  const keyOf = (it) => lineKey(it.productId, it.variantId, it.custom && it.custom.id);
  // Printing the back side costs extra (set per product in the admin panel).
  function customExtra(product, custom) { return custom && custom.back ? Math.max(0, Number(product.pod && product.pod.backExtra) || 0) : 0; }

  function getItems() {
    return raw().map((it) => {
      const p = DB.getProductById(it.productId);
      if (!p) return null;
      const variant = it.variantId ? p.variants.find((v) => v.variantId === it.variantId) : null;
      if (it.variantId && !variant) return null;
      const stock = variant ? variant.stock : p.stock;
      const extra = customExtra(p, it.custom);
      return {
        productId: p.id, variantId: it.variantId || null, product: p, variant,
        custom: it.custom || null, customId: (it.custom && it.custom.id) || null,
        quantity: Math.min(it.quantity, Math.max(stock, 0)) || it.quantity,
        unitPrice: (variant ? variant.price : p.price) + extra,
        mrp: (variant ? variant.mrp : p.mrp) + extra,
        discountPercent: variant ? variant.discountPercent ?? p.discountPercent : p.discountPercent,
        codAvailable: p.codAvailable && !it.custom, codHandlingFee: p.codHandlingFee,
        freeShipping: p.freeShipping, shippingCharge: p.shippingCharge,
        stock, productName: p.name, image: (it.custom && it.custom.mockupFront) || (variant && variant.images && variant.images[0]) || (p.images[0] && p.images[0].url) || "",
      };
    }).filter(Boolean);
  }

  // The badge counts only lines that still exist in the shop (a product that was deleted / unpublished no longer counts),
  // and shows nothing until the catalogue is known, so it never flashes a wrong number.
  function count() {
    if (!Store.productsReady) return 0;
    return getItems().reduce((s, it) => s + (Number(it.quantity) || 0), 0);
  }
  // Once the server has confirmed the catalogue, forget lines whose product (or size/colour) no longer exists.
  function prune() {
    if (!Store.productsConfirmed) return;
    const items = raw();
    const kept = items.filter((it) => {
      const p = DB.getProductById(it.productId);
      return !!p && (!it.variantId || p.variants.some((v) => v.variantId === it.variantId));
    });
    if (kept.length !== items.length) set(kept);
  }

  function add(productId, variantId, quantity = 1, custom = null) {
    const items = raw();
    const key = lineKey(productId, variantId, custom && custom.id);
    const existing = items.find((it) => keyOf(it) === key);
    if (existing) existing.quantity += quantity;
    else items.push({ productId, variantId: variantId || null, quantity, ...(custom ? { custom } : {}) });
    set(items);
  }
  function setQuantity(productId, variantId, quantity, customId = null) {
    let items = raw();
    const key = lineKey(productId, variantId, customId);
    if (quantity <= 0) items = items.filter((it) => keyOf(it) !== key);
    else { const line = items.find((it) => keyOf(it) === key); if (line) line.quantity = quantity; }
    set(items);
  }
  function remove(productId, variantId, customId = null) { setQuantity(productId, variantId, 0, customId); }
  function clear() { set([]); }
  function replaceForBuyNow(productId, variantId, quantity, custom = null) { writeLS(LS_KEYS.cart + "_buynow", [{ productId, variantId, quantity, ...(custom ? { custom } : {}) }]); }
  // Buy Now lives in its own storage key and never touches the cart. It is kept until the order is placed (so a refresh doesn't lose it).
  function peekBuyNow() { return readLS(LS_KEYS.cart + "_buynow", null); }
  function clearBuyNow() { try { localStorage.removeItem(LS_KEYS.cart + "_buynow"); } catch { /* ignore */ } }

  return { getItems, count, prune, add, setQuantity, remove, clear, replaceForBuyNow, peekBuyNow, clearBuyNow, customExtra };
})();

const Wishlist = (() => {
  function raw() { return readLS(LS_KEYS.wishlist, []); }
  function set(ids) { writeLS(LS_KEYS.wishlist, ids); document.dispatchEvent(new CustomEvent("wishlist:change")); }
  function has(productId) { return raw().includes(productId); }
  function toggle(productId) {
    const ids = raw();
    const i = ids.indexOf(productId);
    if (i === -1) { ids.push(productId); set(ids); return true; }
    ids.splice(i, 1); set(ids); return false;
  }
  function remove(productId) { set(raw().filter((id) => id !== productId)); }
  function getProducts() { return raw().map((id) => DB.getProductById(id)).filter(Boolean); }
  // Counts only products that are still in the shop; nothing is shown until the catalogue is known.
  function count() { return Store.productsReady ? getProducts().length : 0; }
  function prune() {
    if (!Store.productsConfirmed) return;
    const ids = raw();
    const kept = ids.filter((id) => !!DB.getProductById(id));
    if (kept.length !== ids.length) set(kept);
  }
  return { has, toggle, remove, count, prune, getProducts };
})();

const RecentlyViewed = (() => {
  const LIMIT = 12;
  function raw() { return readLS(LS_KEYS.recentlyViewed, []); }
  function add(productId) {
    let ids = raw().filter((id) => id !== productId);
    ids.unshift(productId);
    writeLS(LS_KEYS.recentlyViewed, ids.slice(0, LIMIT));
  }
  function getProducts() { return raw().map((id) => DB.getProductById(id)).filter(Boolean); }
  function clear() { writeLS(LS_KEYS.recentlyViewed, []); }
  return { add, getProducts, clear };
})();

/* ==========================================================================
   7. ROUTER
   Hash-based: #/path?query=value. Each route clones its <template> into
   #app (public) or #adminApp (admin), toggles which chrome is visible,
   sets the tab title, applies auth/admin gating, then calls that page's
   controller so it can fetch/render its own data.
   ========================================================================== */
const ROUTES = {
  "/": { tpl: "page-home", mode: "public", controller: "home" },
  "/products": { tpl: "page-products", mode: "public", controller: "products" },
  "/category": { tpl: "page-category", mode: "public", controller: "category" },
  "/search": { tpl: "page-search", mode: "public", controller: "search" },
  "/product": { tpl: "page-product", mode: "public", controller: "productDetails" },
  "/cart": { tpl: "page-cart", mode: "public", controller: "cart" },
  "/checkout": { tpl: "page-checkout", mode: "public", controller: "checkout" },
  "/login": { tpl: "page-login", mode: "public", controller: "login" },
  "/register": { tpl: "page-register", mode: "public", controller: "register" },
  "/profile": { tpl: "page-profile", mode: "public", controller: "profile" },
  "/addresses": { tpl: "page-addresses", mode: "public", controller: "addresses" },
  "/wishlist": { tpl: "page-wishlist", mode: "public", controller: "wishlist" },
  "/orders": { tpl: "page-orders", mode: "public", controller: "orders" },
  "/order-details": { tpl: "page-order-details", mode: "public", controller: "orderDetails" },
  "/reviews": { tpl: "page-reviews", mode: "public", controller: "reviews" },
  "/help": { tpl: "page-help", mode: "public", controller: "help" },
  "/notifications": { tpl: "page-notifications", mode: "public", controller: "notifications" },
  "/messages": { tpl: "page-messages", mode: "public", controller: "messages" },
  "/admin": { tpl: "page-admin-dashboard", mode: "admin", controller: "adminDashboard" },
  "/admin/products": { tpl: "page-admin-products", mode: "admin", controller: "adminProducts" },
  "/admin/add-product": { tpl: "page-admin-add-product", mode: "admin", controller: "adminProductForm" },
  "/admin/edit-product": { tpl: "page-admin-edit-product", mode: "admin", controller: "adminProductForm" },
  "/admin/orders": { tpl: "page-admin-orders", mode: "admin", controller: "adminOrders" },
  "/admin/order-details": { tpl: "page-admin-order-details", mode: "admin", controller: "adminOrderDetails" },
  "/admin/customers": { tpl: "page-admin-customers", mode: "admin", controller: "adminCustomers" },
  "/admin/messages": { tpl: "page-admin-messages", mode: "admin", controller: "adminMessages" },
  "/admin/reviews": { tpl: "page-admin-reviews", mode: "admin", controller: "adminReviews" },
  "/admin/inventory": { tpl: "page-admin-inventory", mode: "admin", controller: "adminInventory" },
  "/admin/categories": { tpl: "page-admin-categories", mode: "admin", controller: "adminCategories" },
  "/admin/homepage": { tpl: "page-admin-homepage", mode: "admin", controller: "adminHomepage" },
  "/admin/settings": { tpl: "page-admin-settings", mode: "admin", controller: "adminSettings" },
};

function parseHash() {
  let hash = location.hash.replace(/^#/, "");
  if (!hash) hash = "/";
  let [pathAndSub, queryStr] = hash.split("?");
  const segments = pathAndSub.split("/").filter(Boolean);
  let path = "/" + segments.join("/");
  let sub = null;
  // /help/<section> — the only route with an extra path segment (in-page anchors)
  if (segments[0] === "help" && segments[1]) { path = "/help"; sub = segments[1]; }
  // /messages/new and /messages/<conversation id>
  if (segments[0] === "messages" && segments[1]) { path = "/messages"; sub = segments[1]; }
  if (!ROUTES[path]) path = "/help".startsWith(path) ? path : path; // no-op, keeps intent explicit
  const params = new URLSearchParams(queryStr || "");
  return { path, sub, params };
}

function buildHash(path, params) {
  const qs = params && Object.keys(params).length
    ? "?" + Object.entries(params).filter(([, v]) => v != null && v !== "").map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")
    : "";
  return "#" + path + qs;
}

// Go to a hash route even if we're already on it (a plain assignment wouldn't re-render then).
function goTo(hash) { if (location.hash === hash) navigate(); else location.hash = hash; }

function setActiveNav(mode, navKey) {
  const scope = mode === "admin" ? "#adminSidebar" : "#bottomNav, .category-nav";
  $$(`${scope} [data-nav-key]`, document).forEach((a) => {
    const active = a.dataset.navKey === navKey;
    a.classList.toggle("is-active", active);
    if (active) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
}

function mountAuthGate(host, requiresAuth) {
  const gate = host.querySelector("#authGate");
  const content = host.querySelector("#pageContent");
  if (!gate || !content) return true; // page has no gate — nothing to do
  if (requiresAuth && !Auth.currentUser()) { gate.hidden = false; content.hidden = true; return false; }
  gate.hidden = true; content.hidden = false; return true;
}

let currentTeardown = null;

// navigate() draws the page for the current address. navigate({ keepScroll: true }) redraws the same page where the visitor is
// (used when fresh shop data arrives after the first screen was drawn from the saved copy). Used as a hashchange listener it gets an Event, which is ignored.
function navigate(opts) {
  const keepScroll = !!(opts && opts.keepScroll === true);
  const scrollY = keepScroll ? window.scrollY : 0;
  if (typeof currentTeardown === "function") { try { currentTeardown(); } catch { /* ignore */ } }
  currentTeardown = null;
  const toTop = () => window.scrollTo(0, scrollY);

  const { path, sub, params } = parseHash();
  const route = ROUTES[path] || ROUTES["/"];
  const tpl = document.getElementById(route.tpl);
  // Account pages (and the product page's "write a review" check) need the shopper's orders/addresses; wait for them if still loading.
  if (Auth.userDataPending() && route.mode !== "admin" && (tpl.dataset.requiresAuth === "true" || route.tpl === "page-product")) {
    const hashNow = location.hash;
    $("#app").innerHTML = '<div class="container" style="padding:4rem 0;text-align:center"><span class="spinner" aria-hidden="true"></span></div>';
    Auth.userDataReady().then(() => { if (location.hash === hashNow) navigate(); });
    return;
  }
  const publicChrome = $("#publicChrome");
  const adminChrome = $("#adminChrome");
  const isAdminRoute = route.mode === "admin";

  publicChrome.hidden = isAdminRoute;
  adminChrome.hidden = !isAdminRoute;
  const filterPanel = $("#filterPanel");
  if (filterPanel) closeSheet(filterPanel, $("#filterBackdrop"));
  $("#accountDropdown") && ($("#accountDropdown").hidden = true);
  Bag.close();
  document.body.classList.remove("nav-open");

  if (isAdminRoute) {
    const gateEl = $("#adminGate"), shell = $("#adminShell"), gateText = $("#adminGateText"), gateHome = $("#adminGateHome");
    const user = Auth.currentUser();
    if (!user || !user.isAdmin) {
      gateEl.hidden = false; shell.hidden = true;
      gateText.textContent = user ? "This account doesn't have admin access." : "Please sign in with an admin account.";
      gateHome.hidden = false;
      document.title = "Admin – " + STORE_NAME;
      return;
    }
    gateEl.hidden = true; shell.hidden = false;
    const host = $("#adminApp");
    host.innerHTML = "";
    host.appendChild(tpl.content.cloneNode(true));
    // Dialogs live inside the page template, so their X / Done / Cancel buttons must be wired on every admin page too.
    wireDialogDismiss(host);
    document.title = (tpl.dataset.title || STORE_NAME);
    setActiveNav("admin", tpl.dataset.nav || "");
    $("#adminUserEmail") && ($("#adminUserEmail").textContent = user.email);
    toTop();
    currentTeardown = PageControllers[route.controller]?.(host, params, sub) || null;
    return;
  }

  const host = $("#app");
  host.innerHTML = "";
  host.classList.toggle("page--quiet", keepScroll);   // a silent redraw doesn't replay the fade-in
  host.appendChild(tpl.content.cloneNode(true));
  fillStoreName(host);
  document.title = tpl.dataset.title || STORE_NAME;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && tpl.dataset.desc) metaDesc.setAttribute("content", tpl.dataset.desc);
  const metaRobots = document.querySelector('meta[name="robots"]');
  if (metaRobots) metaRobots.setAttribute("content", tpl.dataset.robots || "index,follow");
  setActiveNav("public", tpl.dataset.nav || "");

  const requiresAuth = tpl.dataset.requiresAuth === "true";
  const shown = mountAuthGate(host, requiresAuth);
  wireDialogDismiss(host);
  updateHeaderBadges();
  updateAccountMenu();
  toTop();
  if (shown) currentTeardown = PageControllers[route.controller]?.(host, params, sub) || null;
  else { const loginLink = host.querySelector("[data-login-link]"); if (loginLink) loginLink.href = buildHash("/login", { next: path }); }
  if (keepScroll) toTop();
}

window.addEventListener("hashchange", navigate);

/* ==========================================================================
   8. GLOBAL CHROME + ONE APP-WIDE DELEGATED ACTION HANDLER
   Wired once at bootstrap (header/footer/bottom-nav/sidebar never get
   destroyed, so they're never re-wired). Page-specific forms are wired by
   each page controller directly on its own freshly-cloned elements, which
   is safe with no cleanup needed since they're destroyed on next navigate.
   ========================================================================== */
function updateHeaderBadges() {
  const cartCount = Cart.count(), wishCount = Wishlist.count();
  $$("[data-cart-count]").forEach((el) => { el.textContent = cartCount; el.hidden = cartCount === 0; });
  $$("[data-wishlist-count]").forEach((el) => { el.textContent = wishCount; el.hidden = wishCount === 0; });
  // the bell (unseen notifications), "Messages" (conversations with a new reply) and the admin's inbox badge
  const user = Auth.currentUser();
  const show = (sel, n) => $$(sel).forEach((el) => { el.textContent = n > 99 ? "99+" : String(n); el.hidden = n === 0; });
  show("[data-notif-count]", user ? Inbox.unreadCount() : 0);
  show("[data-msg-count]", user ? Inbox.unreadTicketCount() : 0);
  show('[data-admin-badge="unreadMessages"]', user && user.isAdmin ? Inbox.adminUnreadCount() : 0);
}
document.addEventListener("cart:change", updateHeaderBadges);
document.addEventListener("wishlist:change", updateHeaderBadges);

function updateAccountMenu() {
  const user = Auth.currentUser();
  $$("[data-guest-only]").forEach((el) => (el.hidden = !!user));
  $$("[data-auth-only]").forEach((el) => (el.hidden = !user));
  $$("[data-account-label]").forEach((el) => (el.textContent = user ? (user.fullName || "Account").split(" ")[0] : "Account"));
  $$("[data-user-name]").forEach((el) => (el.textContent = user?.fullName || ""));
  $$("[data-user-email]").forEach((el) => (el.textContent = user?.email || ""));
}

function applyStoreName() {
  // Until the shop's settings are known (saved copy or live), the header keeps its brand hidden (html[data-brand="pending"]),
  // so the built-in stand-in logo never flashes before the real logo.
  if (!Store.settingsReady) return;
  const settings = DB.getSettings();
  const name = settings.storeName || STORE_NAME;
  $$("[data-store-name]").forEach((el) => (el.textContent = name));
  applyLogo(settings.logo, name);   // also lifts the "brand hidden" state once the logo is known
  applyAnnouncement();
  fillContactLinks($(".site-footer"));
  Brand.save({ name, ann: String(settings.announcementText || "").trim() });
}

// The store name inside a freshly drawn page (the hero's "SayatX · Originals" label, etc.)
function fillStoreName(scope) {
  if (!Store.settingsReady) return;
  const name = DB.getSettings().storeName || STORE_NAME;
  scope.querySelectorAll("[data-store-name]").forEach((el) => (el.textContent = name));
}

// The thin line above the header: text (and an optional link) set in Admin -> Settings. Empty text hides it.
function applyAnnouncement() {
  if (!Store.settingsReady) return;
  const bar = $("#announceBar"), textEl = $("#announceText");
  if (!bar || !textEl) return;
  const settings = DB.getSettings();
  const text = String(settings.announcementText || "").trim();
  bar.hidden = !text;
  if (!text) return;
  const href = bannerHref(settings.announcementLink);
  const same = href ? textEl.firstElementChild && textEl.firstElementChild.getAttribute("href") === href && textEl.textContent === text : !textEl.firstElementChild && textEl.textContent === text;
  if (same) return;
  textEl.textContent = "";
  if (href) {
    const a = document.createElement("a");
    a.href = href; a.textContent = text;
    if (/^https?:/i.test(href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
    textEl.appendChild(a);
  } else textEl.textContent = text;
}

// A banner/announcement link may be typed the old way ("/products.html"), as a store route ("#/products" or "/products") or as a full web address.
function bannerHref(raw) {
  let u = String(raw || "").trim();
  if (!u) return "";
  if (/^(https?:)?\/\//i.test(u) || /^(mailto:|tel:)/i.test(u)) return u;
  if (u.startsWith("#")) return u.startsWith("#/") ? u : "#/" + u.slice(1);
  u = u.replace(/\.html?(?=$|[?#])/i, "");
  if (u === "/" || u === "/index") return "#/";
  return u.startsWith("/") ? "#" + u : "#/" + u;
}

// Fills the e-mail / phone / WhatsApp lines (footer, Help page) from Admin -> Settings; a line with nothing saved stays hidden.
function fillContactLinks(scope) {
  if (!scope) return false;
  const settings = DB.getSettings();
  const digits = (v) => { let d = String(v || "").replace(/\D/g, ""); if (d.length === 12 && d.startsWith("91")) d = d.slice(2); else if (d.length === 11 && d.startsWith("0")) d = d.slice(1); return d; };
  const makers = {
    supportEmail: (v) => ({ text: v, href: "mailto:" + v }),
    supportPhone: (v) => { const d = digits(v); return d ? { text: "+91 " + d, href: "tel:+91" + d } : null; },
    supportWhatsapp: (v) => { const d = digits(v); return d ? { text: "Chat on WhatsApp", href: "https://wa.me/91" + d } : null; },
  };
  let any = false;
  Object.entries(makers).forEach(([key, make]) => {
    const raw = String(settings[key] || "").trim();
    const info = raw ? make(raw) : null;
    scope.querySelectorAll(`[data-setting-wrap="${key}"]`).forEach((wrap) => {
      wrap.hidden = !info;
      if (!info) return;
      any = true;
      const a = wrap.querySelector(`[data-setting="${key}"]`);
      if (a) { a.textContent = info.text; a.href = info.href; }
    });
  });
  return any;
}

// The logo saved in Admin -> Settings replaces the little bag icon next to the store name (header, footer, admin bar) and the browser-tab icon.
const DEFAULT_BRAND_MARK = $$(".brand__mark")[0] ? $$(".brand__mark")[0].innerHTML : "";
let probingLogo = "", brokenLogo = "";
function applyLogo(url, name) {
  // For a returning visitor index.html's head script already painted the saved logo (html[data-logo] + --brand-logo) before this file ran.
  // A first-time visitor sees no brand at all (html[data-brand="pending"]) until the logo has loaded, so the built-in stand-in never flashes.
  const root = document.documentElement;
  const reveal = () => root.setAttribute("data-brand", "ready");
  const widthFor = (ratio) => Math.min(130, Math.max(24, Math.round(36 * ratio))) + "px";
  if (url && url !== brokenLogo) {
    const cssUrl = 'url("' + String(url).replace(/["\\\n\r]/g, "") + '")';
    if (root.style.getPropertyValue("--brand-logo") !== cssUrl) root.style.setProperty("--brand-logo", cssUrl);
    root.setAttribute("data-logo", "1");
    if (Brand.data.logo === url && Number(Brand.data.ratio) > 0) {
      root.style.setProperty("--brand-logo-w", widthFor(Number(Brand.data.ratio)));
      reveal();
    } else if (probingLogo !== url) {
      // First time this device meets this logo: learn its shape (so next visit leaves exactly the right room) and wait for it, but never for long.
      probingLogo = url;
      Brand.save({ logo: url, ratio: 0 });
      root.style.removeProperty("--brand-logo-w");
      const probe = new Image();
      probe.onload = () => {
        probingLogo = "";
        if (probe.naturalWidth && probe.naturalHeight) {
          const ratio = probe.naturalWidth / probe.naturalHeight;
          root.style.setProperty("--brand-logo-w", widthFor(ratio));
          Brand.save({ logo: url, ratio });
        }
        reveal();
      };
      probe.onerror = () => { probingLogo = ""; brokenLogo = url; root.removeAttribute("data-logo"); root.style.removeProperty("--brand-logo"); reveal(); };
      setTimeout(reveal, 2500);
      probe.src = url;
    }
  } else {
    root.removeAttribute("data-logo");
    root.style.removeProperty("--brand-logo"); root.style.removeProperty("--brand-logo-w");
    Brand.save({ logo: "", ratio: 0 });
    reveal();
  }
  $$(".brand__mark").forEach((mark) => {
    if (url) {
      if (mark.dataset.logo === url) return;
      mark.dataset.logo = url; mark.classList.add("brand__mark--logo");
      mark.innerHTML = "";
      const img = document.createElement("img");
      img.src = url; img.alt = ""; img.decoding = "async";
      img.onerror = () => { delete mark.dataset.logo; mark.classList.remove("brand__mark--logo"); mark.innerHTML = DEFAULT_BRAND_MARK; root.removeAttribute("data-logo"); };
      mark.appendChild(img);
    } else if (mark.dataset.logo) {
      delete mark.dataset.logo; mark.classList.remove("brand__mark--logo"); mark.innerHTML = DEFAULT_BRAND_MARK;
    }
  });
  let icon = document.querySelector('link[rel="icon"]');
  if (url) {
    if (!icon) { icon = document.createElement("link"); icon.rel = "icon"; document.head.appendChild(icon); }
    icon.href = url;
  }
}

function populateCategoryNav() {
  const list = $("#categoryNavList");
  if (!list) return;
  const tree = DB.getCategoryTree();
  const extra = tree.flatMap((c) => [c, ...c.subcategories]).slice(0, 8);
  list.innerHTML = '<li class="category-nav__item"><a class="category-nav__link" href="' + buildHash("/products") + '">All products</a></li>'
    + extra.map((c) => `<li class="category-nav__item"><a class="category-nav__link" href="${buildHash("/category", { slug: c.slug })}">${escapeHtml(c.name)}</a></li>`).join("");
}

// ---- Recent / suggested searches ----
function recentSearches() { return readLS(LS_KEYS.recentSearches, []); }
function addRecentSearch(term) {
  term = term.trim(); if (!term) return;
  const list = [term, ...recentSearches().filter((t) => t.toLowerCase() !== term.toLowerCase())].slice(0, 8);
  writeLS(LS_KEYS.recentSearches, list);
}
function clearRecentSearches() { writeLS(LS_KEYS.recentSearches, []); }

function wireHeaderSearch() {
  const toggle = $("#searchToggle"), form = $("#headerSearch"), back = $("#searchBack"), input = $("#searchInput"),
    clearBtn = $("#searchClear"), panel = $("#searchPanel"), recentWrap = $("#recentSearches"), recentList = $("#recentSearchList"),
    suggWrap = $("#searchSuggestions"), suggList = $("#suggestionList"), noResults = $("#searchNoResults"), noResultsTerm = $("#searchNoResultsTerm");
  if (!form) return;

  toggle?.addEventListener("click", () => {
    form.style.display = "flex"; toggle.setAttribute("aria-expanded", "true"); input.focus();
  });
  back?.addEventListener("click", () => { form.style.display = ""; panel.hidden = true; toggle?.setAttribute("aria-expanded", "false"); });

  function renderPanel(term) {
    const recents = recentSearches();
    recentWrap.hidden = !(!term && recents.length);
    if (!term && recents.length) {
      recentList.innerHTML = recents.map((t) => searchItemHtml(t, "clock", true)).join("");
    }
    if (term) {
      const matches = DB.getProducts({ q: term }).slice(0, 6);
      suggWrap.hidden = matches.length === 0;
      noResults.hidden = matches.length !== 0;
      noResultsTerm.textContent = term;
      suggList.innerHTML = matches.map((p) => searchItemHtml(p.name, "search", false, p.id)).join("");
    } else { suggWrap.hidden = true; noResults.hidden = true; }
    panel.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }
  function searchItemHtml(text, icon, removable, productId) {
    const href = productId ? buildHash("/product", { id: productId }) : buildHash("/search", { q: text });
    return `<li class="search-list__item">
      <a class="search-list__link" href="${href}" data-term="${escapeHtml(text)}">
        <span class="search-list__icon">${useIcon(icon)}</span><span class="search-list__text">${escapeHtml(text)}</span>
      </a>${removable ? `<button class="icon-btn search-list__remove" type="button" data-remove-recent="${escapeHtml(text)}" aria-label="Remove">${useIcon("x", "sm")}</button>` : ""}
    </li>`;
  }

  const onInput = debounce(() => {
    clearBtn.hidden = !input.value;
    renderPanel(input.value.trim());
  }, 180);
  input.addEventListener("input", onInput);
  input.addEventListener("focus", () => renderPanel(input.value.trim()));
  clearBtn?.addEventListener("click", () => { input.value = ""; clearBtn.hidden = true; input.focus(); renderPanel(""); });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const term = input.value.trim();
    if (!term) return;
    addRecentSearch(term);
    location.hash = buildHash("/search", { q: term });
    panel.hidden = true; form.style.display = "";
  });
  panel.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-term]");
    if (link) { addRecentSearch(link.dataset.term); panel.hidden = true; form.style.display = ""; return; }
    const removeBtn = e.target.closest("[data-remove-recent]");
    if (removeBtn) {
      e.preventDefault();
      writeLS(LS_KEYS.recentSearches, recentSearches().filter((t) => t !== removeBtn.dataset.removeRecent));
      renderPanel(input.value.trim());
    }
  });
  $("#clearRecentSearches")?.addEventListener("click", () => { clearRecentSearches(); renderPanel(""); });
  document.addEventListener("click", (e) => {
    if (!form.contains(e.target) && !toggle?.contains(e.target)) { panel.hidden = true; if (window.innerWidth < 768) form.style.display = ""; }
  });
}

function useIcon(name, size) {
  return `<svg class="icon icon--${size || "sm"}" width="16" height="16" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

function wireAccountMenu() {
  const btn = $("#accountBtn"), panel = $("#accountDropdown");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const open = panel.hidden;
    panel.hidden = !open; btn.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", (e) => { if (!$("#accountMenu").contains(e.target)) { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
}

// Tells the person exactly why the admin check failed and what to fix.
function adminDeniedMessage(check) {
  if (check.error && /permission|denied/i.test(check.error)) {
    return "Firestore is blocking the admin check. In Firebase → Firestore Database → Rules, paste the firestore.rules text from the top of app.js and press Publish. Then try again.";
  }
  if (check.error) return "The admin check failed (" + check.error + "). Check your internet connection and try again.";
  return `Login worked, but this account is not an admin yet. In Firebase → Firestore Database, open the admins collection and make sure there is a document whose Document ID is exactly: ${check.uid}  (copy it from Authentication → Users → User UID for this email).`;
}

function wireAdminEntry() {
  const trigger = $("#adminTrigger");
  const modal = $("#adminLoginModal");
  if (!trigger || !modal) return;
  let clicks = 0, resetTimer;
  trigger.addEventListener("click", () => {
    clicks += 1;
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => (clicks = 0), 2500);
    if (clicks >= 10) { clicks = 0; openDialog(modal); }
  });
  $("#adminLoginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("#adminEmail").value.trim(), password = $("#adminPassword").value;
    const errorEl = $("#adminLoginError"), submitBtn = $("#adminLoginSubmit");
    submitBtn.disabled = true;
    try {
      const user = await Auth.signIn(email, password);
      if (!user.isAdmin) { const why = adminDeniedMessage(Auth.adminCheck()); await Auth.signOut(); throw new Error(why); }
      errorEl.hidden = true; closeDialog(modal); $("#adminLoginForm").reset();
      goTo(buildHash("/admin"));
    } catch (err) { errorEl.textContent = err.message; errorEl.hidden = false; }
    finally { submitBtn.disabled = false; }
  });
}

function wireMobileFilters(host) {
  const openBtn = host.querySelector("#openFilters"), panel = host.querySelector("#filterPanel"),
    closeBtn = host.querySelector("#closeFilters"), backdrop = host.querySelector("#filterBackdrop");
  if (!openBtn || !panel) return;
  openBtn.addEventListener("click", () => { openSheet(panel, backdrop); openBtn.setAttribute("aria-expanded", "true"); });
  const close = () => { closeSheet(panel, backdrop); openBtn.setAttribute("aria-expanded", "false"); };
  closeBtn?.addEventListener("click", close);
  backdrop?.addEventListener("click", close);
}

function wireAdminChrome() {
  const menuBtn = $("#adminMenuBtn"), sidebar = $("#adminSidebar"), closeBtn = $("#adminSidebarClose"), backdrop = $("#adminBackdrop");
  menuBtn?.addEventListener("click", () => { sidebar.dataset.open = "true"; backdrop.hidden = false; menuBtn.setAttribute("aria-expanded", "true"); });
  const close = () => { sidebar.dataset.open = "false"; backdrop.hidden = true; menuBtn?.setAttribute("aria-expanded", "false"); };
  closeBtn?.addEventListener("click", close);
  backdrop?.addEventListener("click", close);
  $("#adminSidebar")?.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
  $("#adminSignOut")?.addEventListener("click", () => { Auth.signOut().then(() => goTo(buildHash("/"))).catch((err) => toast(err.message, "error")); });
  $("#adminGateHome")?.addEventListener("click", (e) => { e.preventDefault(); location.hash = buildHash("/"); });
}

function wireGlobalActions() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;

    // ---- Wishlist toggle: works on product cards anywhere (home, listing,
    // product page, wishlist page) ----
    if (action === "toggle-wishlist") {
      const card = btn.closest("[data-product-card], .product__info, [data-wishlist-card]");
      const id = card?.dataset.id || btn.dataset.id;
      if (!id) return;
      const nowOn = Wishlist.toggle(id);
      btn.setAttribute("aria-pressed", String(nowOn));
      toast(nowOn ? "Added to your wishlist" : "Removed from your wishlist");
      if (card?.hasAttribute("data-wishlist-card") && !nowOn) card.remove();
      return;
    }

    if (action === "quick-add") {
      const card = btn.closest("[data-product-card]");
      const id = card?.dataset.id;
      const product = id && DB.getProductById(id);
      if (!product) return;
      if (product.hasVariants || (product.pod && product.pod.enabled)) { location.hash = buildHash("/product", { id }); return; }
      Cart.add(id, null, 1);
      Bag.open();
      return;
    }

    // The X on a wishlist card.
    if (action === "remove-wishlist") {
      const card = btn.closest("[data-wishlist-card]");
      const id = card?.dataset.id || btn.dataset.id;
      if (!id) return;
      Wishlist.remove(id);
      card?.remove();
      toast("Removed from your wishlist");
      return;
    }

    if (action === "move-to-cart") {
      const card = btn.closest("[data-wishlist-card]");
      const id = card?.dataset.id;
      const product = id && DB.getProductById(id);
      if (!product) return;
      if (product.hasVariants || (product.pod && product.pod.enabled)) { location.hash = buildHash("/product", { id }); return; }
      Cart.add(id, null, 1); Wishlist.remove(id); card.remove();
      toast("Moved to your bag", "success");
      return;
    }

    if (action === "remove-item" || action === "move-to-wishlist") {
      const row = btn.closest("[data-cart-item]");
      const { id: pid, variantId, customId } = row.dataset;
      if (action === "move-to-wishlist") Wishlist.toggle(pid);
      Cart.remove(pid, variantId || null, customId || null);
      row.remove();
      toast(action === "move-to-wishlist" ? "Moved to your wishlist" : "Removed from your bag");
      document.dispatchEvent(new CustomEvent("cart:linechange"));
      return;
    }

    if (action === "qty-increase" || action === "qty-decrease") {
      const wrap = btn.closest("[data-qty]");
      const input = wrap.querySelector("input");
      const min = Number(input.min) || 1;
      const max = input.dataset.max ? Number(input.dataset.max) : Infinity;
      let val = clamp((Number(input.value) || min) + (action === "qty-increase" ? 1 : -1), min, max);
      input.value = val;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }

    if (action === "toggle-password") {
      const input = document.getElementById(btn.getAttribute("aria-controls"));
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      btn.setAttribute("aria-pressed", String(!showing));
      btn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
      return;
    }

    if (action === "logout") {
      Auth.signOut().then(() => { Cart.clear(); toast("Signed out"); goTo(buildHash("/")); }).catch((err) => toast(err.message, "error"));
      return;
    }

    if (action === "share") { openShareDialog(); return; }
  });

  document.addEventListener("change", (e) => {
    if (e.target.matches("[data-qty] input")) {
      const wrap = e.target.closest("[data-qty]");
      const min = Number(e.target.min) || 1;
      const max = e.target.dataset.max ? Number(e.target.dataset.max) : Infinity;
      const val = clamp(Math.floor(Number(e.target.value)) || min, min, max);
      e.target.value = val;
      const row = wrap.closest("[data-cart-item]");
      if (row) {
        Cart.setQuantity(row.dataset.id, row.dataset.variantId || null, val, row.dataset.customId || null);
        document.dispatchEvent(new CustomEvent("cart:linechange"));
      }
      document.dispatchEvent(new CustomEvent("qty:change", { detail: { wrap, value: val } }));
    }
  });
}

// On a product page, share the clean /p/... address: it shows the photo and price in WhatsApp/Facebook and is what Google lists.
function shareableUrl() {
  const m = /^#\/product\?(?:.*&)?id=([^&]+)/.exec(location.hash);
  const product = m ? DB.getProductById(decodeURIComponent(m[1])) : null;
  if (!product) return location.href;
  const slug = String(product.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "") || "product";
  return `${location.origin}/p/${slug}-${product.id}`;
}

function openShareDialog() {
  const dlg = $("#shareDialog");
  if (!dlg) return;
  const url = shareableUrl();
  $("#shareUrl", dlg).value = url;
  const text = encodeURIComponent(document.title);
  const u = encodeURIComponent(url);
  $("#shareWhatsapp", dlg).href = `https://wa.me/?text=${text}%20${u}`;
  $("#shareTelegram", dlg).href = `https://t.me/share/url?url=${u}&text=${text}`;
  $("#shareFacebook", dlg).href = `https://www.facebook.com/sharer/sharer.php?u=${u}`;
  $("#shareX", dlg).href = `https://twitter.com/intent/tweet?url=${u}&text=${text}`;
  openDialog(dlg);
  $("#copyLinkBtn", dlg).onclick = async () => {
    try { await navigator.clipboard.writeText(url); toast("Link copied", "success"); }
    catch { toast("Couldn't copy the link", "error"); }
  };
}

/* ==========================================================================
   9. SHARED RENDERING HELPERS
   ========================================================================== */
function firstImage(product) { return (product.images && product.images[0] && product.images[0].url) || ""; }

// How much the shopper saves against the crossed-out prices, for a list of bag items { mrp, unitPrice, quantity }.
function showSavings(el, items) {
  if (!el) return;
  const saved = round2((items || []).reduce((s, it) => s + Math.max(0, (Number(it.mrp) || 0) - (Number(it.unitPrice) || 0)) * (Number(it.quantity) || 0), 0));
  el.hidden = !(saved > 0);
  if (saved > 0) el.textContent = `You're saving ${formatMoney(saved)} on this order`;
}
// The original price crossed out and the "% off" tag: ~~₹1,999~~ ₹799  60% off. Shown only when the original price is really higher.
function percentOff(now, was) { return was > now && now > 0 ? Math.round(((was - now) / was) * 100) : 0; }
function fillPrice(root, now, was) {
  const mrp = root.querySelector('[data-field="mrp"]'), off = root.querySelector('[data-field="discountText"]');
  const pct = percentOff(now, was);
  if (mrp) { mrp.hidden = !(was > now); mrp.textContent = was > now ? formatMoney(was) : ""; }
  if (off) { off.hidden = pct < 1; off.textContent = pct >= 1 ? pct + "% off" : ""; }
}

function renderProductCard(container, product) {
  const tpl = document.getElementById("tpl-product-card");
  const node = tpl.content.cloneNode(true);
  const root = node.querySelector("[data-product-card]");
  root.dataset.id = product.id;
  const href = buildHash("/product", { id: product.id });
  const field = (name) => root.querySelector(`[data-field="${name}"]`);
  field("imageLink").href = href;
  const img = field("image");
  if (firstImage(product)) { img.src = firstImage(product); img.alt = product.name; }
  // The second photo (usually worn / in a scene) fades in when the pointer is over the card. Touch screens simply keep the first.
  const second = product.images && product.images[1] && product.images[1].url;
  const alt = field("imageAlt");
  if (alt && second) { alt.src = second; alt.hidden = false; }
  const videoBadge = field("videoBadge");   // a small "play" mark on products that have a video
  if (videoBadge) videoBadge.hidden = !product.video;
  const titleLink = field("titleLink");
  titleLink.textContent = product.name; titleLink.href = href;
  field("price").textContent = formatMoney(DB.effectivePrice(product));
  fillPrice(root, DB.effectivePrice(product), DB.effectiveMrp(product));
  // round colour dots, only when there is a real choice of colour
  const swatches = field("swatches");
  if (swatches) {
    const seen = new Map();
    (product.variants || []).forEach((v) => { if (v.color && !seen.has(v.color)) seen.set(v.color, v.colorHex); });
    const dots = [...seen.entries()].filter(([, hex]) => /^#[0-9a-f]{3,8}$/i.test(String(hex || "")));
    if (dots.length > 1) {
      swatches.hidden = false;
      swatches.innerHTML = dots.slice(0, 5).map(([name, hex]) => `<li class="swatches__dot" style="background:${hex}" title="${escapeHtml(name)}"></li>`).join("")
        + (dots.length > 5 ? `<li class="swatches__more">+${dots.length - 5}</li>` : "");
    }
  }
  // stock is only worth a word when it is gone or nearly gone
  const stock = DB.totalStock(product);
  const stockEl = field("stockText");
  if (stock === 0) { stockEl.textContent = "Sold out"; stockEl.dataset.empty = "true"; }
  else if (stock <= (product.lowStockThreshold || 5)) stockEl.textContent = `Only ${stock} left`;
  const wishBtn = root.querySelector('[data-action="toggle-wishlist"]');
  wishBtn.setAttribute("aria-pressed", String(Wishlist.has(product.id)));
  container.appendChild(node);
}

function renderProductGrid(container, products, { skeletonCount = 0 } = {}) {
  container.innerHTML = "";
  container.removeAttribute("aria-busy");
  if (skeletonCount && products == null) {
    const skTpl = document.getElementById("tpl-product-skeleton");
    for (let i = 0; i < skeletonCount; i++) container.appendChild(skTpl.content.cloneNode(true));
    return;
  }
  products.forEach((p) => renderProductCard(container, p));
}

function renderCategoryCard(container, category) {
  const tpl = document.getElementById("tpl-category-card");
  const node = tpl.content.cloneNode(true);
  const a = node.querySelector("[data-category-card]");
  a.href = buildHash("/category", { slug: category.slug });
  if (category.image) node.querySelector('[data-field="image"]').src = category.image;
  node.querySelector('[data-field="name"]').textContent = category.name;
  container.appendChild(node);
}

function ratingStars(value) { return useIcon(value >= 1 ? "star-fill" : "star", "xs"); }

function renderReviewItem(container, review, tplId = "tpl-review") {
  const tpl = document.getElementById(tplId);
  const node = tpl.content.cloneNode(true);
  node.querySelector('[data-field="rating"]').textContent = review.rating.toFixed(1);
  const titleEl = node.querySelector('[data-field="title"]');
  if (titleEl) titleEl.textContent = review.title || "";
  node.querySelector('[data-field="text"]').textContent = review.text;
  const imgs = node.querySelector('[data-field="images"]');
  if (imgs && review.images?.length) {
    imgs.hidden = false;
    imgs.innerHTML = review.images.map((src) => `<li><img src="${src}" alt="" width="56" height="56"></li>`).join("");
  }
  const authorEl = node.querySelector('[data-field="author"]');
  if (authorEl) authorEl.textContent = review.userName || "Shopper";
  const verifiedEl = node.querySelector('[data-field="verified"]');
  if (verifiedEl) verifiedEl.hidden = !review.verifiedPurchase;
  const dateEl = node.querySelector('[data-field="date"]');
  if (dateEl) { dateEl.textContent = formatDate(review.createdAt); dateEl.dateTime = new Date(review.createdAt).toISOString(); }
  container.appendChild(node);
}

function renderRatingSummary(host, product) {
  const avg = product.rating?.average || 0, count = product.rating?.count || 0;
  const avgEl = host.querySelector("#ratingAverage"), totalEl = host.querySelector("#ratingTotal");
  if (avgEl) avgEl.textContent = avg ? avg.toFixed(1) : "0.0";
  if (totalEl) totalEl.textContent = count ? `${count} rating${count === 1 ? "" : "s"}` : "No reviews yet";
  const reviews = DB.getReviewsForProduct(product.id);
  [5, 4, 3, 2, 1].forEach((star) => {
    const row = host.querySelector(`.rating-bars__row[data-star="${star}"]`);
    if (!row) return;
    const n = reviews.filter((r) => Math.round(r.rating) === star).length;
    const pct = count ? Math.round((n / reviews.length || 0) * 100) : 0;
    row.querySelector(".rating-bars__meter").value = reviews.length ? Math.round((n / reviews.length) * 100) : 0;
    row.querySelector(".rating-bars__count").textContent = n;
  });
}

/* ==========================================================================
   10. PAGE CONTROLLERS
   One function per route, called by the router right after it mounts that
   route's template. Each returns an optional teardown function.
   ========================================================================== */
const PageControllers = {};

/* ---- Home page: the banners and section settings made in Admin -> Homepage ---- */
function setupHero(host, banners) {
  const hero = host.querySelector("#heroSection"), track = host.querySelector("#heroTrack"), controls = host.querySelector("#heroControls"), dots = host.querySelector("#heroDots");
  const tpl = host.querySelector("#tpl-hero-slide"), toggle = host.querySelector("#heroToggle"), prev = host.querySelector("#heroPrev"), next = host.querySelector("#heroNext");
  const isVideo = (b) => b.mediaType === "video" && /^https?:\/\//i.test(String(b.video || ""));
  const list = (Array.isArray(banners) ? banners : []).filter((b) => b && b.enabled !== false && (isVideo(b) || b.image || b.title || b.subtitle));
  if (!hero || !track || !tpl || !list.length) return null;   // nothing added yet: the built-in headline stays
  // People who asked their device for less motion, or who are saving data / on a very slow line, get the pictures only:
  // no video is downloaded and nothing moves on its own.
  const conn = navigator.connection || {};
  const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const lite = reduceMotion || conn.saveData === true || /(^|-)2g$/.test(String(conn.effectiveType || ""));
  track.innerHTML = "";

  list.forEach((b) => {
    const slide = tpl.content.cloneNode(true).querySelector("[data-hero-slide]");
    const media = slide.querySelector(".hero-slide__media"), img = slide.querySelector('[data-field="image"]'), video = slide.querySelector('[data-field="video"]');
    const index = track.children.length;
    slide.dataset.tone = b.tone === "dark" ? "dark" : "light";
    slide.dataset.focus = b.focus === "top" || b.focus === "bottom" ? b.focus : "center";
    if (b.image) { img.src = b.image; img.alt = b.alt || ""; if (index > 0) img.loading = "lazy"; else img.setAttribute("fetchpriority", "high"); } else img.remove();
    const playable = isVideo(b) && !lite;
    if (playable) {
      video.hidden = false; video.muted = true; video.dataset.src = b.video;
      if (b.image) video.poster = b.image;
      if (index === 0) { video.preload = "auto"; video.src = b.video; }   // the first one starts loading at once
      video.addEventListener("playing", () => video.classList.add("is-playing"));
      video.addEventListener("error", () => { video.classList.remove("is-playing"); video.hidden = true; });   // a broken video falls back to its picture
    } else video.remove();
    if (!b.image && !playable) { media.classList.add("hero-slide__media--default"); media.querySelector(".hero-slide__veil")?.remove(); }
    const text = (field, value) => { const el = slide.querySelector(`[data-field="${field}"]`); if (value) el.textContent = value; else el.hidden = true; };
    text("title", b.title); text("subtitle", b.subtitle);
    const btn = slide.querySelector('[data-field="primaryBtn"]');
    if (b.buttonText) {
      btn.textContent = b.buttonText; btn.href = bannerHref(b.buttonUrl) || "#/products";
      if (/^https?:/i.test(btn.getAttribute("href"))) { btn.target = "_blank"; btn.rel = "noopener noreferrer"; }
    } else btn.hidden = true;
    const actions = slide.querySelector(".hero-slide__actions");
    if (btn.hidden) actions.hidden = true;
    // a picture- or film-only banner is shown clean, without the dark wash that makes words readable
    if (!b.title && !b.subtitle && actions.hidden) slide.querySelector(".hero-slide__veil")?.remove();
    if (index === 0 && b.title) {   // the page's one main heading
      const h1 = document.createElement("h1");
      h1.className = "hero-slide__title"; h1.textContent = b.title;
      slide.querySelector('[data-field="title"]').replaceWith(h1);
    }
    track.appendChild(slide);
  });

  const slides = Array.from(track.querySelectorAll("[data-hero-slide]"));
  slides.forEach((el, n) => el.setAttribute("aria-label", `${n + 1} of ${slides.length}`));
  const videoOf = (el) => el.querySelector("video.hero-slide__video:not([hidden])");
  const hasVideo = slides.some((el) => !!videoOf(el));
  let current = 0, timer = null, hovering = false, userPaused = reduceMotion, inView = true;
  const running = () => !userPaused && inView && !document.hidden;

  /* ---- Sound ----
     The film tries to start WITH sound. A browser only allows that once the visitor has touched the page, so when it says no, the film
     starts silently instead (it always starts by itself) and the first tap / key press anywhere on the page switches the sound on.
     The speaker button turns it off and on again; if a visitor turns it off, that is remembered for the rest of their visit. */
  const sound = host.querySelector("#heroSound");
  const SOUND_KEY = "ys_hero_sound_v1";
  const savedSound = () => { try { return sessionStorage.getItem(SOUND_KEY); } catch { return null; } };
  const saveSound = (v) => { try { sessionStorage.setItem(SOUND_KEY, v); } catch { /* fine: remembered for this screen only */ } };
  let wantSound = savedSound() !== "off", blocked = false;
  const syncSound = () => {
    if (!sound) return;
    const on = wantSound && !blocked;
    sound.setAttribute("aria-pressed", String(on));
    sound.setAttribute("aria-label", blocked ? "Tap to turn the sound on" : on ? "Turn the sound off" : "Turn the sound on");
    sound.classList.toggle("is-hint", wantSound && blocked);
  };
  const startFilm = (v) => {
    if (!v.getAttribute("src")) v.src = v.dataset.src;
    if (!v.paused && !v.ended) { syncSound(); return; }   // already running: leave it exactly as it is
    v.muted = !wantSound;
    const p = v.play();
    if (!p || !p.then) { blocked = wantSound && v.muted; syncSound(); return; }
    p.then(() => { blocked = false; syncSound(); }, (err) => {
      if (!err || err.name !== "NotAllowedError") return;   // any other reason: the picture simply stays
      v.muted = true; blocked = wantSound;                     // sound refused: start silently, and wait for the first tap
      const q = v.play(); if (q && q.catch) q.catch(() => { /* the picture stays */ });
      syncSound();
    });
  };
  const GESTURES = ["pointerdown", "pointerup", "touchend", "keydown", "click"];
  const unlock = (e) => {
    if (!wantSound || !blocked) return;
    if (e && e.target && sound && sound.contains(e.target)) return;   // the speaker button does its own thing
    const v = videoOf(slides[current]); if (!v) return;
    v.muted = false;
    const p = v.play();
    if (p && p.then) p.then(() => { blocked = false; syncSound(); stopListening(); }, () => { v.muted = true; });
    else { blocked = false; syncSound(); stopListening(); }
  };
  const stopListening = () => GESTURES.forEach((t) => document.removeEventListener(t, unlock, true));
  GESTURES.forEach((t) => document.addEventListener(t, unlock, true));

  // Only the visible slide plays; the next film is fetched in the background so the change is smooth.
  const playCurrent = () => {
    slides.forEach((el, i) => {
      const v = videoOf(el); if (!v) return;
      if (i === current && running()) startFilm(v);
      else { v.pause(); v.muted = true; }
    });
    const upcoming = slides[(current + 1) % slides.length], nv = upcoming !== slides[current] && videoOf(upcoming);
    if (nv && running() && !nv.getAttribute("src")) { nv.preload = "auto"; nv.src = nv.dataset.src; }
  };
  // A picture stays about 6.5 s; a film plays through (but at least 5 s and at most 15 s).
  const wait = () => {
    const v = videoOf(slides[current]);
    if (v) return clamp(Number.isFinite(v.duration) && v.duration > 0 ? v.duration * 1000 : 8000, 5000, 15000);
    return 6500;
  };
  const stop = () => { clearTimeout(timer); timer = null; };
  const schedule = () => {
    stop();
    if (slides.length < 2 || !running()) return;
    timer = setTimeout(() => { if (hovering) schedule(); else show(current + 1); }, wait());
  };
  const show = (n) => {
    current = (n + slides.length) % slides.length;
    slides.forEach((el, i) => { el.classList.toggle("is-active", i === current); el.setAttribute("aria-hidden", i === current ? "false" : "true"); });
    dots.querySelectorAll("li").forEach((li, i) => li.classList.toggle("is-active", i === current));
    hero.dataset.tone = slides[current].dataset.tone || "light";
    const v = videoOf(slides[current]); if (v) { try { v.currentTime = 0; } catch { /* not loaded yet */ } }
    playCurrent(); schedule();
  };
  slides.forEach((el) => { const v = videoOf(el); if (v) v.addEventListener("loadedmetadata", () => { if (el === slides[current]) schedule(); }); });

  const syncToggle = () => { toggle.setAttribute("aria-pressed", String(userPaused)); toggle.setAttribute("aria-label", userPaused ? "Play slideshow" : "Pause slideshow"); };
  if (slides.length < 2) {
    // one picture needs no controls; one film keeps its pause button
    dots.hidden = true; prev.hidden = true; next.hidden = true;
    controls.hidden = !hasVideo;
  } else {
    dots.innerHTML = "";
    slides.forEach((_, n) => {
      const li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.setAttribute("aria-label", `Show slide ${n + 1}`);
      b.addEventListener("click", () => show(n));
      li.appendChild(b); dots.appendChild(li);
    });
    controls.hidden = false;
    prev.addEventListener("click", () => show(current - 1));
    next.addEventListener("click", () => show(current + 1));
  }
  toggle.hidden = !(slides.length > 1 || hasVideo);
  toggle.addEventListener("click", () => { userPaused = !userPaused; syncToggle(); playCurrent(); schedule(); });
  syncToggle();
  if (sound) {
    sound.hidden = !hasVideo;
    if (hasVideo) controls.hidden = false;
    sound.addEventListener("click", () => {
      wantSound = !wantSound; saveSound(wantSound ? "on" : "off");
      const v = videoOf(slides[current]);
      blocked = false;
      if (v) {
        v.muted = !wantSound;
        if (wantSound && running()) {
          const p = v.play();
          if (p && p.then) p.then(() => { blocked = false; syncSound(); stopListening(); }, () => { v.muted = true; blocked = true; syncSound(); });
        }
      }
      syncSound();
    });
    syncSound();
  }

  hero.addEventListener("mouseenter", () => { hovering = true; });
  hero.addEventListener("mouseleave", () => { hovering = false; });
  hero.addEventListener("focusin", () => { hovering = true; });
  hero.addEventListener("focusout", () => { hovering = false; });
  let startX = null;   // swipe left/right on a phone
  hero.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener("touchend", (e) => {
    if (startX === null || slides.length < 2) return;
    const dx = e.changedTouches[0].clientX - startX; startX = null;
    if (Math.abs(dx) > 45) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  const onVisible = () => { playCurrent(); schedule(); };
  document.addEventListener("visibilitychange", onVisible);
  // scrolled out of sight: stop spending the visitor's battery and data
  let observer = null;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver((entries) => { inView = entries[entries.length - 1].isIntersecting; playCurrent(); schedule(); }, { threshold: 0.12 });
    observer.observe(hero);
  }
  show(0);
  return () => {
    stop(); stopListening();
    document.removeEventListener("visibilitychange", onVisible);
    if (observer) observer.disconnect();
    slides.forEach((el) => { const v = videoOf(el); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } });   // stop any download (and the sound with it)
  };
}

// "The editions": up to three flagship products chosen in Admin -> Homepage, each with its own name, badge and one line of detail.
// The middle one is drawn a little larger (the one most people choose).
function renderEditions(host, editions, products) {
  const section = host.querySelector("#sectionEditions"), grid = host.querySelector("#editionsGrid"), tpl = host.querySelector("#tpl-edition");
  if (!section || !grid || !tpl) return 0;
  grid.innerHTML = "";
  let drawn = 0;
  (Array.isArray(editions) ? editions : []).slice(0, 3).forEach((ed, i) => {
    const p = ed && ed.productId ? products.find((x) => x.id === ed.productId) : null;
    if (!p) return;
    const node = tpl.content.cloneNode(true), root = node.querySelector("[data-edition]");
    const href = buildHash("/product", { id: p.id });
    const field = (name) => node.querySelector(`[data-field="${name}"]`);
    root.dataset.featured = String(i === 1);
    field("link").href = href;
    const img = field("image");
    if (firstImage(p)) { img.src = firstImage(p); img.alt = ed.name || p.name; }
    const badge = field("badge");
    if (ed.badge) { badge.textContent = ed.badge; badge.hidden = false; }
    const name = field("nameLink"); name.textContent = ed.name || p.name; name.href = href;
    const spec = field("spec"); if (ed.spec) spec.textContent = ed.spec; else spec.hidden = true;
    field("price").textContent = formatMoney(DB.effectivePrice(p));
    field("cta").href = href;
    grid.appendChild(node);
    drawn += 1;
  });
  section.hidden = drawn === 0;
  return drawn;
}

// "The catalogue": everything in the shop, newest first (pieces marked "New in" lead), with one tab per category when there are several.
function renderCatalog(host, products) {
  const section = host.querySelector("#sectionCatalog"), grid = host.querySelector("#catalogGrid"), tabs = host.querySelector("#catalogTabs"), more = host.querySelector("#catalogMore");
  if (!section || !grid) return;
  const LIMIT = 12;
  const ordered = products.slice().sort((a, b) => ((b.flags.includes("new_arrival") ? 1 : 0) - (a.flags.includes("new_arrival") ? 1 : 0)) || (b.createdAt - a.createdAt));
  const categories = DB.getCategories().filter((c) => !c.parentId && ordered.some((p) => p.categoryId === c.id));
  let active = "all";
  const draw = () => {
    const list = active === "all" ? ordered : ordered.filter((p) => p.categoryId === active);
    renderProductGrid(grid, list.slice(0, LIMIT));
    if (more) {
      const cat = categories.find((c) => c.id === active), link = more.querySelector("a");
      more.hidden = !ordered.length || (active === "all" && list.length <= LIMIT);
      if (link) { link.href = cat ? buildHash("/category", { slug: cat.slug }) : "#/products"; link.textContent = cat ? `View all in ${cat.name}` : "View the full collection"; }
    }
  };
  if (tabs) {
    tabs.innerHTML = "";
    tabs.hidden = categories.length < 2;
    if (categories.length >= 2) {
      [{ id: "all", name: "All" }, ...categories].forEach((c) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "catalog-tab"; b.setAttribute("role", "tab"); b.dataset.id = c.id; b.textContent = c.name;
        b.setAttribute("aria-selected", String(c.id === active));
        tabs.appendChild(b);
      });
      tabs.onclick = (e) => {
        const b = e.target.closest(".catalog-tab"); if (!b) return;
        active = b.dataset.id;
        tabs.querySelectorAll(".catalog-tab").forEach((t) => t.setAttribute("aria-selected", String(t === b)));
        draw();
      };
    }
  }
  draw();
}

function renderPromoBanners(host, banners) {
  const section = host.querySelector("#sectionPromoBanners"), grid = host.querySelector("#promoBanners"), tpl = host.querySelector("#tpl-promo-banner");
  if (!section || !grid || !tpl) return;
  const list = (Array.isArray(banners) ? banners : []).filter((b) => b && b.enabled !== false && (b.image || b.title));
  grid.innerHTML = "";
  list.forEach((b) => {
    const node = tpl.content.cloneNode(true);
    const a = node.querySelector(".promo-banner"), img = node.querySelector('[data-field="image"]');
    a.href = bannerHref(b.buttonUrl) || "#/products";
    if (/^https?:/i.test(a.getAttribute("href"))) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
    if (b.image) { img.src = b.image; img.alt = b.alt || ""; } else img.remove();
    const put = (field, value) => { const el = node.querySelector(`[data-field="${field}"]`); if (value) el.textContent = value; else el.hidden = true; };
    put("title", b.title); put("subtitle", b.subtitle); put("cta", b.buttonText || "Shop now");
    grid.appendChild(node);
  });
  section.hidden = list.length === 0;
}

// Order, titles and on/off switches of the home sections, as saved in Admin -> Homepage -> Homepage sections.
function arrangeHomeSections(host, config) {
  const box = host.querySelector("#homeSections");
  if (!box) return;
  const cfg = config && typeof config === "object" ? config : {};
  const sections = Array.from(box.querySelectorAll(":scope > [data-home-section]"));
  const rankOf = (sec, i) => { const c = cfg[sec.dataset.homeSection]; return c && c.order !== undefined && c.order !== null && Number.isFinite(Number(c.order)) ? Number(c.order) : i; };
  sections.map((sec, i) => ({ sec, i, rank: rankOf(sec, i) })).sort((a, b) => a.rank - b.rank || a.i - b.i).forEach(({ sec }) => box.appendChild(sec));
  sections.forEach((sec) => {
    const c = cfg[sec.dataset.homeSection];
    if (!c) return;
    const title = sec.querySelector("[data-section-title]");
    if (title && c.title) title.textContent = c.title;
    if (c.enabled === false) sec.dataset.off = "true";
  });
}

PageControllers.home = function (host) {
  const homepage = DB.getSettings().homepage || {};
  const products = DB.getProducts({});
  renderEditions(host, homepage.editions, products);
  renderCatalog(host, products);

  const recent = RecentlyViewed.getProducts();
  const recentSection = host.querySelector("#sectionRecentlyViewed");
  if (recent.length) { recentSection.hidden = false; renderProductGrid(host.querySelector("#recentlyViewedProducts"), recent.slice(0, 8)); }

  renderPromoBanners(host, homepage.promo);
  arrangeHomeSections(host, homepage.sections);
  // A section the admin switched off, or with nothing in it yet, is left out, so the page never shows a heading over empty space.
  host.querySelectorAll("#homeSections [data-home-section]").forEach((sec) => {
    const list = sec.querySelector("[data-product-list]");
    if (sec.dataset.off === "true" || (list && !list.children.length)) sec.hidden = true;
  });

  // The hero shows the pictures and films added in Admin -> Homepage (swipe / arrows / dots when there are several);
  // with none added, the built-in headline stays.
  const stopHero = setupHero(host, homepage.hero);
  return () => { if (stopHero) stopHero(); };
};

PageControllers.help = function (host, params, sub) {
  const settings = DB.getSettings();
  const policies = { shipping: settings.policyShipping, returns: settings.policyReturns, privacy: settings.policyPrivacy, terms: settings.policyTerms };
  Object.entries(policies).forEach(([key, text]) => {
    const body = host.querySelector(`[data-policy="${key}"] [data-policy-body]`);
    if (body && text) body.innerHTML = `<p>${escapeHtml(text).replace(/\n+/g, "</p><p>")}</p>`;
  });
  const anyContact = fillContactLinks(host);
  const contactEmpty = host.querySelector("#contactEmpty");
  if (contactEmpty) contactEmpty.hidden = anyContact;
  if (sub) requestAnimationFrame(() => host.querySelector("#" + sub)?.scrollIntoView({ block: "start" }));
};

/* ---- Shared listing engine: used by Products, Category and Search pages ---- */
function collectVariantOptions(products, key) {
  const set = new Map();
  products.forEach((p) => (p.variants || []).forEach((v) => { if (v[key]) set.set(v[key], v.colorHex || v[key]); }));
  return set;
}

function initListing(host, opts) {
  const state = { filters: {}, sort: "relevance", page: 1, pageSize: 12 };
  const grid = host.querySelector("#productGrid");
  const countEl = host.querySelector("#resultsCount");
  const emptyEl = host.querySelector("#productsEmpty");
  const errorEl = host.querySelector("#productsError");
  const loadMoreBtn = host.querySelector("#loadMore");
  const listEnd = host.querySelector("#listEnd");
  const form = host.querySelector("#filterForm");
  const allProducts = DB.getProducts(opts.baseFilter || {});

  // populate filter option lists once from what's actually available here
  const catBox = host.querySelector("#filterCategories");
  if (catBox) {
    const cats = opts.categoryOptions || DB.getCategoryTree().flatMap((c) => [c, ...c.subcategories]);
    catBox.innerHTML = cats.map((c) => `<label class="check"><input type="checkbox" name="category" value="${c.id}"><span>${escapeHtml(c.name)}</span></label>`).join("");
  }
  const brandBox = host.querySelector("#filterBrands");
  const brands = Array.from(new Set(allProducts.map((p) => p.brand))).sort();
  if (brandBox) brandBox.innerHTML = brands.map((b) => `<label class="check"><input type="checkbox" name="brand" value="${escapeHtml(b)}"><span>${escapeHtml(b)}</span></label>`).join("");
  host.querySelector("#brandFilterSearch")?.addEventListener("input", (e) => {
    const q = e.target.value.toLowerCase();
    $$("label", brandBox).forEach((l) => (l.hidden = !l.textContent.toLowerCase().includes(q)));
  });
  const colorBox = host.querySelector("#filterColors");
  if (colorBox) {
    const colors = collectVariantOptions(allProducts, "color");
    colorBox.innerHTML = Array.from(colors.entries()).map(([name, hex]) =>
      `<button class="swatch" type="button" role="radio" aria-checked="false" data-option="color" data-value="${escapeHtml(name)}" title="${escapeHtml(name)}"><span class="swatch__color" style="background:${/^#/.test(hex) ? hex : "#ccc"}"></span></button>`
    ).join("");
  }
  const sizeBox = host.querySelector("#filterSizes");
  if (sizeBox) {
    const sizes = collectVariantOptions(allProducts, "size");
    sizeBox.innerHTML = Array.from(sizes.keys()).map((s) =>
      `<button class="chip" type="button" role="radio" aria-checked="false" data-option="size" data-value="${escapeHtml(s)}">${escapeHtml(s)}</button>`
    ).join("");
  }
  colorBox?.addEventListener("click", (e) => { const b = e.target.closest(".swatch"); if (b) toggleSwatch(b, colorBox); });
  sizeBox?.addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (b) toggleSwatch(b, sizeBox); });
  function toggleSwatch(btn, box) {
    const already = btn.getAttribute("aria-checked") === "true";
    $$("[role='radio']", box).forEach((b) => b.setAttribute("aria-checked", "false"));
    btn.setAttribute("aria-checked", String(!already));
    apply();
  }

  function readFilters() {
    const fd = new FormData(form);
    const f = { ...opts.baseFilter };
    const categories = fd.getAll("category");
    if (categories.length === 1) f.categoryId = categories[0];
    const brandVals = fd.getAll("brand");
    if (brandVals.length) f.brand = brandVals;
    const min = fd.get("min"), max = fd.get("max");
    if (min) f.minPrice = Number(min);
    if (max) f.maxPrice = Number(max);
    const rating = fd.get("rating"); if (rating) f.minRating = Number(rating);
    const discount = fd.get("discount"); if (discount) f.minDiscount = Number(discount);
    if (fd.get("stock")) f.inStockOnly = true;
    const activeColor = colorBox?.querySelector('[aria-checked="true"]')?.dataset.value;
    const activeSize = sizeBox?.querySelector('[aria-checked="true"]')?.dataset.value;
    f.color = activeColor; f.size = activeSize;
    f.sort = state.sort;
    return f;
  }

  function matchesVariantFilters(p, f) {
    if (!f.color && !f.size) return true;
    if (!p.hasVariants) return false;
    return p.variants.some((v) => (!f.color || v.color === f.color) && (!f.size || v.size === f.size));
  }

  function renderActiveChips(f) {
    const wrap = host.querySelector("#activeFilters"), list = host.querySelector("#activeFilterList");
    if (!wrap) return;
    const chips = [];
    if (f.brand) f.brand.forEach((b) => chips.push(["brand", b, b]));
    if (f.minRating) chips.push(["rating", f.minRating, f.minRating + "★ & up"]);
    if (f.minDiscount) chips.push(["discount", f.minDiscount, f.minDiscount + "% off & up"]);
    if (f.inStockOnly) chips.push(["stock", "in", "In stock"]);
    if (f.color) chips.push(["color", f.color, f.color]);
    if (f.size) chips.push(["size", f.size, "Size " + f.size]);
    if (f.minPrice || f.maxPrice) chips.push(["price", "", `₹${f.minPrice || 0}–₹${f.maxPrice || "∞"}`]);
    wrap.hidden = chips.length === 0;
    list.innerHTML = chips.map(([, , label]) => `<li>${escapeHtml(label)}</li>`).join("");
    const countBadge = host.querySelector("#filterCount");
    if (countBadge) { countBadge.hidden = chips.length === 0; countBadge.textContent = chips.length; }
  }

  function apply() {
    state.filters = readFilters();
    state.page = 1;
    render();
  }

  function render() {
    let results;
    try { results = DB.getProducts(state.filters).filter((p) => matchesVariantFilters(p, state.filters)); errorEl.hidden = true; }
    catch { errorEl.hidden = false; grid.innerHTML = ""; return; }
    renderActiveChips(state.filters);
    countEl.textContent = results.length + (results.length === 1 ? " product" : " products");
    const visible = results.slice(0, state.page * state.pageSize);
    renderProductGrid(grid, visible);
    emptyEl.hidden = results.length !== 0;
    loadMoreBtn.hidden = visible.length >= results.length;
    listEnd.hidden = !(results.length > state.pageSize && visible.length >= results.length);
  }

  form?.addEventListener("change", apply);
  form?.addEventListener("submit", (e) => { e.preventDefault(); apply(); closeSheet(host.querySelector("#filterPanel"), host.querySelector("#filterBackdrop")); });
  form?.addEventListener("reset", () => {
    setTimeout(() => { $$('[role="radio"]', host).forEach((b) => b.setAttribute("aria-checked", "false")); apply(); }, 0);
  });
  host.querySelector("#clearAllFilters")?.addEventListener("click", () => { form.reset(); form.dispatchEvent(new Event("reset")); });
  host.querySelector("#emptyClearFilters")?.addEventListener("click", () => { form.reset(); form.dispatchEvent(new Event("reset")); });
  host.querySelector("#sortSelect")?.addEventListener("change", (e) => { state.sort = e.target.value; apply(); });
  host.querySelector("#retryProducts")?.addEventListener("click", render);
  loadMoreBtn?.addEventListener("click", () => { state.page += 1; render(); });

  apply();
  return { rerender: apply };
}

PageControllers.products = function (host, params) {
  const collection = params.get("collection");
  const titleMap = { trending: "Trending now", "best-sellers": "Best sellers", "new-arrivals": "New arrivals", "special-offers": "Special offers", recommended: "Recommended for you" };
  if (collection && titleMap[collection]) {
    host.querySelector("#listingTitle").textContent = titleMap[collection];
    const sub = host.querySelector("#listingSubtitle"); sub.hidden = false; sub.textContent = "A hand-picked selection just for this section.";
  }
  initListing(host, { baseFilter: collection ? { collection } : {} });
  wireMobileFilters(host);
};

PageControllers.category = function (host, params) {
  const slug = params.get("slug");
  const indexView = host.querySelector("#categoryIndex");
  const productsView = host.querySelector("#categoryProducts");
  const notFound = host.querySelector("#categoryNotFound");
  const grid = host.querySelector("#categoryGrid");

  if (!slug) {
    indexView.hidden = false; productsView.hidden = true; notFound.hidden = true;
    const tree = DB.getCategoryTree();
    const tplBlock = document.getElementById("tpl-category-block");
    grid.innerHTML = "";
    tree.forEach((cat) => {
      const node = tplBlock.content.cloneNode(true);
      const href = buildHash("/category", { slug: cat.slug });
      node.querySelector('[data-field="link"]').href = href;
      if (cat.image) node.querySelector('[data-field="image"]').src = cat.image;
      const titleLink = node.querySelector('[data-field="titleLink"]'); titleLink.textContent = cat.name; titleLink.href = href;
      node.querySelector('[data-field="subcategories"]').innerHTML = cat.subcategories
        .map((s) => `<li><a href="${buildHash("/category", { slug: s.slug })}">${escapeHtml(s.name)}</a></li>`).join("");
      node.querySelector('[data-field="viewAll"]').href = href;
      grid.appendChild(node);
    });
    grid.removeAttribute("aria-busy");
    host.querySelector("#categoryEmpty").hidden = tree.length !== 0;
    return;
  }

  const cat = DB.getCategoryBySlug(slug);
  if (!cat) { indexView.hidden = true; productsView.hidden = true; notFound.hidden = false; return; }
  indexView.hidden = true; productsView.hidden = false; notFound.hidden = true;

  const crumb = host.querySelector("#categoryBreadcrumb");
  const parent = cat.parentId ? DB.getCategoryById(cat.parentId) : null;
  crumb.innerHTML = `<li class="breadcrumb__item"><a href="${buildHash("/")}">Home</a></li>`
    + `<li class="breadcrumb__item"><a href="${buildHash("/category")}">Categories</a></li>`
    + (parent ? `<li class="breadcrumb__item"><a href="${buildHash("/category", { slug: parent.slug })}">${escapeHtml(parent.name)}</a></li>` : "")
    + `<li class="breadcrumb__item" aria-current="page">${escapeHtml(cat.name)}</li>`;
  host.querySelector("#categoryTitle").textContent = cat.name;
  if (cat.description) { const d = host.querySelector("#categoryDescription"); d.hidden = false; d.textContent = cat.description; }

  const chips = host.querySelector("#subcategoryChips");
  const subs = DB.getCategories().filter((c) => c.parentId === cat.id);
  chips.innerHTML = subs.map((s) => `<li><a class="chip" href="${buildHash("/category", { slug: s.slug })}">${escapeHtml(s.name)}</a></li>`).join("");

  initListing(host, { baseFilter: { categoryId: cat.id }, categoryOptions: subs.length ? subs : [cat] });
  wireMobileFilters(host);
};

PageControllers.search = function (host, params) {
  const q = (params.get("q") || "").trim();
  const landing = host.querySelector("#searchLanding");
  const results = host.querySelector("#searchResults");
  host.querySelector("#searchSubtitle").hidden = !q;
  if (q) host.querySelector("#searchSubtitle").textContent = `Results for “${q}”`;

  if (!q) {
    landing.hidden = false; results.hidden = true;
    const recents = recentSearches();
    const recentBlock = host.querySelector("#searchLandingRecent");
    recentBlock.hidden = recents.length === 0;
    host.querySelector("#searchLandingRecentList").innerHTML = recents
      .map((t) => `<li><a class="chip" href="${buildHash("/search", { q: t })}">${escapeHtml(t)}</a></li>`).join("");
    host.querySelector("#clearRecentSearchesPage")?.addEventListener("click", () => { clearRecentSearches(); location.reload ? navigate() : null; });
    const cats = DB.getCategories().filter((c) => !c.parentId);
    host.querySelector("#searchLandingCategoryList").innerHTML = cats
      .map((c) => `<li><a class="chip" href="${buildHash("/category", { slug: c.slug })}">${escapeHtml(c.name)}</a></li>`).join("");
    return;
  }
  landing.hidden = true; results.hidden = false;
  addRecentSearch(q);
  initListing(host, { baseFilter: { q } });
  wireMobileFilters(host);
};

/* ---- Product details ---- */
// Wording the owner can change in Admin -> Settings. When a box is left empty, a plain default that is true for any garment is shown.
const DEFAULT_CARE = "Wash cold, inside out, with similar colours.\nDo not bleach.\nDry in shade or tumble dry low.\nIron inside out on low heat, away from any print.";
const DEFAULT_PACKAGING = "Every order is packed with care and sent with tracking. You can follow each step in your account and on your phone as it moves.";
// "Find your fit": one line per size, `size | chest (in) | length (in) | height (cm) | weight (kg)`, the last two written low-high.
const DEFAULT_SIZE_GUIDE = "S | 38 | 27 | 160-168 | 55-65\nM | 40 | 28 | 168-175 | 65-75\nL | 42 | 29 | 175-180 | 75-85\nXL | 44 | 30 | 180-188 | 85-95";
const FIT_KEY = "ys_fit_v1";

// One line becomes a paragraph, several lines become a short list.
function linesHtml(text) {
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return `<p>${escapeHtml(lines[0] || "")}</p>`;
  return `<ul class="care-list">${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>`;
}

function parseSizeGuide(text) {
  const range = (v) => {
    const m = String(v || "").match(/(\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)/i);
    if (m) { const a = Number(m[1]), b = Number(m[2]); return [Math.min(a, b), Math.max(a, b)]; }
    const n = parseFloat(v);
    return Number.isFinite(n) ? [n, n] : null;
  };
  return String(text || "").split(/\r?\n/).map((line) => line.split("|").map((x) => x.trim()))
    .filter((c) => c[0] && !/^size$/i.test(c[0]))
    .map((c) => ({ size: c[0], chest: c[1] || "", length: c[2] || "", height: range(c[3]), weight: range(c[4]) }));
}
const fmtRange = (r) => (r ? (r[0] === r[1] ? String(r[0]) : `${r[0]}–${r[1]}`) : "–");

// Which row of the chart a height or a weight points to. Rows are written smallest to largest; at an overlap, or in a gap between two ranges, the larger size wins.
function sizeIndexFor(rows, key, value) {
  if (!Number.isFinite(value)) return null;
  let found = -1;
  rows.forEach((r, i) => { const rg = r[key]; if (rg && value >= rg[0] && value <= rg[1]) found = i; });
  if (found >= 0) return { index: found, edge: "" };
  const ranged = rows.map((r, i) => ({ rg: r[key], i })).filter((x) => x.rg);
  if (!ranged.length) return null;
  const lowest = ranged.reduce((a, b) => (b.rg[0] < a.rg[0] ? b : a)), highest = ranged.reduce((a, b) => (b.rg[1] > a.rg[1] ? b : a));
  if (value < lowest.rg[0]) return { index: lowest.i, edge: "below" };
  if (value > highest.rg[1]) return { index: highest.i, edge: "above" };
  const next = ranged.find((x) => x.rg[0] > value);
  return { index: next ? next.i : highest.i, edge: "" };
}

// The size to suggest for a height and / or weight, with one honest sentence about why.
function fitAdvice(rows, height, weight) {
  const byHeight = sizeIndexFor(rows, "height", height), byWeight = sizeIndexFor(rows, "weight", weight);
  const picks = [byHeight, byWeight].filter(Boolean);
  if (!picks.length) return null;
  const index = Math.max(...picks.map((p) => p.index)), size = rows[index].size;
  const given = [Number.isFinite(height) ? `${height} cm` : "", Number.isFinite(weight) ? `${weight} kg` : ""].filter(Boolean).join(" and ");
  let text;
  if (byHeight && byWeight && byHeight.index !== byWeight.index) {
    text = `Your height points to ${rows[byHeight.index].size} and your weight to ${rows[byWeight.index].size}. We suggest the larger one for a relaxed drape.`;
  } else if (picks.some((p) => p.edge)) {
    const edge = picks.find((p) => p.edge).edge;
    text = `You are ${edge === "above" ? "above" : "below"} our usual range, so ${size} is the closest. Write to us and we will help you choose.`;
  } else text = `Based on ${given}, ${size} should suit you well.`;
  return { index, size, text, outside: picks.some((p) => p.edge) };
}

function wireFitGuide(host, product, pickSize) {
  const btn = host.querySelector("#fitGuideBtn"), dlg = host.querySelector("#fitDialog");
  if (!btn || !dlg) return;
  const own = parseSizeGuide(DB.getSettings().sizeGuide);
  const rows = own.length ? own : parseSizeGuide(DEFAULT_SIZE_GUIDE);
  const productSizes = (product.variants || []).map((v) => String(v.size || "")).filter(Boolean);
  // With no chart of their own, the standard S-XL chart only makes sense for pieces sold in those sizes.
  if (!own.length && !productSizes.some((s) => rows.some((r) => r.size.toLowerCase() === s.toLowerCase()))) { btn.hidden = true; return; }

  const body = dlg.querySelector("#fitChartBody"), result = dlg.querySelector("#fitResult"), form = dlg.querySelector("#fitForm");
  const heightEl = dlg.querySelector("#fitHeight"), weightEl = dlg.querySelector("#fitWeight");
  body.innerHTML = rows.map((r) => `<tr data-size="${escapeHtml(r.size)}"><td>${escapeHtml(r.size)}</td><td>${escapeHtml(r.chest || "–")}</td><td>${escapeHtml(r.length || "–")}</td><td>${fmtRange(r.height)}</td><td>${fmtRange(r.weight)}</td></tr>`).join("");
  const saved = readLS(FIT_KEY, null);
  if (saved) { heightEl.value = saved.h || ""; weightEl.value = saved.w || ""; }
  const mark = (size) => body.querySelectorAll("tr").forEach((tr) => tr.classList.toggle("is-match", !!size && tr.dataset.size === size));
  const show = (html) => { result.innerHTML = html; result.hidden = false; };

  form.onsubmit = (e) => {
    e.preventDefault();
    const h = parseFloat(heightEl.value), w = parseFloat(weightEl.value);
    const hOk = Number.isFinite(h) && h >= 100 && h <= 250, wOk = Number.isFinite(w) && w >= 20 && w <= 250;
    if (!hOk && !wOk) { mark(""); show("Please enter your height, your weight, or both."); return; }
    const advice = fitAdvice(rows, hOk ? h : NaN, wOk ? w : NaN);
    if (!advice) { mark(""); show("We could not match those numbers to the chart. Please check them and try again."); return; }
    writeLS(FIT_KEY, { h: hOk ? h : "", w: wOk ? w : "" });
    mark(advice.size);
    const offered = productSizes.find((s) => s.toLowerCase() === advice.size.toLowerCase());
    show(`<strong>Size ${escapeHtml(advice.size)}</strong>${escapeHtml(advice.text)}` +
      (advice.outside ? ` <a href="#/messages/new">Message us</a>` : "") +
      (offered ? `<button class="link-btn" type="button" data-fit-pick>Choose ${escapeHtml(offered)}</button>` : ""));
    result.querySelector("a")?.addEventListener("click", () => closeDialog(dlg));
    result.querySelector("[data-fit-pick]")?.addEventListener("click", () => { pickSize(offered); closeDialog(dlg); });
  };
  btn.addEventListener("click", () => { result.hidden = true; mark(""); openDialog(dlg); });
}

PageControllers.productDetails = function (host, params) {
  const id = params.get("id");
  const product = id && DB.getProductById(id);
  const loading = host.querySelector("#productLoading");
  const notFound = host.querySelector("#productNotFound");
  const view = host.querySelector("#productView");
  loading.hidden = true;
  if (!product) { notFound.hidden = false; view.hidden = true; return; }
  notFound.hidden = true; view.hidden = false;
  RecentlyViewed.add(product.id);
  const settings = DB.getSettings();

  const crumb = host.querySelector("#productBreadcrumb");
  const cat = DB.getCategoryById(product.categoryId);
  if (cat) crumb.insertAdjacentHTML("beforeend", `<li class="breadcrumb__item" aria-current="page">${escapeHtml(cat.name)}</li>`);

  const brandEl = host.querySelector("#productBrand");
  if (product.brand) brandEl.textContent = product.brand; else brandEl.closest(".product__brand").hidden = true;
  host.querySelector("#productTitle").textContent = product.name;
  if (product.rating?.count) {
    const r = host.querySelector("#productRating"); r.hidden = false; r.href = "#reviews";
    // "#reviews" is also a page address in this shop (My reviews), so scroll to the section here instead of following the link.
    r.addEventListener("click", (e) => { e.preventDefault(); host.querySelector("#reviews")?.scrollIntoView({ behavior: "smooth", block: "start" }); });
    host.querySelector("#productRatingValue").textContent = product.rating.average.toFixed(1);
    host.querySelector("#productReviewCount").textContent = `${product.rating.count} rating${product.rating.count === 1 ? "" : "s"}`;
  }
  // One quiet line of feeling under the price: the product's short description.
  const feel = host.querySelector("#productFeel");
  if (product.shortDescription) { feel.textContent = product.shortDescription; feel.hidden = false; }
  // A coupon on this product: show the code so the shopper can copy it and use it at checkout.
  if (product.couponHint) {
    host.querySelector("#productCoupon").hidden = false;
    const codeBtn = host.querySelector("#productCouponCode");
    codeBtn.textContent = product.couponHint.code;
    host.querySelector("#productCouponOff").textContent = `${product.couponHint.percent}% off`;
    codeBtn.addEventListener("click", () => {
      const done = () => toast(`Code ${product.couponHint.code} copied. Use it at checkout.`, "success");
      try { navigator.clipboard.writeText(product.couponHint.code).then(done, done); } catch { done(); }
    });
  }

  // ---- The accordions ----
  const story = host.querySelector("#descriptionSection");
  if (product.description) { host.querySelector("#productDescription").innerHTML = `<p>${escapeHtml(product.description).replace(/\n+/g, "</p><p>")}</p>`; story.open = true; }
  else story.hidden = true;
  const hasHighlights = !!(product.highlights && product.highlights.length), hasSpecs = !!(product.specifications && product.specifications.length);
  if (hasHighlights) {
    host.querySelector("#productHighlights").hidden = false;
    host.querySelector("#highlightsList").innerHTML = product.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("");
  }
  if (hasSpecs) {
    host.querySelector("#specsSection").hidden = false;
    host.querySelector("#specTableBody").innerHTML = product.specifications.map((s) => `<tr><td>${escapeHtml(s.key)}</td><td>${escapeHtml(s.value)}</td></tr>`).join("");
  }
  host.querySelector("#fabricSection").hidden = !(hasHighlights || hasSpecs);
  host.querySelector("#careText").innerHTML = linesHtml(String(settings.careInstructions || "").trim() || DEFAULT_CARE);
  const packaging = host.querySelector("#packagingText");
  packaging.textContent = String(settings.packagingNote || "").trim() || DEFAULT_PACKAGING; packaging.style.whiteSpace = "pre-line";
  if (product.warranty) { host.querySelector("#warrantySection").hidden = false; host.querySelector("#productWarranty").innerHTML = `<p>${escapeHtml(product.warranty)}</p>`; }
  if (product.sku) { host.querySelector("#skuRow").hidden = false; host.querySelector("#productSku").textContent = product.sku; }
  if (product.productCode) { host.querySelector("#codeRow").hidden = false; host.querySelector("#productCode").textContent = product.productCode; }

  const dMin = product.deliveryDaysMin ?? settings.deliveryDaysMin, dMax = product.deliveryDaysMax ?? settings.deliveryDaysMax;
  host.querySelector("#deliveryText").textContent = `Delivery in ${dMin}–${dMax} days`;
  if (product.shippingCharge || product.freeShipping) {
    host.querySelector("#shippingRow").hidden = false;
    host.querySelector("#shippingText").textContent = product.freeShipping ? "Free shipping on this product" : `Shipping: ${formatMoney(product.shippingCharge)}`;
  }

  // The saving for paying online (only when the owner has set one in Admin -> Settings).
  const prepaid = prepaidNoteText(settings);
  host.querySelector("#prepaidNote").hidden = !prepaid;
  host.querySelector("#prepaidNoteText").textContent = prepaid;

  const wishBtn = host.querySelector("#productWishlistBtn");
  wishBtn.dataset.id = product.id;
  wishBtn.setAttribute("aria-pressed", String(Wishlist.has(product.id)));
  const productInfo = host.querySelector(".product__info"); productInfo.dataset.id = product.id;

  // ---- Variant state ----
  let selected = { color: null, size: null };
  let currentVariant = null;
  const gallery = createGallery(host);
  const inStock = (v) => !!v && v.stock > 0;

  function currentImages() {
    if (currentVariant && currentVariant.images?.length) return currentVariant.images;
    return product.images?.length ? product.images.map((i) => i.url) : [];
  }

  function pickInitialVariant() {
    if (!product.hasVariants) return null;
    return product.variants.find((v) => v.stock > 0) || product.variants[0];
  }

  function findVariant() {
    if (!product.hasVariants) return null;
    return product.variants.find((v) =>
      (!selected.color || v.color === selected.color) && (!selected.size || v.size === selected.size)) || null;
  }

  // Choosing a colour keeps the size when that colour has it in stock, otherwise moves to a size that is.
  function selectColor(color) {
    selected.color = color;
    const same = product.variants.filter((v) => v.color === color);
    if (selected.size && !same.some((v) => v.size === selected.size && inStock(v))) {
      const alt = same.find(inStock);
      if (alt && alt.size) selected.size = alt.size;
    }
  }

  function renderVariantUI() {
    const selector = host.querySelector("#variantSelector");
    if (!product.hasVariants) { selector.hidden = true; return; }
    selector.hidden = false;
    const colors = Array.from(new Set(product.variants.map((v) => v.color).filter(Boolean)));
    const sizes = Array.from(new Set(product.variants.map((v) => v.size).filter(Boolean)));
    if (colors.length) {
      const group = host.querySelector("#colorGroup"); group.hidden = false;
      host.querySelector("#colorValue").textContent = selected.color || "";
      const box = host.querySelector("#colorOptions");
      box.innerHTML = colors.map((c) => {
        const own = product.variants.filter((v) => v.color === c);
        const hex = own.find((v) => v.colorHex)?.colorHex || "#ccc";
        const out = !own.some(inStock);
        return `<button class="swatch" type="button" role="radio" aria-checked="${c === selected.color}"${out ? ' aria-disabled="true"' : ""} data-value="${escapeHtml(c)}" aria-label="${escapeHtml(c)}${out ? " (sold out)" : ""}" title="${escapeHtml(c)}${out ? " (sold out)" : ""}"><span class="swatch__color" style="background:${escapeHtml(hex)}"></span></button>`;
      }).join("");
    }
    if (sizes.length) {
      const group = host.querySelector("#sizeGroup"); group.hidden = false;
      host.querySelector("#sizeValue").textContent = selected.size || "";
      const box = host.querySelector("#sizeOptions");
      box.innerHTML = sizes.map((s) => {
        const v = product.variants.find((x) => x.size === s && (!selected.color || x.color === selected.color));
        return `<button class="chip" type="button" role="radio" aria-checked="${s === selected.size}"${inStock(v) ? "" : ' aria-disabled="true"'} data-value="${escapeHtml(s)}">${escapeHtml(s)}</button>`;
      }).join("");
    }
  }

  function updateForVariant() {
    currentVariant = findVariant();
    const price = currentVariant ? currentVariant.price : product.price;
    const stock = currentVariant ? currentVariant.stock : product.stock;

    host.querySelector("#productPrice").textContent = formatMoney(price);
    // ~~₹1,999~~ ₹799  60% off  ·  You save ₹1,200
    const was = Number(currentVariant ? currentVariant.mrp : product.mrp) || 0, pct = percentOff(price, was);
    const mrpEl = host.querySelector("#productMrp"), offEl = host.querySelector("#productOff"), saveEl = host.querySelector("#productSave");
    if (mrpEl) { mrpEl.hidden = !(was > price); mrpEl.textContent = was > price ? formatMoney(was) : ""; }
    if (offEl) { offEl.hidden = pct < 1; offEl.textContent = pct >= 1 ? pct + "% off" : ""; }
    if (saveEl) { saveEl.hidden = !(was > price); saveEl.textContent = was > price ? `You save ${formatMoney(was - price)}` : ""; }

    const stockEl = host.querySelector("#stockStatus");
    delete stockEl.dataset.empty; delete stockEl.dataset.low;
    if (stock === 0) { stockEl.textContent = "Sold out"; stockEl.dataset.empty = "true"; }
    else if (stock <= (product.lowStockThreshold || 5)) { stockEl.textContent = `Only ${stock} left`; stockEl.dataset.low = "true"; }
    else stockEl.textContent = "In stock";

    const qtyInput = host.querySelector("#productQty");
    qtyInput.max = stock || 1; qtyInput.dataset.max = stock || 1;
    if (Number(qtyInput.value) > stock) qtyInput.value = Math.max(1, stock);

    const codAvailable = product.codAvailable && stock > 0;
    const codFeePerUnit = Number(product.codHandlingFee) || 0;
    host.querySelector("#codInfo").hidden = !codAvailable;
    if (codAvailable) {
      host.querySelector(".cod-note__text").innerHTML = codFeePerUnit > 0
        ? `Cash on Delivery is available. Nothing to pay online. A COD fee of <strong>${formatMoney(codFeePerUnit)}</strong> per unit is added to the amount you pay at delivery.`
        : "Cash on Delivery is available. Nothing to pay online. You pay the full amount at delivery.";
    }

    const images = currentImages();
    gallery.setVideo(product.video, product.videoPoster);
    gallery.setImages(images, product.name);

    const addBtn = host.querySelector("#addToCartBtn"), buyBtn = host.querySelector("#buyNowBtn");
    const needsSelection = product.hasVariants && !currentVariant;
    const disabled = stock === 0 || needsSelection;
    addBtn.disabled = disabled; buyBtn.disabled = disabled;
    addBtn.textContent = needsSelection ? "Select options" : stock === 0 ? "Sold out" : "Add to Bag";
    const customizeBtn = host.querySelector("#customizeBtn");
    if (customizeBtn) { customizeBtn.disabled = disabled; customizeBtn.textContent = needsSelection ? "Select options" : stock === 0 ? "Sold out" : "Customize"; }

    updateTotals(codFeePerUnit, codAvailable);
  }

  function updateTotals(codFeePerUnit, codAvailable) {
    const qty = Number(host.querySelector("#productQty").value) || 1;
    const price = currentVariant ? currentVariant.price : product.price;
    host.querySelector("#lineTotal").textContent = formatMoney(price * qty);
    const codLine = host.querySelector("#codLine");
    if (codAvailable && codFeePerUnit) {
      codLine.hidden = false;
      host.querySelector("#codQtyLabel").textContent = qty === 1 ? "1 unit" : `${qty} units`;
      host.querySelector("#codFeeTotal").textContent = formatMoney(codFeePerUnit * qty);
    } else codLine.hidden = true;
  }

  const refresh = () => { renderVariantUI(); updateForVariant(); };
  host.querySelector("#colorOptions")?.addEventListener("click", (e) => { const b = e.target.closest("[role=radio]"); if (b) { selectColor(b.dataset.value); refresh(); } });
  host.querySelector("#sizeOptions")?.addEventListener("click", (e) => { const b = e.target.closest("[role=radio]"); if (b) { selected.size = b.dataset.value; refresh(); } });
  host.querySelector("#productQty")?.addEventListener("change", () => updateForVariant());
  const onQty = (e) => { if (host.contains(e.detail.wrap)) updateForVariant(); };
  document.addEventListener("qty:change", onQty);

  if (product.hasVariants) { const init = pickInitialVariant(); selected.color = init?.color || null; selected.size = init?.size || null; }
  refresh();
  wireFitGuide(host, product, (size) => { selected.size = size; refresh(); });

  if (product.pod && product.pod.enabled) {
    // Print on demand: the shopper designs first, then adds to the bag from the customizer.
    host.querySelector("#podBox").hidden = false;
    host.querySelector("#addToCartBtn").hidden = true; host.querySelector("#buyNowBtn").hidden = true;
    host.querySelector("#customizeBtn").addEventListener("click", () => {
      openCustomizer(product, currentVariant, Number(host.querySelector("#productQty").value) || 1);
    });
  }

  // Adding to the bag opens the bag drawer, so the shopper sees it landed and can go straight to checkout.
  host.querySelector("#addToCartBtn")?.addEventListener("click", () => {
    const qty = Number(host.querySelector("#productQty").value) || 1;
    Cart.add(product.id, currentVariant?.variantId || null, qty);
    Bag.open();
  });
  host.querySelector("#buyNowBtn")?.addEventListener("click", () => {
    const qty = Number(host.querySelector("#productQty").value) || 1;
    Cart.replaceForBuyNow(product.id, currentVariant?.variantId || null, qty);
    location.hash = buildHash("/checkout", { mode: "buynow" });
  });

  // ---- Reviews ----
  renderRatingSummary(host, product);
  let reviews = DB.getReviewsForProduct(product.id);
  const reviewSection = host.querySelector("#reviews");
  if (reviews.length || Auth.currentUser()) reviewSection.hidden = false;
  host.querySelector("#reviewEmpty").hidden = reviews.length !== 0;
  host.querySelector("#reviewToolbar").hidden = reviews.length === 0;
  function renderReviews(sort) {
    let list = [...reviews];
    if (sort === "high") list.sort((a, b) => b.rating - a.rating);
    else if (sort === "low") list.sort((a, b) => a.rating - b.rating);
    else list.sort((a, b) => b.createdAt - a.createdAt);
    const listEl = host.querySelector("#reviewList"); listEl.innerHTML = "";
    list.forEach((r) => renderReviewItem(listEl, r));
  }
  renderReviews("recent");
  host.querySelector("#reviewSort")?.addEventListener("change", (e) => renderReviews(e.target.value));
  DB.loadReviewsForProduct(product.id).then((fresh) => {
    if (!host.isConnected) return;
    reviews = fresh;
    if (reviews.length || Auth.currentUser()) reviewSection.hidden = false;
    host.querySelector("#reviewEmpty").hidden = reviews.length !== 0;
    host.querySelector("#reviewToolbar").hidden = reviews.length === 0;
    renderReviews(host.querySelector("#reviewSort")?.value || "recent");
    renderRatingSummary(host, product);
  });

  const writeBtn = host.querySelector("#writeReviewBtn");
  const user = Auth.currentUser();
  const eligibleOrder = user && DB.getOrders({ userId: user.uid }).find((o) =>
    o.orderStatus === "delivered" && o.items.some((it) => it.productId === product.id) && !DB.hasReviewed(user.uid, product.id, o.orderId));
  if (eligibleOrder) { writeBtn.hidden = false; writeBtn.addEventListener("click", () => openReviewDialog(host, product, eligibleOrder, () => {
    writeBtn.hidden = true; renderReviews("recent"); renderRatingSummary(host, product);
    const fresh = DB.getProductById(product.id);
    if (fresh?.rating?.count) {
      const r = host.querySelector("#productRating"); r.hidden = false;
      host.querySelector("#productRatingValue").textContent = fresh.rating.average.toFixed(1);
      host.querySelector("#productReviewCount").textContent = `${fresh.rating.count} rating${fresh.rating.count === 1 ? "" : "s"}`;
    }
  })); }

  // ---- More from the collection ----
  const related = DB.getRelatedProducts(product);
  if (related.length) { host.querySelector("#relatedSection").hidden = false; renderProductGrid(host.querySelector("#relatedProducts"), related); }

  return () => document.removeEventListener("qty:change", onQty);
};

function createGallery(host) {
  const track = host.querySelector("#galleryTrack"), thumbs = host.querySelector("#galleryThumbs"), dots = host.querySelector("#galleryDots");
  const stage = host.querySelector(".gallery__stage");
  const slideTpl = document.getElementById("tpl-gallery-slide"), thumbTpl = document.getElementById("tpl-gallery-thumb");
  let images = [], index = 0, video = "", poster = "", drawnKey = "", chip = null;
  // The pictures come first; the product's video (when the owner added one) is the last slide.
  const slideCount = () => Math.max(1, images.length) + (video ? 1 : 0);
  const videoIndex = () => (video ? Math.max(1, images.length) : -1);
  const videoEl = () => track.querySelector("video");
  const stacked = () => track.scrollWidth <= track.clientWidth + 4;   // computers show the pictures one under the other, not as a swipe

  function drawChip() {
    if (!stage) return;
    if (!video) { if (chip) chip.hidden = true; return; }
    if (!chip) {
      chip = document.createElement("button");
      chip.type = "button"; chip.className = "gallery__videochip"; chip.setAttribute("aria-label", "Watch the product video");
      chip.innerHTML = '<svg class="icon" width="14" height="14" aria-hidden="true" focusable="false"><use href="#i-play"></use></svg><span>Video</span>';
      chip.addEventListener("click", () => {
        const slide = track.querySelector(".gallery__slide--video"); if (!slide) return;
        if (stacked()) { slide.scrollIntoView({ behavior: "smooth", block: "center" }); chip.hidden = true; } else goTo(videoIndex());
        const v = videoEl(); if (v) { try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch { /* the viewer can press play */ } }
      });
      stage.appendChild(chip);
    }
    chip.hidden = index === videoIndex();
  }
  function render() {
    const key = images.join("|") + "#" + video;
    if (key === drawnKey && track.children.length) return;   // the same pictures: leave the swipe position and a playing video alone
    drawnKey = key;
    track.innerHTML = ""; thumbs.innerHTML = ""; dots.innerHTML = "";
    const list = images.length ? images : [""];
    list.forEach((src) => {
      const slide = slideTpl.content.cloneNode(true);
      const img = slide.querySelector("img"); if (src) img.src = src;
      track.appendChild(slide);
      const dot = document.createElement("li"); dots.appendChild(dot);
    });
    list.forEach((src, i) => {
      const t = thumbTpl.content.cloneNode(true);
      const btn = t.querySelector("[data-gallery-thumb]");
      if (src) t.querySelector("img").src = src;
      btn.addEventListener("click", () => goTo(i));
      thumbs.appendChild(t);
    });
    if (video) {
      const slide = document.createElement("figure");
      slide.className = "gallery__slide gallery__slide--video"; slide.setAttribute("data-gallery-slide", "");
      const v = document.createElement("video");
      v.className = "gallery__video"; v.controls = true; v.playsInline = true; v.preload = "metadata";
      v.setAttribute("playsinline", ""); v.setAttribute("controlslist", "nodownload");
      if (poster) v.poster = poster;
      v.src = video;
      slide.appendChild(v); track.appendChild(slide);
      dots.appendChild(document.createElement("li"));
      const item = document.createElement("li"); item.className = "gallery__thumb-item";
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "gallery__thumb gallery__thumb--video"; btn.setAttribute("aria-label", "Show the video");
      btn.innerHTML = (poster ? `<img src="${escapeHtml(poster)}" alt="" width="80" height="80" loading="lazy">` : '<span class="gallery__thumb-blank"></span>') + '<svg class="icon" width="24" height="24" aria-hidden="true" focusable="false"><use href="#i-play"></use></svg>';
      btn.addEventListener("click", () => goTo(videoIndex()));
      item.appendChild(btn); thumbs.appendChild(item);
    }
    goTo(0);
  }
  // Marks the shown picture in the dots / thumbnails, pauses the video once it is swiped away.
  function mark() {
    $$(".gallery__thumb", thumbs).forEach((b, n) => b.classList.toggle("is-active", n === index));
    $$("li", dots).forEach((d, n) => d.classList.toggle("is-active", n === index));
    const v = videoEl(); if (v && index !== videoIndex() && !v.paused) { try { v.pause(); } catch { /* ignore */ } }
    if (stage) stage.classList.toggle("is-video", !!video && index === videoIndex());   // keeps the dots and the fullscreen button off the video's own controls
    drawChip();
  }
  function goTo(i) {
    index = clamp(i, 0, slideCount() - 1);
    track.scrollTo({ left: track.clientWidth * index, behavior: "smooth" });
    mark();
  }
  // Swiping with a finger: keep the dots (and the Video button) in step with the picture in view.
  let scrollTimer = 0;
  track.addEventListener("scroll", () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (stacked()) return;
      const n = clamp(Math.round(track.scrollLeft / (track.clientWidth || 1)), 0, slideCount() - 1);
      if (n !== index) { index = n; mark(); }
    }, 90);
  }, { passive: true });
  host.querySelector("#galleryPrev")?.addEventListener("click", () => goTo(index - 1));
  host.querySelector("#galleryNext")?.addEventListener("click", () => goTo(index + 1));
  host.querySelector("#galleryExpand")?.addEventListener("click", () => { if (index !== videoIndex() && images.length) openLightbox(images, index); });
  return {
    setVideo: (url, cover) => { video = /^https:\/\//i.test(String(url || "")) ? String(url) : ""; poster = video && /^https:\/\//i.test(String(cover || "")) ? String(cover) : ""; },
    setImages: (imgs) => { images = imgs; render(); },
  };
}

function openLightbox(images, startIndex) {
  const dlg = $("#lightbox");
  if (!dlg || !images.length) return;
  let i = startIndex || 0;
  const img = $("#lightboxImage"), counter = $("#lightboxCounter");
  function show() { img.src = images[i]; counter.textContent = `${i + 1} / ${images.length}`; }
  $("#lightboxPrev").onclick = () => { i = (i - 1 + images.length) % images.length; show(); };
  $("#lightboxNext").onclick = () => { i = (i + 1) % images.length; show(); };
  show(); openDialog(dlg);
}

/* ---- Print on demand: small design previews + the customizer ---- */
function designThumbHtml(mockup, area, art, label, link) {
  const a = area || { x: 30, y: 22, w: 40, h: 40 };
  return `<div class="design-thumb"><div class="design-thumb__stage"><img class="design-thumb__mockup" src="${escapeHtml(mockup || "")}" alt="">` +
    `<div class="design-thumb__area" style="left:${a.x}%;top:${a.y}%;width:${a.w}%;height:${a.h}%"><img class="design-thumb__art" src="${escapeHtml(art.url)}" alt="" style="left:${art.cx}%;top:${art.cy}%;width:${Math.round(art.scale * 100)}%"></div></div>` +
    `<span>${label}</span>${link ? `<a href="${escapeHtml(art.url)}" target="_blank" rel="noopener">Open design</a>` : ""}</div>`;
}
function customSummaryHtml(custom, opts = {}) {
  if (!custom || (!custom.front && !custom.back)) return "";
  const parts = [];
  if (custom.front) parts.push(designThumbHtml(custom.mockupFront, custom.area, custom.front, "Front", opts.links));
  if (custom.back) parts.push(designThumbHtml(custom.mockupBack || custom.mockupFront, custom.area, custom.back, "Back", opts.links));
  return `<div class="design-list">${parts.join("")}</div>`;
}

function openCustomizer(product, variant, qty) {
  const dlg = $("#customizerDialog");
  if (!dlg) return;
  const pod = product.pod || {};
  const area = { x: 30, y: 22, w: 40, h: 40, ...(pod.area || {}) };
  const mockupFront = (variant && variant.images && variant.images[0]) || firstImage(product);
  const mockupBack = pod.backImage || mockupFront;
  const baseUnit = variant ? variant.price : product.price;
  const stock = variant ? variant.stock : product.stock;
  const backExtra = Math.max(0, Number(pod.backExtra) || 0);
  const state = { side: "front", front: null, back: null, uploading: 0 };

  const el = (id) => dlg.querySelector("#" + id);
  const mockup = el("customizerMockup"), areaEl = el("customizerArea"), art = el("customizerArt");
  const range = el("customizerScale"), sizeWrap = el("customizerSizeWrap"), removeBtn = el("customizerRemove");
  const errorEl = el("customizerError"), statusEl = el("customizerStatus"), fileInput = el("customizerFile");
  const addBtn = el("customizerAddBtn"), buyBtn = el("customizerBuyBtn");

  el("customizerName").textContent = [product.name, variant ? [variant.color, variant.size].filter(Boolean).join(" / ") : ""].filter(Boolean).join(" — ");
  areaEl.style.left = area.x + "%"; areaEl.style.top = area.y + "%"; areaEl.style.width = area.w + "%"; areaEl.style.height = area.h + "%";
  el("customizerBackTab").hidden = pod.allowBack === false;
  el("customizerBackExtra").textContent = backExtra ? `(+${formatMoney(backExtra)})` : "";
  errorEl.hidden = true; statusEl.textContent = "";

  const current = () => state[state.side];
  const showError = (msg) => { errorEl.innerHTML = msg; errorEl.hidden = false; };

  function render() {
    mockup.src = (state.side === "back" ? mockupBack : mockupFront) || "";
    $$("#customizerSides [data-side]", dlg).forEach((b) => { const on = b.dataset.side === state.side; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", String(on)); });
    const sd = current();
    art.hidden = !sd; sizeWrap.hidden = !sd; removeBtn.hidden = !sd;
    if (sd) {
      art.src = sd.localUrl || sd.url;
      art.style.left = sd.cx + "%"; art.style.top = sd.cy + "%"; art.style.width = Math.round(sd.scale * 100) + "%";
      range.value = String(Math.round(sd.scale * 100));
    }
    el("customizerUploadLabel").textContent = sd ? "Replace design" : "Upload design";
    const hasBack = !!state.back;
    el("customizerPrice").textContent = formatMoney(baseUnit + (hasBack ? backExtra : 0)) + (qty > 1 ? ` × ${qty}` : "");
    el("customizerPriceNote").textContent = hasBack && backExtra ? "Price with back print:" : "Price:";
    const ready = !!(state.front || state.back) && state.uploading === 0 && stock > 0;
    addBtn.disabled = !ready; buyBtn.disabled = !ready;
  }

  el("customizerSides").onclick = (e) => { const b = e.target.closest("[data-side]"); if (!b || b.hidden) return; state.side = b.dataset.side; render(); };
  range.oninput = () => { const sd = current(); if (sd) { sd.scale = Number(range.value) / 100; render(); } };
  removeBtn.onclick = () => { state[state.side] = null; statusEl.textContent = ""; render(); };

  // Drag the design with a finger or the mouse
  let drag = null;
  art.onpointerdown = (e) => {
    const sd = current(); if (!sd) return;
    e.preventDefault(); art.setPointerCapture(e.pointerId);
    const r = areaEl.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, cx: sd.cx, cy: sd.cy, w: r.width || 1, h: r.height || 1 };
  };
  art.onpointermove = (e) => {
    const sd = current(); if (!drag || !sd) return;
    sd.cx = clamp(drag.cx + ((e.clientX - drag.x) / drag.w) * 100, 0, 100);
    sd.cy = clamp(drag.cy + ((e.clientY - drag.y) / drag.h) * 100, 0, 100);
    art.style.left = sd.cx + "%"; art.style.top = sd.cy + "%";
  };
  art.onpointerup = art.onpointercancel = () => { drag = null; };

  fileInput.onchange = async () => {
    const file = fileInput.files[0]; fileInput.value = "";
    if (!file) return;
    errorEl.hidden = true;
    const user = Auth.currentUser();
    if (!user) { showError(`Please <a href="${buildHash("/login", { next: location.hash.slice(1) })}">log in</a> to upload your design, then come back to this product.`); return; }
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { showError("Please choose a PNG, JPG or WebP image."); return; }
    if (file.size > 12 * 1024 * 1024) { showError("That file is larger than 12 MB. Please choose a smaller one."); return; }
    const key = state.side;
    const mine = { url: "", localUrl: URL.createObjectURL(file), cx: 50, cy: 50, scale: 0.7 };
    state[key] = mine; state.uploading += 1; statusEl.textContent = "Uploading your design…"; render();
    try { const up = await uploadDesignImage(file, user.uid); mine.url = up.url; statusEl.textContent = "Design uploaded. Drag it into place."; }
    catch (err) { if (state[key] === mine) state[key] = null; showError(escapeHtml(err.message || "We couldn't upload that design. Please try again.")); statusEl.textContent = ""; }
    finally { state.uploading -= 1; render(); }
  };

  function buildCustom() {
    const clean = (sd) => (sd && sd.url ? { url: sd.url, cx: Math.round(sd.cx * 10) / 10, cy: Math.round(sd.cy * 10) / 10, scale: Math.round(sd.scale * 100) / 100 } : null);
    return { id: genId("c"), front: clean(state.front), back: clean(state.back), mockupFront, mockupBack, area };
  }
  addBtn.onclick = () => {
    const c = buildCustom(); if (!c.front && !c.back) return;
    Cart.add(product.id, variant ? variant.variantId : null, qty, c);
    closeDialog(dlg); Bag.open();
  };
  buyBtn.onclick = () => {
    const c = buildCustom(); if (!c.front && !c.back) return;
    Cart.replaceForBuyNow(product.id, variant ? variant.variantId : null, qty, c);
    closeDialog(dlg); location.hash = buildHash("/checkout", { mode: "buynow" });
  };
  dlg.onclose = () => { [state.front, state.back].forEach((sd) => { if (sd && sd.localUrl) URL.revokeObjectURL(sd.localUrl); }); };

  render();
  openDialog(dlg);
}

/* ---- Review dialog (shared: product page + My reviews page) ---- */
// The product of an order line for the review form. If the shop no longer lists it (removed / hidden after the order),
// the review form still opens using the name and photo saved on the order.
function reviewProductFor(item) {
  const live = item && DB.getProductById(item.productId);
  if (live) return live;
  if (!item) return null;
  return { id: item.productId, name: item.productName || "Product", images: item.image ? [{ url: item.image }] : [] };
}
function openReviewDialog(host, product, order, onSaved) {
  const dlg = $("#reviewDialog");
  if (!dlg || !product || !order) { toast("Sorry, the review form couldn't open. Please refresh the page and try again.", "error"); return; }
  $("#reviewProductImage", dlg).src = firstImage(product) || "";
  $("#reviewProductName", dlg).textContent = product.name;
  const orderItem = order.items.find((it) => it.productId === product.id);
  $("#reviewProductVariant", dlg).textContent = orderItem?.variant || "";
  $("#reviewProductId", dlg).value = product.id;
  $("#reviewOrderId", dlg).value = order.orderId;
  $("#reviewVariantId", dlg).value = orderItem?.variantId || "";
  const form = $("#reviewForm", dlg);
  form.reset();
  $("#reviewFormError", dlg).hidden = true;
  $("#reviewImagePreview", dlg).innerHTML = "";
  $("#reviewImages", dlg).onchange = (e) => {
    const preview = $("#reviewImagePreview", dlg); preview.innerHTML = "";
    Array.from(e.target.files).slice(0, 3).forEach((file) => {
      const li = document.createElement("li");
      const img = document.createElement("img");
      img.src = URL.createObjectURL(file); img.alt = "";
      li.appendChild(img); preview.appendChild(li);
    });
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const errEl = $("#reviewFormError", dlg), submitBtn = $("#submitReviewBtn", dlg);
    const rating = Number(new FormData(form).get("rating"));
    const text = $("#reviewText", dlg).value.trim();
    if (!rating) { errEl.textContent = "Please choose a star rating."; errEl.hidden = false; return; }
    const user = Auth.currentUser();
    submitBtn.disabled = true; errEl.hidden = true;
    try {
      const files = Array.from($("#reviewImages", dlg).files).slice(0, 3);
      const images = [];
      for (const file of files) images.push(await uploadImage(file, "reviews/" + user.uid, 900, 0.8));
      await DB.addReview({
        productId: product.id, orderId: order.orderId, variantId: orderItem?.variantId || null,
        rating, title: $("#reviewTitle", dlg).value.trim(), text, images,
      });
      closeDialog(dlg);
      toast("Thanks for your review!", "success");
      onSaved?.();
    } catch (err) { errEl.textContent = err.message || "We couldn't save your review. Please try again."; errEl.hidden = false; }
    finally { submitBtn.disabled = false; }
  };  openDialog(dlg);
}

/* ---- Cart ---- */
PageControllers.cart = function (host) {
  function render() {
    const items = Cart.getItems();
    const layout = host.querySelector("#cartLayout"), empty = host.querySelector("#cartEmpty");
    if (!items.length) { layout.hidden = true; empty.hidden = false; return; }
    layout.hidden = false; empty.hidden = true;
    host.querySelector("#cartCountText").hidden = false;
    const qty = items.reduce((s, it) => s + it.quantity, 0);
    host.querySelector("#cartCountText").textContent = `${qty} item${qty === 1 ? "" : "s"} in your bag`;

    const list = host.querySelector("#cartList"); list.innerHTML = "";
    const tpl = document.getElementById("tpl-cart-item");
    items.forEach((it) => {
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-cart-item]");
      root.dataset.id = it.productId; root.dataset.variantId = it.variantId || ""; root.dataset.customId = it.customId || "";
      const href = buildHash("/product", { id: it.productId });
      node.querySelector('[data-field="link"]').href = href;
      if (it.image) node.querySelector('[data-field="image"]').src = it.image;
      const brandEl = node.querySelector('[data-field="brand"]'); brandEl.textContent = it.product.brand || ""; brandEl.hidden = !it.product.brand;
      const titleLink = node.querySelector('[data-field="titleLink"]'); titleLink.textContent = it.productName; titleLink.href = href;
      const variantText = it.variant ? [it.variant.color, it.variant.size].filter(Boolean).join(" / ") : "";
      node.querySelector('[data-field="variant"]').textContent = variantText;
      if (it.custom) node.querySelector('[data-field="variant"]').insertAdjacentHTML("afterend", customSummaryHtml(it.custom) + (it.custom.back ? '<p class="design-note">Includes back-side print</p>' : ""));
      node.querySelector('[data-field="price"]').textContent = formatMoney(it.unitPrice);
      fillPrice(node, it.unitPrice, Number(it.mrp) || 0);
      const qtyInput = node.querySelector('[data-field="qty"]'); qtyInput.value = it.quantity; qtyInput.max = it.stock || 1; qtyInput.dataset.max = it.stock || 1;
      if (it.quantity > it.stock) { const n = node.querySelector('[data-field="notice"]'); n.hidden = false; n.textContent = `Only ${it.stock} left — quantity adjusted`; }
      if (it.codAvailable && Number(it.codHandlingFee) > 0) { const c = node.querySelector('[data-field="codFee"]'); c.hidden = false; c.textContent = `COD fee if you pay on delivery: ${formatMoney(it.codHandlingFee * it.quantity)}`; }
      node.querySelector('[data-field="lineTotal"]').textContent = formatMoney(it.unitPrice * it.quantity);
      list.appendChild(node);
    });

    const pricing = calculateOrderPricing(items, "online", DB.getSettings());
    host.querySelector("#cartSubtotal").textContent = formatMoney(pricing.subtotal);
    host.querySelector("#cartShipping").textContent = pricing.shipping === 0 ? "Free" : formatMoney(pricing.shipping);
    host.querySelector("#cartTotal").textContent = formatMoney(pricing.total);
    showSavings(host.querySelector("#cartSavings"), items);
    const prepaid = prepaidNoteText(DB.getSettings());
    host.querySelector("#cartPrepaid").hidden = !prepaid;
    host.querySelector("#cartPrepaidText").textContent = prepaid;
  }
  render();
  document.addEventListener("cart:linechange", render);
  return () => document.removeEventListener("cart:linechange", render);
};

/* ---- Checkout: two payment methods only (Cash on Delivery, Pay Online Now via PayU) ---- */
PageControllers.checkout = function (host, params) {
  // Buy Now uses its own saved item and never changes the cart. A normal visit clears any stale Buy Now item.
  const buyNow = params.get("mode") === "buynow" ? Cart.peekBuyNow() : (Cart.clearBuyNow(), null);
  const cartItems = buyNow ? buyNowToItems(buyNow) : Cart.getItems();
  if (params.get("payment") === "failed") host.querySelector("#paymentStatusBanner").hidden = false;
  const empty = host.querySelector("#checkoutEmpty"), form = host.querySelector("#checkoutForm");
  if (!cartItems.length) { empty.hidden = false; form.hidden = true; return; }
  empty.hidden = true; form.hidden = false;
  if (buyNow) { const note = host.querySelector("#checkoutModeNote"); note.hidden = false; note.textContent = "Buying this item now. Your bag is not affected."; host.querySelector("#editCartLink").hidden = true; }

  const user = Auth.currentUser();
  const settings = DB.getSettings();
  let selectedAddressId = null, paymentMethod = "online";
  let coupon = null;   // { code, lines:[{productId, variantId, discount}] } confirmed by the server

  // ---- Items list ----
  const itemsList = host.querySelector("#checkoutItems");
  itemsList.innerHTML = "";
  const itemTpl = document.getElementById("tpl-checkout-item");
  cartItems.forEach((it) => {
    const node = itemTpl.content.cloneNode(true);
    if (it.image) node.querySelector('[data-field="image"]').src = it.image;
    node.querySelector('[data-field="title"]').textContent = it.productName;
    const variantText = it.variant ? [it.variant.color, it.variant.size].filter(Boolean).join(" / ") : "";
    node.querySelector('[data-field="variant"]').textContent = variantText;
    if (it.custom) node.querySelector('[data-field="variant"]').insertAdjacentHTML("afterend", customSummaryHtml(it.custom));
    node.querySelector('[data-field="qty"]').textContent = `Qty: ${it.quantity}`;
    node.querySelector('[data-field="lineTotal"]').textContent = formatMoney(it.unitPrice * it.quantity);
    if (!it.codAvailable) node.querySelector('[data-field="codFlag"]').hidden = false;
    itemsList.appendChild(node);
  });

  // ---- Addresses ----
  const addressBox = host.querySelector("#addressOptions");
  function renderAddresses() {
    const list = DB.getAddresses(user.uid);
    host.querySelector("#noAddressNote").hidden = list.length !== 0;
    addressBox.innerHTML = "";
    const tpl = document.getElementById("tpl-address-option");
    list.forEach((addr) => {
      const node = tpl.content.cloneNode(true);
      const input = node.querySelector(".address-option__input");
      input.value = addr.id;
      if (addr.isDefault && !selectedAddressId) selectedAddressId = addr.id;
      input.checked = addr.id === selectedAddressId;
      node.querySelector('[data-field="name"]').textContent = addr.fullName;
      node.querySelector('[data-field="type"]').textContent = addr.addressType[0].toUpperCase() + addr.addressType.slice(1);
      node.querySelector('[data-field="default"]').hidden = !addr.isDefault;
      node.querySelector('[data-field="address"]').textContent = formatAddress(addr);
      node.querySelector('[data-field="phone"]').textContent = "+91 " + addr.phone;
      node.querySelector('[data-action="edit-address"]').addEventListener("click", () => openAddressDialog(addr, () => { renderAddresses(); }));
      addressBox.appendChild(node);
    });
    if (!selectedAddressId && list[0]) selectedAddressId = list[0].id;
    addressBox.querySelectorAll(".address-option__input").forEach((r) => (r.checked = r.value === selectedAddressId));
    updatePlaceOrderState();
  }
  addressBox.addEventListener("change", (e) => { if (e.target.matches(".address-option__input")) { selectedAddressId = e.target.value; updatePlaceOrderState(); } });
  host.querySelector("#addAddressBtn")?.addEventListener("click", () => openAddressDialog(null, () => renderAddresses()));
  renderAddresses();

  // ---- Payment method ----
  const blocked = codBlockedItems(cartItems);
  const codOption = host.querySelector("#optionCod");
  if (blocked.length) {
    codOption.querySelector("input").disabled = true;
    host.querySelector("#codUnavailableNote").hidden = false;
    host.querySelector("#codBlockedItems").innerHTML = blocked.map((b) => `<li>${escapeHtml(b.productName)}</li>`).join("");
  }

  // Coupon discounts come from the server (it reads the secret coupon list); they are only displayed here.
  function pricedItems() {
    return cartItems.map((it) => {
      const line = coupon && coupon.lines.find((l) => l.productId === it.productId && (l.variantId || null) === (it.variantId || null));
      return { ...it, couponDiscount: line ? line.discount : 0 };
    });
  }
  function renderPricing() {
    const pricing = calculateOrderPricing(pricedItems(), paymentMethod, settings);
    host.querySelector("#checkoutSubtotal").textContent = formatMoney(pricing.subtotal);
    showSavings(host.querySelector("#checkoutSavings"), pricedItems());
    const discountRow = host.querySelector("#checkoutDiscountRow");
    discountRow.hidden = !(pricing.discount > 0);
    if (pricing.discount > 0) {
      host.querySelector("#checkoutDiscountLabel").textContent = `Coupon discount (${coupon.code})`;
      host.querySelector("#checkoutDiscount").textContent = "−" + formatMoney(pricing.discount);
    }
    // the saving for paying online (only when the owner set one), and what it would be on the online option while COD is chosen
    host.querySelector("#checkoutPrepaidRow").hidden = !(pricing.prepaidDiscount > 0);
    host.querySelector("#checkoutPrepaid").textContent = "−" + formatMoney(pricing.prepaidDiscount || 0);
    const onlineSave = paymentMethod === "online" ? pricing.prepaidDiscount : calculateOrderPricing(pricedItems(), "online", settings).prepaidDiscount;
    host.querySelector("#onlineOptionText").textContent = "Pay the full amount now, securely, through PayU." + (onlineSave > 0 ? ` You save ${formatMoney(onlineSave)} instantly.` : "");
    host.querySelector("#checkoutShipping").textContent = pricing.shipping === 0 ? "Free" : formatMoney(pricing.shipping);
    host.querySelector("#checkoutCodFeeRow").hidden = paymentMethod !== "cod";
    host.querySelector("#checkoutCodFee").textContent = formatMoney(pricing.codFee);
    host.querySelector("#checkoutTotalLabel").textContent = paymentMethod === "cod" ? "Pay at delivery" : "Order total";
    host.querySelector("#checkoutTotal").textContent = formatMoney(pricing.total);

    const codBox = host.querySelector("#codBreakdown");
    codBox.hidden = paymentMethod !== "cod";
    if (paymentMethod === "cod") {
      host.querySelector("#codOrderTotal").textContent = formatMoney(round2(pricing.total - pricing.codFee));
      host.querySelector("#codFeeAmount").textContent = formatMoney(pricing.codFee);
      host.querySelector("#codPayNow").textContent = formatMoney(0);
      host.querySelector("#codPayAtDelivery").textContent = formatMoney(pricing.total);
    }
    host.querySelector("#placeOrderLabel").textContent = paymentMethod === "cod" ? "Place COD order" : `Pay ${formatMoney(pricing.total)} securely`;
    host.querySelector("#checkoutPayNote").innerHTML = paymentMethod === "cod"
      ? 'You pay nothing now. Our team reviews and approves Cash on Delivery orders before they are processed. You can cancel within 24 hours of ordering. No returns. By placing this order you agree to our <a href="#/help/terms">terms</a> and <a href="#/help/returns">cancellation policy</a>.'
      : 'You’ll be taken to PayU to pay. You can cancel within 24 hours of ordering. No returns. By placing this order you agree to our <a href="#/help/terms">terms</a> and <a href="#/help/returns">cancellation policy</a>.';
    return pricing;
  }
  host.querySelectorAll('input[name="paymentMethod"]').forEach((r) => r.addEventListener("change", (e) => { paymentMethod = e.target.value; renderPricing(); updatePlaceOrderState(); }));

  // ---- Coupon ----
  const couponInput = host.querySelector("#couponCode"), couponMsg = host.querySelector("#couponMessage");
  const applyBtn = host.querySelector("#applyCouponBtn");
  function setCouponMessage(text, tone) { couponMsg.textContent = text || ""; if (tone) couponMsg.dataset.tone = tone; else delete couponMsg.dataset.tone; }
  // The coupons the shop offers on the items in this order, written right under "Apply" so a shopper can just tap one.
  const offersBox = host.querySelector("#couponOffers"), chipsList = host.querySelector("#couponChips");
  function couponOffers() {
    const byCode = new Map();
    cartItems.forEach((it) => {
      const hint = (it.product && it.product.couponHint) || (DB.getProductById(it.productId) || {}).couponHint;
      if (!hint || !hint.code) return;
      const offer = byCode.get(hint.code) || { code: hint.code, percent: hint.percent, names: [] };
      if (!offer.names.includes(it.productName)) offer.names.push(it.productName);
      byCode.set(hint.code, offer);
    });
    return Array.from(byCode.values());
  }
  function renderCouponOffers() {
    const offers = coupon ? [] : couponOffers();
    offersBox.hidden = offers.length === 0;
    chipsList.innerHTML = "";
    offers.forEach((o) => {
      const li = document.createElement("li");
      const chip = document.createElement("button");
      chip.type = "button"; chip.className = "coupon-chip"; chip.dataset.code = o.code;
      const part = (cls, text) => { const s = document.createElement("span"); s.className = "coupon-chip__" + cls; s.textContent = text; chip.appendChild(s); };
      part("code", o.code);
      part("off", `${Number(o.percent)}% off`);
      part("for", "on " + o.names.join(", "));
      part("cta", "Tap to apply");
      chip.addEventListener("click", () => { couponInput.value = o.code; applyCoupon(); });
      li.appendChild(chip); chipsList.appendChild(li);
    });
  }
  function showCouponState() {
    host.querySelector("#couponInputRow").hidden = !!coupon;
    host.querySelector("#couponApplied").hidden = !coupon;
    if (coupon) host.querySelector("#couponAppliedText").textContent = `${coupon.code} applied`;
    renderCouponOffers();
  }
  async function applyCoupon() {
    const code = couponInput.value.trim().toUpperCase();
    if (!code) { setCouponMessage("Enter a coupon code first.", "error"); return; }
    applyBtn.disabled = true; setCouponMessage("Checking…");
    try {
      const res = await Api.post("/api", { action: "coupon-check", couponCode: code, paymentMethod, items: checkoutLines(cartItems) });
      coupon = { code: res.code, lines: res.lines };
      couponInput.value = "";
      setCouponMessage(`You save ${formatMoney(res.pricing.discount)} on this order.`, "success");
    } catch (err) { coupon = null; setCouponMessage(err.message || "That coupon couldn't be applied.", "error"); }
    applyBtn.disabled = false; showCouponState(); renderPricing();
  }
  applyBtn.addEventListener("click", applyCoupon);
  couponInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } });
  host.querySelector("#removeCouponBtn").addEventListener("click", () => { coupon = null; setCouponMessage(""); showCouponState(); renderPricing(); });
  showCouponState();

  function updatePlaceOrderState() {
    const btn = host.querySelector("#placeOrderBtn");
    btn.disabled = !selectedAddressId || (paymentMethod === "cod" && blocked.length > 0);
  }
  renderPricing();
  updatePlaceOrderState();

  host.querySelector("#checkoutForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const errorEl = host.querySelector("#checkoutError");
    errorEl.hidden = true;
    const address = DB.getAddressById(selectedAddressId);
    if (!address) { errorEl.textContent = "Please choose a delivery address."; errorEl.hidden = false; return; }
    placeOrder({ address, items: cartItems, paymentMethod, isBuyNow: !!buyNow, couponCode: coupon ? coupon.code : "" });
  });
};

// What the server needs to know about each line: only ids, quantity and the customer's design. Never prices.
function checkoutLines(items) {
  return items.map((it) => ({ productId: it.productId, variantId: it.variantId || null, quantity: it.quantity, ...(it.custom ? { custom: { id: it.custom.id, front: it.custom.front, back: it.custom.back } } : {}) }));
}

function buyNowToItems(buyNow) {
  return buyNow.map((b) => {
    const p = DB.getProductById(b.productId);
    if (!p) return null;
    const variant = b.variantId ? p.variants.find((v) => v.variantId === b.variantId) : null;
    const extra = Cart.customExtra(p, b.custom);
    return {
      productId: p.id, variantId: b.variantId || null, product: p, variant, quantity: b.quantity,
      custom: b.custom || null, customId: (b.custom && b.custom.id) || null,
      unitPrice: (variant ? variant.price : p.price) + extra, mrp: (variant ? variant.mrp : p.mrp) + extra,
      discountPercent: variant ? variant.discountPercent ?? p.discountPercent : p.discountPercent,
      codAvailable: p.codAvailable && !b.custom, codHandlingFee: p.codHandlingFee,
      freeShipping: p.freeShipping, shippingCharge: p.shippingCharge,
      stock: variant ? variant.stock : p.stock, productName: p.name, image: (b.custom && b.custom.mockupFront) || firstImage(p),
    };
  }).filter(Boolean);
}

function formatAddress(a) {
  return [a.houseFlat, a.road, a.villageTown, a.area, a.city, a.district, a.state, a.pin].filter(Boolean).join(", ");
}

let placingOrder = false;
async function placeOrder({ address, items, paymentMethod, isBuyNow, couponCode }) {
  if (placingOrder) return;
  const overlay = $("#paymentOverlay"), errorEl = $("#checkoutError");
  const isCod = paymentMethod === "cod";
  $("#paymentOverlayTitle").textContent = isCod ? "Placing your order" : "Taking you to PayU";
  placingOrder = true; overlay.hidden = false; errorEl.hidden = true;
  try {
    // The server re-reads every price, stock level, coupon and COD rule from Firestore, creates the order and (online) signs the PayU request.
    const res = await Api.post("/api", {
      action: "payu-create", clientId: PAYU_KEY, paymentMethod, addressId: address.id, isBuyNow: !!isBuyNow, couponCode: couponCode || "",
      items: checkoutLines(items),
    });
    if (isBuyNow) Cart.clearBuyNow();
    if (res.direct) {
      // Cash on Delivery: the order already exists (waiting for admin approval). Wait a moment for it to reach this device, then show it.
      const t0 = Date.now();
      while (!DB.getOrderById(res.orderId) && Date.now() - t0 < 6000) await new Promise((r) => setTimeout(r, 150));
      placingOrder = false; overlay.hidden = true;
      goTo(buildHash("/order-details", { id: res.orderId, placed: "1" }));
      return;
    }
    const form = $("#payuRedirectForm");
    form.action = res.action; form.method = "post"; form.innerHTML = "";
    Object.entries(res.fields).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden"; input.name = name; input.value = value;
      form.appendChild(input);
    });
    form.submit(); // leaves for PayU; the overlay stays up until the page unloads
  } catch (err) {
    placingOrder = false; overlay.hidden = true;
    errorEl.textContent = err.message || "We couldn't place the order. Please try again.";
    errorEl.hidden = false;
    errorEl.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

/* ---- Address dialog (shared: checkout + My addresses) ---- */
function openAddressDialog(address, onSaved) {
  const dlg = $("#addressDialog");
  if (!dlg) return;
  const form = $("#addressForm", dlg);
  form.reset();
  $("#addressFormError", dlg).hidden = true;
  $("#addressDialogTitle", dlg).textContent = address ? "Edit address" : "Add new address";
  $("#addressId", dlg).value = address?.id || "";
  if (address) {
    ["fullName", "phone", "houseFlat", "road", "villageTown", "area", "city", "district", "state", "pin", "landmark"].forEach((f) => {
      const el = form.elements[f]; if (el) el.value = address[f] || "";
    });
    form.elements["addressType"].value = address.addressType || "home";
    form.elements["isDefault"].checked = !!address.isDefault;
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const phone = String(fd.get("phone") || "").trim(), pin = String(fd.get("pin") || "").trim();
    if (!/^[6-9]\d{9}$/.test(phone)) return showAddrError("Enter a valid 10-digit mobile number.");
    if (!/^[1-9]\d{5}$/.test(pin)) return showAddrError("Enter a valid 6-digit PIN code.");
    const user = Auth.currentUser();
    const saved = DB.saveAddress({
      id: fd.get("addressId") || undefined, userId: user.uid,
      fullName: fd.get("fullName").trim(), phone, houseFlat: fd.get("houseFlat").trim(),
      road: fd.get("road").trim(), villageTown: fd.get("villageTown").trim(), area: fd.get("area").trim(),
      city: fd.get("city").trim(), district: fd.get("district").trim(), state: fd.get("state"),
      pin, landmark: fd.get("landmark").trim(), addressType: fd.get("addressType"), isDefault: fd.get("isDefault") === "on",
    });
    closeDialog(dlg);
    toast("Address saved", "success");
    onSaved?.(saved);
  };
  function showAddrError(msg) { const el = $("#addressFormError", dlg); el.textContent = msg; el.hidden = false; }
  openDialog(dlg);
}

/* ---- Login / Register ---- */
function setBusy(btn, busy) { if (btn) btn.disabled = busy; }

PageControllers.login = function (host, params) {
  const nextRoute = params.get("next");
  const errorEl = host.querySelector("#authError");
  function afterAuth() { goTo(nextRoute ? "#" + nextRoute : buildHash("/")); }
  host.querySelector("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = host.querySelector("#loginSubmit");
    setBusy(btn, true); errorEl.hidden = true;
    try {
      await Auth.signIn(host.querySelector("#loginEmail").value.trim(), host.querySelector("#loginPassword").value);
      toast("Welcome back!", "success");
      afterAuth();
    } catch (err) { errorEl.textContent = err.message; errorEl.hidden = false; }
    finally { setBusy(btn, false); }
  });
  host.querySelector("#googleSignInBtn").addEventListener("click", async () => {
    errorEl.hidden = true;
    try { await Auth.signInWithGoogle(); toast("Signed in with Google", "success"); afterAuth(); }
    catch (err) { errorEl.textContent = err.message; errorEl.hidden = false; }
  });
  host.querySelector("#forgotPasswordBtn")?.addEventListener("click", () => {
    const typed = host.querySelector("#loginEmail").value.trim();
    if (typed) host.querySelector("#resetEmail").value = typed;
    openDialog(host.querySelector("#resetDialog"));
  });
  host.querySelector("#resetForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const resetErr = host.querySelector("#resetError"), btn = host.querySelector("#resetSubmit");
    setBusy(btn, true); resetErr.hidden = true;
    try {
      await Auth.sendPasswordReset(host.querySelector("#resetEmail").value.trim());
      closeDialog(host.querySelector("#resetDialog"));
      toast("If an account exists for that email, a reset link is on its way.", "success", 5000);
    } catch (err) { resetErr.textContent = err.message; resetErr.hidden = false; }
    finally { setBusy(btn, false); }
  });
};

PageControllers.register = function (host) {
  const errorEl = host.querySelector("#authError");
  host.querySelector("#registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = host.querySelector("#regPassword").value, confirmPw = host.querySelector("#regConfirm").value;
    if (password !== confirmPw) { errorEl.textContent = "Passwords don't match."; errorEl.hidden = false; return; }
    const btn = host.querySelector("#registerSubmit");
    setBusy(btn, true); errorEl.hidden = true;
    try {
      await Auth.signUp({
        fullName: host.querySelector("#regName").value.trim(), email: host.querySelector("#regEmail").value.trim(),
        phone: host.querySelector("#regPhone").value.trim(), password,
      });
      toast("Account created!", "success");
      goTo(buildHash("/"));
    } catch (err) { errorEl.textContent = err.message; errorEl.hidden = false; }
    finally { setBusy(btn, false); }
  });
  host.querySelector("#googleSignInBtn").addEventListener("click", async () => {
    errorEl.hidden = true;
    try { await Auth.signInWithGoogle(); toast("Signed in with Google", "success"); goTo(buildHash("/")); }
    catch (err) { errorEl.textContent = err.message; errorEl.hidden = false; }
  });
};

/* ---- Profile ---- */
PageControllers.profile = function (host) {
  const user = Auth.currentUser();
  host.querySelector("#profileHeadName").textContent = user.fullName;
  host.querySelector("#profileHeadEmail").textContent = user.email;
  host.querySelector("#profileInitials").textContent = (user.fullName || "?").split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();
  host.querySelector("#profileName").value = user.fullName;
  host.querySelector("#profileEmail").value = user.email;
  host.querySelector("#profilePhone").value = user.phone || "";
  host.querySelector("#passwordProviderNote").hidden = user.provider === "password";
  host.querySelector("#passwordForm").hidden = user.provider !== "password";

  host.querySelectorAll("[data-panel-link]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const key = link.dataset.panelLink;
      host.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== key));
      host.querySelectorAll("[data-panel-link]").forEach((l) => l.removeAttribute("aria-current"));
      link.setAttribute("aria-current", "page");
      if (key === "recent") renderRecent();
    });
  });

  function renderRecent() {
    const products = RecentlyViewed.getProducts();
    renderProductGrid(host.querySelector("#recentGrid"), products);
    host.querySelector("#recentEmpty").hidden = products.length !== 0;
  }
  host.querySelector("#clearRecentBtn")?.addEventListener("click", () => { RecentlyViewed.clear(); renderRecent(); });

  const avatarImg = host.querySelector("#profileAvatar"), initialsEl = host.querySelector("#profileInitials");
  function showAvatar(url) { if (!url) return; avatarImg.src = url; avatarImg.hidden = false; initialsEl.hidden = true; }
  showAvatar(user.photoURL);
  host.querySelector("#changePhotoBtn")?.addEventListener("click", () => host.querySelector("#avatarInput").click());
  host.querySelector("#avatarInput")?.addEventListener("change", async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try { const url = await uploadImage(file, "avatars/" + user.uid, 240); DB.updateUser(user.uid, { photoURL: url }); showAvatar(url); toast("Photo updated", "success"); }
    catch (err) { toast(err.message || "Couldn't upload the photo.", "error"); }
  });

  host.querySelector("#profileForm").addEventListener("submit", (e) => {
    e.preventDefault();
    DB.updateUser(user.uid, { fullName: host.querySelector("#profileName").value.trim(), phone: host.querySelector("#profilePhone").value.trim() });
    toast("Profile updated", "success");
    updateAccountMenu();
  });
  host.querySelector("#passwordForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorEl = host.querySelector("#passwordError");
    const newPw = host.querySelector("#newPassword").value, confirmPw = host.querySelector("#confirmNewPassword").value;
    if (newPw !== confirmPw) { errorEl.textContent = "New passwords don't match."; errorEl.hidden = false; return; }
    try { await Auth.changePassword(host.querySelector("#currentPassword").value, newPw); errorEl.hidden = true; e.target.reset(); toast("Password changed", "success"); }
    catch (err) { errorEl.textContent = err.message; errorEl.hidden = false; }
  });
};

/* ---- Notifications and Messages (the shopper's side) ---- */
const NOTE_ICONS = { order: "i-package", message: "i-message", offer: "i-gift", system: "i-bell" };

// "Just now", "5 min ago", "3 h ago", "Yesterday", then the date.
function agoText(ms) {
  const t = Number(ms) || 0;
  if (!t) return "";
  const diff = Date.now() - t;
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} h ago`;
  if (diff < 172800000) return "Yesterday";
  return formatDate(t);
}

// The small status label of a conversation (the shopper and the admin see slightly different words).
const TICKET_WORDS = { customer: { open: "Waiting for reply", replied: "Replied", resolved: "Resolved" }, admin: { open: "Needs reply", replied: "Replied", resolved: "Resolved" } };
function ticketBadge(el, status, side) {
  const st = TICKET_WORDS.customer[status] ? status : "open";
  el.textContent = TICKET_WORDS[side][st];
  if (st === "open") el.dataset.tone = "warning"; else if (st === "resolved") el.dataset.tone = "success"; else delete el.dataset.tone;
}

// One chat bubble. Everything typed by people goes in as text, never as markup.
function bubbleEl(m, ticket, side) {
  const li = document.createElement("li");
  const by = m.by === "admin" ? "admin" : m.by === "system" ? "system" : "customer";
  li.className = "bubble"; li.dataset.bubble = ""; li.dataset.by = by;
  const mine = by === (side === "admin" ? "admin" : "customer");
  const who = document.createElement("p"); who.className = "bubble__who";
  who.textContent = mine ? "You" : by === "system" ? (m.byName || "Update") : (m.byName || (by === "customer" && ticket ? ticket.userName : "") || "Support");
  const text = document.createElement("p"); text.className = "bubble__text"; text.textContent = m.text || "";
  const time = document.createElement("time"); time.className = "bubble__time"; time.textContent = formatDateTime(m.at);
  li.appendChild(who);
  const pics = (Array.isArray(m.images) ? m.images : []).filter((u) => typeof u === "string" && /^https:\/\//.test(u)).slice(0, 4);
  if (pics.length) {
    const wrap = document.createElement("div"); wrap.className = "bubble__photos"; wrap.dataset.count = String(pics.length);
    pics.forEach((u, i) => {
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "bubble__photo"; btn.setAttribute("aria-label", `Open photo ${i + 1} of ${pics.length}`);
      const img = document.createElement("img"); img.src = u; img.alt = "Photo in the conversation"; img.loading = "lazy"; img.decoding = "async";
      btn.appendChild(img); btn.addEventListener("click", () => openLightbox(pics, i)); wrap.appendChild(btn);
    });
    li.appendChild(wrap);
  }
  if (m.text) li.appendChild(text);
  li.appendChild(time);
  return li;
}

/* ---- Photos for a message: choose (camera or gallery), see small previews, remove one, upload when sending ---- */
const MESSAGE_PHOTO_MAX = 4;
function makeAttach(root) {
  const input = root.querySelector("[data-attach-input]"), list = root.querySelector("[data-attach-list]"), pick = root.querySelector("[data-attach-pick]");
  let files = [];
  const previews = new Map();
  const draw = () => {
    list.innerHTML = ""; list.hidden = files.length === 0;
    files.forEach((f, i) => {
      const li = document.createElement("li"); li.className = "attach__item";
      const img = document.createElement("img"); img.alt = `Photo ${i + 1} to send`; img.src = previews.get(f);
      const rm = document.createElement("button"); rm.type = "button"; rm.className = "attach__remove"; rm.setAttribute("aria-label", `Remove photo ${i + 1}`); rm.textContent = "\u00d7";
      rm.addEventListener("click", () => { URL.revokeObjectURL(previews.get(f)); previews.delete(f); files = files.filter((x) => x !== f); draw(); });
      li.append(img, rm); list.appendChild(li);
    });
    if (input) input.disabled = files.length >= MESSAGE_PHOTO_MAX;
    if (pick) pick.classList.toggle("is-full", files.length >= MESSAGE_PHOTO_MAX);
  };
  if (input) input.addEventListener("change", () => {
    const chosen = Array.from(input.files || []);
    const good = chosen.filter(isPhotoFile);
    if (good.length < chosen.length) toast("Only pictures can be sent (JPG, PNG or WebP).", "error", 4000);
    const room = Math.max(0, MESSAGE_PHOTO_MAX - files.length);
    if (good.length > room) toast(`You can send up to ${MESSAGE_PHOTO_MAX} photos at a time.`, "default", 4000);
    good.slice(0, room).forEach((f) => { previews.set(f, URL.createObjectURL(f)); files.push(f); });
    input.value = ""; draw();
  });
  draw();
  return {
    files: () => files.slice(), count: () => files.length,
    clear() { previews.forEach((u) => URL.revokeObjectURL(u)); previews.clear(); files = []; draw(); },
    busy(on) { if (input) input.disabled = !!on || files.length >= MESSAGE_PHOTO_MAX; if (pick) pick.classList.toggle("is-busy", !!on); list.querySelectorAll(".attach__remove").forEach((b) => { b.disabled = !!on; }); },
  };
}
// onStep(i, total) lets the Send button say "Uploading photo 2 of 3…".
async function uploadMessagePhotos(files, ownerUid, onStep) {
  const urls = [];
  for (let i = 0; i < files.length; i += 1) {
    if (onStep) onStep(i + 1, files.length);
    urls.push(await uploadImage(files[i], "support/" + ownerUid, 1280, 0.8));
  }
  return urls;
}

PageControllers.notifications = function (host) {
  const list = host.querySelector("#notifList"), empty = host.querySelector("#notifEmpty"), foot = host.querySelector("#notifFoot");
  const markAll = host.querySelector("#markAllReadBtn"), tpl = host.querySelector("#tpl-notif-item");
  const fresh = new Set();   // what was new when the page opened keeps its dot while it is read, then it is simply "seen"
  let seenTimer = 0;

  function render() {
    const items = Inbox.notifications();
    items.forEach((n) => { if (n.read !== true) fresh.add(n.id); });
    list.innerHTML = "";
    items.forEach((n) => {
      const node = tpl.content.cloneNode(true), li = node.querySelector("[data-notif]");
      li.dataset.id = n.id;
      li.classList.toggle("is-unread", fresh.has(n.id));
      const link = li.querySelector('[data-field="link"]'), href = safeHash(n.link);
      if (href) link.href = href; else link.removeAttribute("href");
      li.querySelector('[data-field="icon"]').setAttribute("href", "#" + (NOTE_ICONS[n.type] || "i-bell"));
      li.querySelector('[data-field="title"]').textContent = n.title || "";
      li.querySelector('[data-field="text"]').textContent = n.body || "";
      const time = li.querySelector('[data-field="time"]');
      time.textContent = agoText(n.createdAt);
      if (n.createdAt) time.dateTime = new Date(n.createdAt).toISOString();
      list.appendChild(node);
    });
    empty.hidden = items.length > 0; foot.hidden = items.length === 0;
    const unread = Inbox.unreadCount();
    markAll.hidden = unread === 0;
    // Seen means no longer new: a moment after they are on screen they are marked, and the badge drops.
    clearTimeout(seenTimer);
    if (unread) seenTimer = setTimeout(() => Inbox.markAllRead(), 1500);
  }
  list.addEventListener("click", (e) => { const li = e.target.closest("[data-notif]"); if (li) Inbox.markRead([li.dataset.id]); });
  markAll.addEventListener("click", () => { fresh.clear(); Inbox.markAllRead(); render(); });

  // ---- notifications on this device ----
  const card = host.querySelector("#pushCard"), sub = host.querySelector("#pushCardSub");
  const enableBtn = host.querySelector("#pushEnableBtn"), testBtn = host.querySelector("#pushTestBtn"), disableBtn = host.querySelector("#pushDisableBtn");
  const WORDS = {
    on: "On for this device. Order updates and our replies reach you here, even when the website is closed.",
    off: "Get order updates and our replies as notifications on this device, even when the website is closed.",
    install: "On iPhone and iPad, first add this website to your Home Screen (Share, then Add to Home Screen), open it from there, and turn notifications on.",
    blocked: "Notifications are blocked for this website. Allow them in your browser’s site settings to turn them on.",
    elsewhere: "Our notifications are sent from sayat.store. Open sayat.store on this phone, log in, and turn them on there.",
  };
  const mainLink = host.querySelector("#pushOpenMain");
  function renderPush() {
    const s = Push.state();
    card.hidden = !WORDS[s];
    sub.textContent = WORDS[s] || "";
    enableBtn.hidden = s !== "off"; testBtn.hidden = s !== "on"; disableBtn.hidden = s !== "on";
    if (mainLink) { mainLink.hidden = s !== "elsewhere"; mainLink.href = Push.mainUrl(); }
  }
  const guard = async (btn, work, done) => {
    btn.disabled = true;
    try { await work(); if (done) toast(done, "success"); }
    catch (err) { toast(err.message || "Something went wrong. Please try again.", "error", 7000); }
    btn.disabled = false; renderPush();
  };
  enableBtn.addEventListener("click", () => guard(enableBtn, () => Push.enable(), "Notifications are on"));
  const resultEl = host.querySelector("#pushResult");
  testBtn.addEventListener("click", async () => {
    testBtn.disabled = true; if (resultEl) resultEl.hidden = true;
    try {
      const r = Push.testResult(await Inbox.sendTest());
      if (resultEl) { resultEl.textContent = r.text; resultEl.dataset.tone = r.ok ? "ok" : "bad"; resultEl.hidden = false; }
      toast(r.ok ? "Test sent" : "The test did not reach this device", r.ok ? "success" : "error", 5000);
    } catch (err) { toast(err.message || "Something went wrong. Please try again.", "error", 7000); }
    testBtn.disabled = false; renderPush();
  });
  disableBtn.addEventListener("click", () => guard(disableBtn, () => Push.disable(), "Notifications are off for this device"));

  // ---- news and new arrivals ----
  const offers = host.querySelector("#offersToggle");
  const syncOffers = () => { offers.checked = Inbox.offersOn(); };
  offers.addEventListener("change", async () => {
    const wanted = offers.checked;
    try { await Inbox.setOffers(wanted); toast(wanted ? "You will get news and new arrivals" : "We will not send you news", "success"); }
    catch (err) { offers.checked = !wanted; toast(err.message || "Couldn’t save that. Please try again.", "error"); }
  });

  const onData = (e) => { const k = e.detail && e.detail.key; if (k === "notifications") render(); else if (k === "prefs") syncOffers(); };
  document.addEventListener("db:change", onData);
  document.addEventListener("push:change", renderPush);
  syncOffers(); render(); renderPush();
  return () => { clearTimeout(seenTimer); document.removeEventListener("db:change", onData); document.removeEventListener("push:change", renderPush); };
};

PageControllers.messages = function (host, params, sub) {
  const user = Auth.currentUser();
  const views = { list: host.querySelector("#msgList"), new: host.querySelector("#msgNew"), thread: host.querySelector("#msgThread") };
  const show = (name) => Object.entries(views).forEach(([k, el]) => { el.hidden = k !== name; });
  const stops = [];
  const onTickets = (fn) => {
    const handler = (e) => { if (e.detail && e.detail.key === "tickets") fn(); };
    document.addEventListener("db:change", handler);
    stops.push(() => document.removeEventListener("db:change", handler));
  };

  // ---- all conversations ----
  function wireList() {
    const list = host.querySelector("#ticketList"), empty = host.querySelector("#ticketEmpty"), tpl = host.querySelector("#tpl-ticket-row");
    const draw = () => {
      const tickets = Inbox.myTickets();
      list.innerHTML = "";
      tickets.forEach((t) => {
        const node = tpl.content.cloneNode(true), li = node.querySelector("[data-ticket]");
        li.classList.toggle("is-unread", t.customerUnread === true);
        li.querySelector('[data-field="link"]').href = "#/messages/" + encodeURIComponent(t.id);
        li.querySelector('[data-field="subject"]').textContent = t.subject || "Message";
        li.querySelector('[data-field="preview"]').textContent = (t.lastBy === "customer" ? "You: " : "") + (t.lastMessage || "");
        ticketBadge(li.querySelector('[data-field="status"]'), t.status, "customer");
        li.querySelector('[data-field="time"]').textContent = agoText(t.lastAt);
        list.appendChild(node);
      });
      list.hidden = tickets.length === 0; empty.hidden = tickets.length > 0;
    };
    draw(); onTickets(draw);
  }

  // ---- a new message ----
  function wireNew() {
    const form = host.querySelector("#newTicketForm"), errEl = host.querySelector("#newTicketError"), btn = host.querySelector("#newTicketSubmit");
    const subject = host.querySelector("#ticketSubject"), text = host.querySelector("#ticketText"), count = host.querySelector("#ticketCount"), orderSel = host.querySelector("#ticketOrder");
    DB.getOrders({ userId: user.uid }).slice(0, 20).forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.orderId; opt.textContent = `Order ${o.orderId} · ${formatDate(o.createdAt)}`;
      orderSel.appendChild(opt);
    });
    const pre = params.get("order"); if (pre && DB.getOrderById(pre)) orderSel.value = pre;
    text.addEventListener("input", () => { count.textContent = String(text.value.length); });
    const fail = (msg, field) => { errEl.textContent = msg; errEl.hidden = false; if (field) field.focus(); };
    const attach = makeAttach(form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.hidden = true;
      const s = subject.value.trim(), t = text.value.trim(), n = attach.count();
      if (s.length < 3) return fail("Please add a short subject.", subject);
      if (t.length < 2 && !n) return fail("Please write your message or add a photo.", text);
      btn.disabled = true; attach.busy(true); btn.textContent = n ? "Uploading…" : "Sending…";
      try {
        const images = n ? await uploadMessagePhotos(attach.files(), user.uid, (i, total) => { btn.textContent = `Uploading photo ${i} of ${total}…`; }) : [];
        btn.textContent = "Sending…";
        const res = await Inbox.send({ subject: s, text: t, orderId: orderSel.value || "", ...(images.length ? { images } : {}) });
        attach.clear();
        toast("Message sent. We will reply right here.", "success");
        goTo("#/messages/" + encodeURIComponent(res.ticketId));
      } catch (err) { fail(err.message || "We couldn’t send your message. Please try again."); btn.disabled = false; attach.busy(false); btn.textContent = "Send message"; errEl.scrollIntoView({ block: "center" }); }
    });
  }

  // ---- one conversation ----
  function wireThread(id) {
    const subjectEl = host.querySelector("#threadSubject"), statusEl = host.querySelector("#threadStatus"), orderEl = host.querySelector("#threadOrder");
    const listEl = host.querySelector("#threadList"), closed = host.querySelector("#threadClosed"), form = host.querySelector("#replyForm");
    const text = host.querySelector("#replyText"), btn = host.querySelector("#replySubmit");
    let ticket = null, shown = 0, gaveUp = false;

    const head = () => {
      ticket = Inbox.ticketById(id);
      if (ticket && ticket.userId !== user.uid) ticket = null;
      if (!ticket) {
        subjectEl.textContent = gaveUp ? "We couldn’t find this conversation" : "Loading…";
        statusEl.hidden = true; orderEl.hidden = true; closed.hidden = true; form.hidden = true;
        return;
      }
      statusEl.hidden = false; form.hidden = false;
      subjectEl.textContent = ticket.subject || "Message";
      ticketBadge(statusEl, ticket.status, "customer");
      if (ticket.orderId) { orderEl.hidden = false; orderEl.textContent = "Order " + ticket.orderId; orderEl.href = buildHash("/order-details", { id: ticket.orderId }); } else orderEl.hidden = true;
      closed.hidden = ticket.status !== "resolved";
      if (ticket.customerUnread === true) Inbox.markTicketSeen(ticket, "customer");   // opening it = seen
    };
    const draw = (messages) => {
      const list = (messages || []).slice();
      listEl.innerHTML = "";
      list.forEach((m) => listEl.appendChild(bubbleEl(m, ticket, "customer")));
      if (list.length !== shown) { shown = list.length; listEl.lastElementChild?.scrollIntoView({ block: "end" }); }
    };
    head();
    stops.push(Inbox.watchThread(id, (messages, err) => {
      if (err) { gaveUp = true; head(); return; }
      draw(messages);
    }));
    onTickets(head);
    const giveUp = setTimeout(() => { if (!ticket) { gaveUp = true; head(); } }, 6000);
    stops.push(() => clearTimeout(giveUp));

    const attach = makeAttach(form);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const t = text.value.trim(), n = attach.count();
      if (t.length < 2 && !n) { text.focus(); return; }
      btn.disabled = true; attach.busy(true);
      const label = btn.textContent;
      try {
        const images = n ? await uploadMessagePhotos(attach.files(), user.uid, (i, total) => { btn.textContent = `Uploading photo ${i} of ${total}…`; }) : [];
        btn.textContent = "Sending…";
        await Inbox.send({ ticketId: id, text: t, ...(images.length ? { images } : {}) });   // the new bubble arrives through the live listener
        text.value = ""; attach.clear();
      } catch (err) { toast(err.message || "We couldn’t send that. Please try again.", "error", 9000); }
      btn.disabled = false; attach.busy(false); btn.textContent = label;
    });
    text.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") form.requestSubmit(); });
  }

  if (sub === "new") { show("new"); wireNew(); }
  else if (sub) { let id = sub; try { id = decodeURIComponent(sub); } catch { /* keep it as typed */ } show("thread"); wireThread(id); }
  else { show("list"); wireList(); }
  return () => stops.forEach((stop) => { try { stop(); } catch { /* already stopped */ } });
};

const STATUS_WORDS = {
  cod_pending: "Pay on delivery", cod_advance_paid: "COD advance paid (old order)",
  pending_admin_approval: "Pending approval", pending_admin_confirmation: "Pending confirmation (old)",
  submitted_to_qikink: "Processing", submit_failed: "Confirmed",   // statuses of old test orders only
};
const CUSTOMER_STATUS_WORDS = { submitted_to_qikink: "Processing", submit_failed: "Confirmed", pending_admin_confirmation: "Pending confirmation", cod_advance_paid: "COD advance paid" };
function customerStatusLabel(status) { return CUSTOMER_STATUS_WORDS[status] || statusLabel(status); }
function statusLabel(status) { return STATUS_WORDS[status] || status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); }

/* ---- Addresses ---- */
PageControllers.addresses = function (host) {
  const user = Auth.currentUser();
  function render() {
    const list = DB.getAddresses(user.uid);
    const grid = host.querySelector("#addressList"); grid.innerHTML = "";
    host.querySelector("#addressEmpty").hidden = list.length !== 0;
    const tpl = document.getElementById("tpl-address-card");
    list.forEach((addr) => {
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-address-card]"); root.dataset.id = addr.id;
      node.querySelector('[data-field="name"]').textContent = addr.fullName;
      node.querySelector('[data-field="type"]').textContent = addr.addressType[0].toUpperCase() + addr.addressType.slice(1);
      node.querySelector('[data-field="default"]').hidden = !addr.isDefault;
      node.querySelector('[data-field="address"]').textContent = formatAddress(addr);
      node.querySelector('[data-field="phone"]').textContent = "+91 " + addr.phone;
      node.querySelector('[data-action="edit-address"]').addEventListener("click", () => openAddressDialog(addr, render));
      node.querySelector('[data-action="set-default"]').addEventListener("click", () => { DB.saveAddress({ ...addr, isDefault: true }); render(); });
      node.querySelector('[data-action="delete-address"]').addEventListener("click", () => { if (confirm("Delete this address?")) { DB.deleteAddress(addr.id); render(); } });
      grid.appendChild(node);
    });
  }
  host.querySelector("#addAddressBtn")?.addEventListener("click", () => openAddressDialog(null, render));
  host.querySelector("#addFirstAddressBtn")?.addEventListener("click", () => openAddressDialog(null, render));
  render();
};

/* ---- Wishlist ---- */
PageControllers.wishlist = function (host) {
  function render() {
    const products = Wishlist.getProducts();
    const grid = host.querySelector("#wishlistGrid"); grid.innerHTML = "";
    host.querySelector("#wishlistEmpty").hidden = products.length !== 0;
    host.querySelector("#wishlistCountText").hidden = products.length === 0;
    if (products.length) host.querySelector("#wishlistCountText").textContent = `${products.length} item${products.length === 1 ? "" : "s"} saved`;
    const tpl = document.getElementById("tpl-wishlist-item");
    products.forEach((p) => {
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-wishlist-card]"); root.dataset.id = p.id;
      const href = buildHash("/product", { id: p.id });
      node.querySelector('[data-field="imageLink"]').href = href;
      if (firstImage(p)) node.querySelector('[data-field="image"]').src = firstImage(p);
      const brandEl = node.querySelector('[data-field="brand"]'); brandEl.textContent = p.brand || ""; brandEl.hidden = !p.brand;
      const titleLink = node.querySelector('[data-field="titleLink"]'); titleLink.textContent = p.name; titleLink.href = href;
      const price = DB.effectivePrice(p);
      node.querySelector('[data-field="price"]').textContent = formatMoney(price);
      fillPrice(node, price, DB.effectiveMrp(p));
      const stock = DB.totalStock(p);
      const stockText = node.querySelector('[data-field="stockText"]'); stockText.textContent = stock === 0 ? "Sold out" : ""; stockText.hidden = stock !== 0;
      grid.appendChild(node);
    });
  }
  render();
  document.addEventListener("wishlist:change", render);
  return () => document.removeEventListener("wishlist:change", render);
};

/* ---- Orders list ---- */
PageControllers.orders = function (host) {
  const user = Auth.currentUser();
  let filter = "all", page = 1;
  const PAGE_SIZE = 6;
  function matches(o) {
    if (filter === "active") return !["delivered", "cancelled", "rejected", "returned"].includes(o.orderStatus);
    if (filter === "delivered") return o.orderStatus === "delivered";
    if (filter === "closed") return ["cancelled", "rejected", "returned"].includes(o.orderStatus);
    return true;
  }
  function render() {
    const all = DB.getOrders({ userId: user.uid }).filter(matches);
    const list = host.querySelector("#orderList"); list.innerHTML = ""; list.removeAttribute("aria-busy");
    const visible = all.slice(0, page * PAGE_SIZE);
    const tpl = document.getElementById("tpl-order-card"), thumbTpl = document.getElementById("tpl-order-thumb");
    visible.forEach((o) => {
      const node = tpl.content.cloneNode(true);
      node.querySelector('[data-field="orderId"]').textContent = o.orderId;
      node.querySelector('[data-field="date"]').textContent = formatDate(o.createdAt);
      const statusEl = node.querySelector('[data-field="status"]'); statusEl.textContent = customerStatusLabel(o.orderStatus); statusEl.dataset.status = o.orderStatus;
      const itemsWrap = node.querySelector('[data-field="items"]');
      o.items.forEach((it) => { const t = thumbTpl.content.cloneNode(true); if (it.image) t.querySelector("img").src = it.image; t.querySelector('[data-field="name"]').textContent = it.productName; itemsWrap.appendChild(t); });
      node.querySelector('[data-field="total"]').textContent = formatMoney(orderTotalOf(o));
      node.querySelector('[data-field="payment"]').textContent = o.payment.method === "cod" ? "Cash on Delivery" : "Paid online";
      const link = buildHash("/order-details", { id: o.orderId });
      node.querySelector('[data-field="detailsLink"]').href = link;
      node.querySelector('[data-field="trackLink"]').href = link + "&track=1";
      // After delivery, offer the review straight from the list (the "To review" page shows every product waiting for a review).
      if (o.orderStatus === "delivered" && o.items.some((it) => !DB.hasReviewed(user.uid, it.productId, o.orderId))) {
        node.querySelector('[data-field="reviewLink"]').hidden = false;
        node.querySelector('[data-field="trackLink"]').hidden = true;
      }
      list.appendChild(node);
    });
    host.querySelector("#ordersEmpty").hidden = all.length !== 0;
    if (all.length === 0) {
      host.querySelector("#ordersEmptyTitle").textContent = filter === "all" ? "You haven't placed any orders yet" : "Nothing here";
      host.querySelector("#ordersEmptyText").textContent = filter === "all" ? "When you do, you'll be able to track them here." : "Try a different filter.";
    }
    host.querySelector("#loadMoreOrders").hidden = visible.length >= all.length;
  }
  host.querySelector("#orderFilters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]"); if (!btn) return;
    host.querySelectorAll("[data-filter]").forEach((b) => { b.setAttribute("aria-selected", "false"); b.tabIndex = -1; });
    btn.setAttribute("aria-selected", "true"); btn.tabIndex = 0;
    filter = btn.dataset.filter; page = 1; render();
  });
  host.querySelector("#loadMoreOrders").addEventListener("click", () => { page += 1; render(); });
  host.querySelector("#retryOrders")?.addEventListener("click", render);
  render();
};

/* ---- Order details (customer) ---- */
const ORDER_STEPS = ["placed", "payment", "confirmed", "packed", "shipped", "out_for_delivery", "delivered"];
const STATUS_TO_STEP = { pending_admin_approval: "placed", pending_admin_confirmation: "payment", confirmed: "confirmed", submit_failed: "confirmed", submitted_to_qikink: "confirmed", processing: "confirmed", packed: "packed", shipped: "shipped", out_for_delivery: "out_for_delivery", delivered: "delivered" };

PageControllers.orderDetails = function (host, params) {
  const id = params.get("id");
  const order = id && DB.getOrderById(id);
  const notFound = host.querySelector("#orderNotFound"), view = host.querySelector("#orderView");
  if (!order) { notFound.hidden = false; view.hidden = true; return; }
  notFound.hidden = true; view.hidden = false;
  const due = orderDueAtDelivery(order);

  if (params.get("placed") === "1") {
    if (!order.isBuyNow) Cart.clear();
    const banner = host.querySelector("#orderPlacedBanner"); banner.hidden = false;
    if (order.payment.method === "cod") {
      host.querySelector("#orderPlacedTitle").textContent = "Order placed. Thank you!";
      host.querySelector("#orderPlacedText").textContent = `Pay ${formatMoney(due)} in cash when your order is delivered. Our team will review and approve it shortly.`;
    }
  }
  host.querySelector("#orderApprovalNotice").hidden = !["pending_admin_approval", "pending_admin_confirmation"].includes(order.orderStatus) || order.payment.method !== "cod";
  host.querySelector("#orderIdText").textContent = order.orderId;
  host.querySelector("#orderDate").textContent = formatDate(order.placedAt || order.createdAt);
  const badge = host.querySelector("#orderStatusBadge"); badge.textContent = customerStatusLabel(order.orderStatus); badge.dataset.status = order.orderStatus;

  if (["cancelled", "rejected", "returned"].includes(order.orderStatus)) {
    host.querySelector("#orderExceptionNotice").hidden = false;
    host.querySelector("#orderExceptionTitle").textContent = "Order " + statusLabel(order.orderStatus).toLowerCase();
    const lastNote = order.statusHistory[order.statusHistory.length - 1]?.note;
    host.querySelector("#orderExceptionText").textContent = lastNote || "Contact support if you have questions about this order.";
  }

  // ---- 24-hour cancel: the card exists only while the window is open (the server checks it again) ----
  let teardown = null;
  const cancelCard = host.querySelector("#cancelCard");
  if (canCustomerCancel(order)) {
    const deadline = cancelDeadlineOf(order);
    cancelCard.hidden = false;
    host.querySelector("#cancelDeadline").textContent = formatDateTime(deadline);
    host.querySelector("#cancelDeadline").setAttribute("datetime", new Date(deadline).toISOString());
    const countdown = host.querySelector("#cancelCountdown");
    const tick = () => {
      const left = deadline - Date.now();
      if (left <= 0) { cancelCard.hidden = true; clearInterval(timer); return; }
      const h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000);
      countdown.textContent = `Time left to cancel: ${h}h ${String(m).padStart(2, "0")}m`;
    };
    const timer = setInterval(tick, 30000); tick();
    teardown = () => clearInterval(timer);

    const dlg = $("#cancelOrderDialog");
    host.querySelector("#cancelOrderBtn").addEventListener("click", () => { $("#cancelFormError", dlg).hidden = true; $("#cancelReason", dlg).value = ""; openDialog(dlg); });
    $("#cancelOrderForm", dlg).onsubmit = async (e) => {
      e.preventDefault();
      const btn = $("#cancelOrderConfirmBtn", dlg), errEl = $("#cancelFormError", dlg);
      btn.disabled = true; errEl.hidden = true;
      try {
        await Api.post("/api", { action: "cancel-order", orderId: order.orderId, reason: $("#cancelReason", dlg).value });
        closeDialog(dlg); toast("Your order has been cancelled", "success");
        // Wait for the cancelled status to reach this device, then redraw the page.
        const t0 = Date.now();
        while (DB.getOrderById(order.orderId)?.orderStatus !== "cancelled" && Date.now() - t0 < 5000) await new Promise((r) => setTimeout(r, 150));
        navigate();
      } catch (err) { errEl.textContent = err.message || "We couldn't cancel this order."; errEl.hidden = false; }
      btn.disabled = false;
    };
  }

  renderTimeline(host, order);
  host.querySelector("#fulfilmentStatus").textContent = customerStatusLabel(order.orderStatus);
  if (order.courier?.trackingNumber || order.courier?.name) {
    host.querySelector("#courierName").textContent = order.courier.name || "—";
    host.querySelector("#trackingNumber").textContent = order.courier.trackingNumber || "—";
    host.querySelector("#shipmentDate").textContent = formatDate(order.courier.shipmentDate);
    host.querySelector("#estimatedDelivery").textContent = formatDate(order.courier.estimatedDelivery);
    if (order.courier.trackingUrl) { const link = host.querySelector("#trackShipmentLink"); link.hidden = false; link.href = order.courier.trackingUrl; }
    if (order.courier.trackingNumber) { const copy = host.querySelector("#copyTrackingBtn"); copy.hidden = false; copy.addEventListener("click", () => { navigator.clipboard.writeText(order.courier.trackingNumber); toast("Tracking number copied"); }); }
  }

  const itemsList = host.querySelector("#orderItems"); itemsList.innerHTML = "";
  const tpl = document.getElementById("tpl-order-item");
  order.items.forEach((it) => {
    const node = tpl.content.cloneNode(true);
    if (it.image) node.querySelector('[data-field="image"]').src = it.image;
    const brandEl = node.querySelector('[data-field="brand"]'); brandEl.textContent = it.brand || ""; brandEl.hidden = !it.brand;
    const titleLink = node.querySelector('[data-field="titleLink"]'); titleLink.textContent = it.productName; titleLink.href = buildHash("/product", { id: it.productId });
    node.querySelector('[data-field="variant"]').textContent = it.variant;
    if (it.custom) node.querySelector('[data-field="variant"]').insertAdjacentHTML("afterend", customSummaryHtml(it.custom));
    node.querySelector('[data-field="qty"]').textContent = `Qty: ${it.quantity}`;
    node.querySelector('[data-field="price"]').textContent = formatMoney(it.unitPrice);
    fillPrice(node, it.unitPrice, Number(it.mrp) || 0);
    node.querySelector('[data-field="lineTotal"]').textContent = formatMoney(it.itemTotal);
    if (order.orderStatus === "delivered") {
      const user = Auth.currentUser();
      if (user && !DB.hasReviewed(user.uid, it.productId, order.orderId)) {
        const link = node.querySelector('[data-field="reviewLink"]'); link.hidden = false;
        link.addEventListener("click", (e) => { e.preventDefault(); openReviewDialog(host, reviewProductFor(it), order, () => { link.hidden = true; }); });
      }
    }
    itemsList.appendChild(node);
  });

  host.querySelector("#shippingAddress").innerHTML = addressHtml(order.shippingAddressSnapshot);
  host.querySelector("#paymentMethodText").textContent = order.payment.method === "cod" ? "Cash on Delivery" : "Pay online (PayU)";
  host.querySelector("#paymentStatusText").textContent = statusLabel(order.payment.status);
  host.querySelector("#paidAmount").textContent = formatMoney(order.payment.paidAmount);
  if (order.payment.method === "cod" && !["cancelled", "rejected"].includes(order.orderStatus)) {
    host.querySelector("#codRemainingRow").hidden = false; host.querySelector("#orderCodRemaining").textContent = formatMoney(due);
  }
  if (order.payment.transactionId) { host.querySelector("#transactionRow").hidden = false; host.querySelector("#transactionId").textContent = order.payment.transactionId; }
  host.querySelector("#orderSubtotal").textContent = formatMoney(order.pricing.subtotal);
  const discountRow = host.querySelector("#orderDiscountRow");
  discountRow.hidden = !(order.pricing.discount > 0);
  host.querySelector("#orderDiscountLabel").textContent = order.pricing.couponCode ? `Coupon discount (${order.pricing.couponCode})` : "Discount";
  host.querySelector("#orderDiscount").textContent = "−" + formatMoney(order.pricing.discount);
  host.querySelector("#orderPrepaidRow").hidden = !(order.pricing.prepaidDiscount > 0);
  host.querySelector("#orderPrepaid").textContent = "−" + formatMoney(order.pricing.prepaidDiscount || 0);
  host.querySelector("#orderShipping").textContent = order.pricing.shipping === 0 ? "Free" : formatMoney(order.pricing.shipping);
  host.querySelector("#orderCodFeeRow").hidden = !(order.pricing.codFee > 0);
  host.querySelector("#orderCodFee").textContent = formatMoney(order.pricing.codFee || 0);
  host.querySelector("#orderTotal").textContent = formatMoney(orderTotalOf(order));

  host.querySelector("#viewInvoiceBtn").addEventListener("click", () => openInvoice(order));

  return () => { if (teardown) teardown(); };
};

function renderTimeline(host, order) {
  const currentStep = STATUS_TO_STEP[order.orderStatus] || "payment";
  const currentIdx = ORDER_STEPS.indexOf(currentStep);
  const isException = ["cancelled", "rejected", "returned"].includes(order.orderStatus);
  ORDER_STEPS.forEach((step, i) => {
    const el = host.querySelector(`.timeline__step[data-step="${step}"]`);
    if (!el) return;
    el.dataset.state = isException ? (i <= 1 ? "done" : "pending") : i < currentIdx ? "done" : i === currentIdx ? "current" : "pending";
    const entry = order.statusHistory.find((h) => STATUS_TO_STEP[h.status] === step || (step === "placed" && true));
    const timeEl = el.querySelector('[data-field="time"]');
    if (entry && (i <= currentIdx || step === "placed")) { timeEl.hidden = false; timeEl.textContent = formatDateTime(step === "placed" ? order.createdAt : entry.at); }
  });
}

function addressHtml(a) {
  return `${escapeHtml(a.fullName)}<br>${escapeHtml([a.houseFlat, a.road, a.villageTown, a.area].filter(Boolean).join(", "))}<br>`
    + `${escapeHtml([a.city, a.district, a.state].filter(Boolean).join(", "))} – ${escapeHtml(a.pin)}<br>Phone: +91 ${escapeHtml(a.phone)}`;
}

function openInvoice(order) {
  const dlg = $("#invoiceDialog");
  const settings = DB.getSettings();
  $("#invStoreAddress", dlg).textContent = settings.storeAddress || "";
  if (settings.taxEnabled && settings.gstin) { $("#invGstin", dlg).hidden = false; $("#invGstinValue", dlg).textContent = settings.gstin; }
  $("#invOrderId", dlg).textContent = order.orderId;
  $("#invOrderDate", dlg).textContent = formatDate(order.createdAt);
  $("#invCustomerName", dlg).textContent = order.shippingAddressSnapshot.fullName;
  $("#invCustomerPhone", dlg).textContent = "+91 " + order.shippingAddressSnapshot.phone;
  $("#invCustomerEmail", dlg).textContent = order.customerEmail || "";
  $("#invShippingAddress", dlg).innerHTML = addressHtml(order.shippingAddressSnapshot);
  const body = $("#invItems", dlg); body.innerHTML = "";
  const rowTpl = document.getElementById("tpl-invoice-row");
  order.items.forEach((it) => {
    const node = rowTpl.content.cloneNode(true);
    node.querySelector('[data-field="name"]').textContent = it.productName;
    node.querySelector('[data-field="variant"]').textContent = it.variant || "—";
    node.querySelector('[data-field="qty"]').textContent = it.quantity;
    node.querySelector('[data-field="price"]').textContent = formatMoney(it.unitPrice);
    node.querySelector('[data-field="discount"]').textContent = formatMoney(it.discount);
    node.querySelector('[data-field="total"]').textContent = formatMoney(it.itemTotal);
    body.appendChild(node);
  });
  $("#invSubtotal", dlg).textContent = formatMoney(order.pricing.subtotal);
  $("#invDiscountRow", dlg).hidden = !(order.pricing.discount > 0);
  $("#invDiscount", dlg).textContent = "−" + formatMoney(order.pricing.discount);
  $("#invPrepaidRow", dlg).hidden = !(order.pricing.prepaidDiscount > 0);
  $("#invPrepaid", dlg).textContent = "−" + formatMoney(order.pricing.prepaidDiscount || 0);
  $("#invShipping", dlg).textContent = order.pricing.shipping === 0 ? "Free" : formatMoney(order.pricing.shipping);
  $("#invCodFeeRow", dlg).hidden = !(order.pricing.codFee > 0);
  $("#invCodFee", dlg).textContent = formatMoney(order.pricing.codFee || 0);
  $("#invTotal", dlg).textContent = formatMoney(orderTotalOf(order));
  $("#invPaymentMethod", dlg).textContent = order.payment.method === "cod" ? "Cash on Delivery" : "Online";
  $("#invPaid", dlg).textContent = formatMoney(order.payment.paidAmount);
  $("#invCodRow", dlg).hidden = order.payment.method !== "cod";
  if (order.payment.method === "cod") $("#invCodRemaining", dlg).textContent = formatMoney(orderDueAtDelivery(order));
  $("#printInvoiceBtn", dlg).onclick = () => window.print();
  openDialog(dlg);
}

/* ---- My reviews ---- */
PageControllers.reviews = function (host) {
  const user = Auth.currentUser();
  const tabToReview = host.querySelector("#tabToReview"), tabMine = host.querySelector("#tabMyReviews");
  const panelToReview = host.querySelector("#panelToReview"), panelMine = host.querySelector("#panelMyReviews");
  function switchTab(which) {
    const toReview = which === "toReview";
    tabToReview.setAttribute("aria-selected", String(toReview)); tabToReview.tabIndex = toReview ? 0 : -1;
    tabMine.setAttribute("aria-selected", String(!toReview)); tabMine.tabIndex = toReview ? -1 : 0;
    panelToReview.hidden = !toReview; panelMine.hidden = toReview;
  }
  tabToReview.addEventListener("click", () => switchTab("toReview"));
  tabMine.addEventListener("click", () => switchTab("mine"));

  function renderPending() {
    const orders = DB.getOrders({ userId: user.uid }).filter((o) => o.orderStatus === "delivered");
    const pending = [];
    orders.forEach((o) => o.items.forEach((it) => { if (!DB.hasReviewed(user.uid, it.productId, o.orderId)) pending.push({ order: o, item: it }); }));
    host.querySelector("#toReviewCount").hidden = pending.length === 0; host.querySelector("#toReviewCount").textContent = pending.length;
    const list = host.querySelector("#pendingReviewList"); list.innerHTML = ""; list.removeAttribute("aria-busy");
    const tpl = document.getElementById("tpl-review-todo");
    pending.forEach(({ order, item }) => {
      const node = tpl.content.cloneNode(true);
      if (item.image) node.querySelector('[data-field="image"]').src = item.image;
      node.querySelector('[data-field="title"]').textContent = item.productName;
      node.querySelector('[data-field="variant"]').textContent = item.variant || "";
      node.querySelector('[data-field="meta"]').textContent = `Delivered · Order ${order.orderId}`;
      node.querySelector('[data-action="write-review"]').addEventListener("click", () => { openReviewDialog(host, reviewProductFor(item), order, () => { renderPending(); renderMine(); }); });
      list.appendChild(node);
    });
    host.querySelector("#pendingEmpty").hidden = pending.length !== 0;
  }
  function renderMine() {
    const mine = DB.getReviewsByUser(user.uid).sort((a, b) => b.createdAt - a.createdAt);
    const list = host.querySelector("#myReviewList"); list.innerHTML = "";
    const tpl = document.getElementById("tpl-my-review");
    mine.forEach((r) => {
      const node = tpl.content.cloneNode(true);
      node.querySelector('[data-field="rating"]').textContent = r.rating.toFixed(1);
      node.querySelector('[data-field="title"]').textContent = r.title || "";
      const p = DB.getProductById(r.productId);
      const link = node.querySelector('[data-field="productLink"]'); link.textContent = p?.name || "Product"; link.href = buildHash("/product", { id: r.productId });
      node.querySelector('[data-field="text"]').textContent = r.text;
      node.querySelector('[data-field="status"]').hidden = r.visible;
      node.querySelector('[data-field="date"]').textContent = formatDate(r.createdAt);
      list.appendChild(node);
    });
    host.querySelector("#myReviewsEmpty").hidden = mine.length !== 0;
  }
  renderPending(); renderMine();
};

/* ==========================================================================
   11. ADMIN CONTROLLERS
   ========================================================================== */
PageControllers.adminDashboard = function (host) {
  const orders = DB.getOrders({});
  const allProducts = DB.getAllProducts();
  const counts = { pending_admin_approval: 0, pending_admin_confirmation: 0, submit_failed: 0, confirmed: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
  orders.forEach((o) => { if (counts[o.orderStatus] != null) counts[o.orderStatus] += 1; });
  const setStat = (key, val) => { const el = host.querySelector(`[data-stat="${key}"]`); if (el) el.textContent = val; };
  setStat("totalProducts", allProducts.length);
  setStat("totalOrders", orders.length);
  setStat("pendingConfirmation", counts.pending_admin_approval + counts.pending_admin_confirmation);
  setStat("confirmed", counts.confirmed);
  setStat("processing", counts.processing);
  setStat("shipped", counts.shipped);
  setStat("delivered", counts.delivered);
  setStat("cancelled", counts.cancelled);
  setStat("totalCustomers", DB.getAllCustomers().length);
  const lowStock = lowStockList();
  setStat("lowStock", lowStock.length);


  function renderSales(days) {
    const cutoff = Date.now() - days * 86400000;
    const inRange = orders.filter((o) => o.createdAt >= cutoff && o.payment.status !== "failed");
    const collected = inRange.reduce((s, o) => s + (o.payment.paidAmount || 0), 0);
    const codRemaining = inRange.filter((o) => o.payment.method === "cod").reduce((s, o) => s + orderDueAtDelivery(o), 0);
    host.querySelector('[data-sales="collected"]').textContent = formatMoney(collected);
    host.querySelector('[data-sales="orders"]').textContent = inRange.length;
    host.querySelector('[data-sales="codRemaining"]').textContent = formatMoney(codRemaining);
    host.querySelector('[data-sales="averageOrder"]').textContent = formatMoney(inRange.length ? collected / inRange.length : 0);
  }
  renderSales(7);
  host.querySelector("#salesRange").addEventListener("change", (e) => renderSales(Number(e.target.value)));

  const pendingList = host.querySelector("#pendingOrdersList"); pendingList.innerHTML = ""; pendingList.removeAttribute("aria-busy");
  const miniOrderTpl = document.getElementById("tpl-mini-order");
  const pendingOrders = orders.filter((o) => ["pending_admin_approval", "pending_admin_confirmation"].includes(o.orderStatus)).slice(0, 5);
  pendingOrders.forEach((o) => {
    const node = miniOrderTpl.content.cloneNode(true);
    node.querySelector('[data-field="link"]').href = buildHash("/admin/order-details", { id: o.orderId });
    node.querySelector('[data-field="orderId"]').textContent = o.orderId;
    node.querySelector('[data-field="customer"]').textContent = o.shippingAddressSnapshot?.fullName || "";
    node.querySelector('[data-field="total"]').textContent = formatMoney(o.pricing.total);
    node.querySelector('[data-field="date"]').textContent = formatDate(o.createdAt);
    pendingList.appendChild(node);
  });
  host.querySelector("#pendingOrdersEmpty").hidden = pendingOrders.length !== 0;
  document.querySelector(`[data-admin-badge="pendingOrders"]`) && (document.querySelector(`[data-admin-badge="pendingOrders"]`).hidden = (counts.pending_admin_approval + counts.pending_admin_confirmation) === 0, document.querySelector(`[data-admin-badge="pendingOrders"]`).textContent = counts.pending_admin_approval + counts.pending_admin_confirmation);

  const lowStockListEl = host.querySelector("#lowStockList"); lowStockListEl.innerHTML = ""; lowStockListEl.removeAttribute("aria-busy");
  const miniStockTpl = document.getElementById("tpl-mini-stock");
  lowStock.slice(0, 5).forEach(({ product, variant, stock }) => {
    const node = miniStockTpl.content.cloneNode(true);
    node.querySelector('[data-field="link"]').href = buildHash("/admin/edit-product", { id: product.id });
    node.querySelector('[data-field="name"]').textContent = product.name + (variant ? ` — ${variant.color || ""} ${variant.size || ""}`.trim() : "");
    node.querySelector('[data-field="sku"]').textContent = variant?.sku || product.sku;
    node.querySelector('[data-field="stock"]').textContent = stock === 0 ? "Out of stock" : `${stock} left`;
    lowStockListEl.appendChild(node);
  });
  host.querySelector("#lowStockEmpty").hidden = lowStock.length !== 0;
  const lowBadge = document.querySelector(`[data-admin-badge="lowStock"]`);
  if (lowBadge) { lowBadge.hidden = lowStock.length === 0; lowBadge.textContent = lowStock.length; }
};

function lowStockList() {
  const out = [];
  DB.getProducts({}).forEach((p) => {
    if (p.hasVariants) p.variants.forEach((v) => { if (v.stock <= (p.lowStockThreshold || 5)) out.push({ product: p, variant: v, stock: v.stock }); });
    else if (p.stock <= (p.lowStockThreshold || 5)) out.push({ product: p, variant: null, stock: p.stock });
  });
  return out.sort((a, b) => a.stock - b.stock);
}

/* ---- Admin: Products list ---- */
PageControllers.adminProducts = function (host) {
  const catSelect = host.querySelector("#filterCategory");
  catSelect.innerHTML = '<option value="">All categories</option>' + DB.getCategoryTree().flatMap((c) => [c, ...c.subcategories]).map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  let page = 1; const PAGE_SIZE = 10;

  function allProductsRaw() { return DB.getAllProducts(); } // admin sees drafts/archived too

  function render() {
    let list = allProductsRaw();
    const q = host.querySelector("#productSearch").value.trim().toLowerCase();
    const status = host.querySelector("#filterStatus").value;
    const cat = host.querySelector("#filterCategory").value;
    if (q) list = list.filter((p) => [p.name, p.brand, p.sku, p.productCode].filter(Boolean).some((f) => f.toLowerCase().includes(q)));
    if (status) list = list.filter((p) => p.status === status);
    if (cat) list = list.filter((p) => p.categoryId === cat);
    list = list.sort((a, b) => b.updatedAt - a.updatedAt);

    const tbody = host.querySelector("#productRows"); tbody.innerHTML = ""; tbody.removeAttribute("aria-busy");
    const visible = list.slice(0, page * PAGE_SIZE);
    const tpl = document.getElementById("tpl-product-row");
    visible.forEach((p) => {
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-product-row]"); root.dataset.id = p.id;
      if (firstImage(p)) node.querySelector('[data-field="image"]').src = firstImage(p);
      const editLink = buildHash("/admin/edit-product", { id: p.id });
      node.querySelector('[data-field="editLink"]').textContent = p.name; node.querySelector('[data-field="editLink"]').href = editLink;
      node.querySelector('[data-field="editIcon"]').href = editLink;
      node.querySelector('[data-field="brand"]').textContent = p.brand;
      node.querySelector('[data-field="sku"]').setAttribute("data-label", "SKU"); node.querySelector('[data-field="sku"]').textContent = p.sku || "—";
      node.querySelector('[data-field="category"]').textContent = (p.subcategoryId && DB.getCategoryById(p.subcategoryId)?.name) || DB.getCategoryById(p.categoryId)?.name || "—";
      node.querySelector('[data-field="price"]').textContent = formatMoney(p.price);
      if (p.mrp > p.price) { node.querySelector('[data-field="mrp"]').hidden = false; node.querySelector('[data-field="mrp"]').textContent = formatMoney(p.mrp); }
      node.querySelector('[data-field="stock"]').textContent = DB.totalStock(p);
      node.querySelector('[data-field="cod"]').textContent = p.codAvailable ? `Yes (COD fee ₹${p.codHandlingFee || 0} per unit)` : "No";
      const statusEl = node.querySelector('[data-field="status"]'); statusEl.textContent = statusLabel(p.status); statusEl.dataset.status = p.status;
      tbody.appendChild(node);
    });
    host.querySelector("#productsEmpty").hidden = list.length !== 0;
    host.querySelector("#loadMoreProducts").hidden = visible.length >= list.length;
  }
  host.querySelector("#productSearch").addEventListener("input", debounce(() => { page = 1; render(); }, 200));
  host.querySelector("#filterStatus").addEventListener("change", () => { page = 1; render(); });
  host.querySelector("#filterCategory").addEventListener("change", () => { page = 1; render(); });
  host.querySelector("#loadMoreProducts").addEventListener("click", () => { page += 1; render(); });

  host.querySelector("#productRows").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]"); if (!btn) return;
    const row = btn.closest("[data-product-row]"); const id = row.dataset.id;
    const product = DB.getProductById(id);
    if (btn.dataset.action === "duplicate") { const copy = { ...product, id: undefined, name: product.name + " (copy)", status: "draft" }; DB.saveProduct(copy); toast("Product duplicated", "success"); render(); }
    if (btn.dataset.action === "toggle-publish") { DB.saveProduct({ ...product, status: product.status === "published" ? "draft" : "published" }); render(); }
    if (btn.dataset.action === "archive") { DB.saveProduct({ ...product, status: "archived" }); toast("Product archived"); render(); }
    if (btn.dataset.action === "delete") { if (confirm(`Delete "${product.name}"? This can't be undone.`)) { DB.deleteProduct(id); toast("Product deleted"); render(); } }
  });
  render();
};

/* ---- Admin: Add / Edit product (shared) ---- */
// Compresses in the browser, uploads to Firebase Storage and returns the public URL.
async function resizeImage(file, maxW = 900, folder = "products") {
  try { return await uploadImage(file, folder, maxW, 0.82); }
  catch (err) { toast(err.message || "Couldn't upload the image. Try again.", "error", 5000); throw err; }
}

PageControllers.adminProductForm = function (host, params) {
  const mode = host.querySelector("#productForm").dataset.mode;
  const editId = mode === "edit" ? params.get("id") : null;
  const existing = editId ? DB.getProductById(editId) : null;
  if (mode === "edit" && !existing) { toast("Product not found", "error"); location.hash = buildHash("/admin/products"); return; }

  let images = existing ? existing.images.map((i) => ({ ...i })) : [];
  let variants = existing ? existing.variants.map((v) => ({ ...v })) : [];
  const form = host.querySelector("#productForm");

  // Category / subcategory cascade
  const catSelect = host.querySelector("#pCategory"), subSelect = host.querySelector("#pSubcategory");
  const topCats = DB.getCategoryTree();
  catSelect.innerHTML += topCats.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  function refreshSubcats(selectedSub) {
    const parent = topCats.find((c) => c.id === catSelect.value);
    subSelect.disabled = !parent || !parent.subcategories.length;
    subSelect.innerHTML = '<option value="">Select subcategory</option>' + (parent ? parent.subcategories.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join("") : "");
    if (selectedSub) subSelect.value = selectedSub;
  }
  catSelect.addEventListener("change", () => refreshSubcats());
  host.querySelector("#brandSuggestions").innerHTML = DB.getAllBrands().map((b) => `<option value="${escapeHtml(b)}">`).join("");

  // ---- Pricing / discount ----
  function recalcDiscount(mrpEl, priceEl, outEl) {
    const mrp = Number(mrpEl.value) || 0, price = Number(priceEl.value) || 0;
    outEl.value = mrp > 0 && price <= mrp ? Math.round(((mrp - price) / mrp) * 100) : 0;
  }
  const pMrp = host.querySelector("#pMrp"), pPrice = host.querySelector("#pPrice"), pDiscount = host.querySelector("#pDiscount");
  [pMrp, pPrice].forEach((el) => el.addEventListener("input", () => recalcDiscount(pMrp, pPrice, pDiscount)));

  // ---- COD ----
  const codRadios = host.querySelectorAll('input[name="codAvailable"]');
  const codFeeInput = host.querySelector("#pCodFee");
  function updateCodState() {
    const on = host.querySelector('input[name="codAvailable"]:checked')?.value === "yes";
    codFeeInput.disabled = !on;
    const preview = host.querySelector("#codPreview");
    const fee = Number(codFeeInput.value) || 0;
    if (on && fee > 0) {
      preview.hidden = false;
      preview.textContent = `Example: 2 units → ${formatMoney(fee * 2)} COD fee is added to the amount the customer pays at delivery.`;
    } else preview.hidden = true;
  }
  codRadios.forEach((r) => r.addEventListener("change", updateCodState));

  // ---- Product coupon (stored in its own admin-only collection) ----
  const couponRadios = host.querySelectorAll('input[name="couponEnabled"]');
  const couponCodeInput = host.querySelector("#pCouponCode"), couponPercentInput = host.querySelector("#pCouponPercent");
  function updateCouponState() {
    const on = host.querySelector('input[name="couponEnabled"]:checked')?.value === "yes";
    couponCodeInput.disabled = !on; couponPercentInput.disabled = !on;
  }
  couponRadios.forEach((r) => r.addEventListener("change", updateCouponState));
  couponCodeInput.addEventListener("input", () => { couponCodeInput.value = couponCodeInput.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""); });
  updateCouponState();
  codFeeInput.addEventListener("input", updateCodState);

  // ---- What is being added: one product, or sizes & colours ----
  const typeRadios = host.querySelectorAll('input[name="productType"]');
  const secVariants = host.querySelector("#secVariants"), pStockEl = host.querySelector("#pStock");
  const variantsOn = () => host.querySelector('input[name="productType"]:checked')?.value === "variants";
  function applyType() {
    const on = variantsOn();
    secVariants.hidden = !on;
    host.querySelectorAll("[data-single-only]").forEach((el) => { el.hidden = on; });   // with variants, price, stock and code belong to each variant
    pPrice.required = !on; pStockEl.required = !on;
  }
  { const r = host.querySelector(`input[name="productType"][value="${existing?.hasVariants ? "variants" : "single"}"]`); if (r) r.checked = true; }
  typeRadios.forEach((r) => r.addEventListener("change", applyType));

  // ---- Sizes & colours: tap the sizes and colours, press "Add variants", every combination is made ----
  const VARIANT_CAP = 150;
  const SIZE_PRESETS = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "Free Size"];
  const COLOR_PRESETS = [
    ["Black", "#111111"], ["White", "#FFFFFF"], ["Off White", "#F3EFE6"], ["Grey", "#9CA3AF"], ["Charcoal", "#374151"], ["Navy", "#1E2A4A"],
    ["Blue", "#2F6FDE"], ["Sky Blue", "#8EC5F0"], ["Teal", "#1F8A8A"], ["Green", "#2E8B57"], ["Olive", "#6B7A3A"], ["Bottle Green", "#0F5132"],
    ["Yellow", "#F2C94C"], ["Mustard", "#D4A017"], ["Orange", "#F28C28"], ["Red", "#D23B3B"], ["Maroon", "#6E1F2B"], ["Pink", "#F08CB1"],
    ["Purple", "#6F42C1"], ["Beige", "#D8C3A5"], ["Brown", "#7B4B2A"], ["Cream", "#F5E9D3"],
  ];
  const safeHex = (h) => (/^#[0-9a-fA-F]{6}$/.test(String(h || "")) ? String(h) : "#cccccc");
  // A colour code typed by hand: "#ff5733", "FF5733" or the short "#f53" all become "#FF5733". Anything else gives "" (not a colour code).
  const normHex = (text) => {
    let t = String(text || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(t)) t = t.split("").map((c) => c + c).join("");
    return /^[0-9a-fA-F]{6}$/.test(t) ? "#" + t.toUpperCase() : "";
  };
  const lc = (x) => String(x || "").trim().toLowerCase();
  const ico = (id) => `<svg class="icon icon--sm" width="20" height="20" aria-hidden="true" focusable="false"><use href="#i-${id}"></use></svg>`;
  const sizeOptions = SIZE_PRESETS.slice();
  const colorOptions = COLOR_PRESETS.map(([name, hex]) => ({ name, hex }));
  // What the product already has is offered as a tap too, so a new size can be added to every colour in one go.
  variants.forEach((v) => {
    if (v.size && !sizeOptions.some((x) => lc(x) === lc(v.size))) sizeOptions.push(v.size);
    if (v.color && !colorOptions.some((c) => lc(c.name) === lc(v.color))) colorOptions.push({ name: v.color, hex: safeHex(v.colorHex) });
  });
  const pickedSizes = new Set(), pickedColors = new Set();
  const variantsBody = host.querySelector("#variantsBody"), variantList = host.querySelector("#variantList"), variantsOut = host.querySelector("#variantsOut");
  const sizeChips = host.querySelector("#genSizeChips"), colorChips = host.querySelector("#genColorChips");
  const genSizesInput = host.querySelector("#genSizes"), genPriceInput = host.querySelector("#genPrice"), genStockInput = host.querySelector("#genStock");
  const genCreateBtn = host.querySelector("#genCreateBtn"), genSummary = host.querySelector("#genSummary");

  const typedSizes = () => genSizesInput.value.split(",").map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean).slice(0, 30);
  function chosenSizes() {
    const out = sizeOptions.filter((s) => pickedSizes.has(s));
    typedSizes().forEach((s) => { if (!out.some((x) => lc(x) === lc(s))) out.push(s); });
    return out;
  }
  const chosenColors = () => colorOptions.filter((c) => pickedColors.has(c.name));
  const comboKey = (color, size) => lc(color) + "|" + lc(size);
  function plannedCombos() {
    const sizes = chosenSizes(), colors = chosenColors();
    if (!sizes.length && !colors.length) return { all: 0, fresh: [], nColors: 0, nSizes: 0 };
    const exist = new Set(variants.map((v) => comboKey(v.color, v.size)));
    const fresh = []; let all = 0;
    (colors.length ? colors : [{ name: "", hex: "" }]).forEach((c) => (sizes.length ? sizes : [""]).forEach((size) => {
      all += 1; if (!exist.has(comboKey(c.name, size))) fresh.push({ color: c, size });
    }));
    return { all, fresh, nColors: colors.length, nSizes: sizes.length };
  }
  function updateSummary() {
    const plan = plannedCombos();
    if (!plan.all) { genSummary.textContent = "Pick at least one size or one colour."; genCreateBtn.disabled = true; genCreateBtn.textContent = "Add variants"; return; }
    const parts = [];
    if (plan.nColors && plan.nSizes) parts.push(`${plan.nColors} colour${plan.nColors === 1 ? "" : "s"} × ${plan.nSizes} size${plan.nSizes === 1 ? "" : "s"} = ${plan.all} variant${plan.all === 1 ? "" : "s"}`);
    else parts.push(`${plan.all} variant${plan.all === 1 ? "" : "s"}`);
    if (plan.fresh.length < plan.all) parts.push(`${plan.all - plan.fresh.length} already added`);
    genSummary.textContent = parts.join(" · ");
    genCreateBtn.disabled = plan.fresh.length === 0;
    genCreateBtn.textContent = plan.fresh.length ? `Add ${plan.fresh.length} variant${plan.fresh.length === 1 ? "" : "s"}` : "Already added";
  }
  function renderChips() {
    sizeChips.innerHTML = sizeOptions.map((sz) => `<button type="button" class="pick-chip" data-size="${escapeHtml(sz)}" aria-pressed="${pickedSizes.has(sz)}">${escapeHtml(sz)}</button>`).join("");
    colorChips.innerHTML = colorOptions.map((c) => `<button type="button" class="pick-chip" data-color="${escapeHtml(c.name)}" aria-pressed="${pickedColors.has(c.name)}"><i class="pick-chip__dot" style="background:${safeHex(c.hex)}"></i>${escapeHtml(c.name)}</button>`).join("");
    updateSummary();
  }
  const toggleIn = (set, key) => { if (set.has(key)) set.delete(key); else set.add(key); };
  sizeChips.addEventListener("click", (e) => { const btn = e.target.closest("[data-size]"); if (!btn) return; toggleIn(pickedSizes, btn.dataset.size); btn.setAttribute("aria-pressed", String(pickedSizes.has(btn.dataset.size))); updateSummary(); });
  colorChips.addEventListener("click", (e) => { const btn = e.target.closest("[data-color]"); if (!btn) return; toggleIn(pickedColors, btn.dataset.color); btn.setAttribute("aria-pressed", String(pickedColors.has(btn.dataset.color))); updateSummary(); });
  genSizesInput.addEventListener("input", updateSummary);
  // Your own colour: the square and the code box always agree. Pick a colour and its code appears; type a code and the square follows.
  const ownHex = host.querySelector("#genOwnHex"), ownCode = host.querySelector("#genOwnCode");   // ownCode is missing only if an old index.html is still online
  let ownTouched = false;   // true once the colour was changed by hand, so a plain "Add" never changes a ready-made colour
  ownHex.addEventListener("input", () => { ownTouched = true; if (ownCode) { ownCode.value = ownHex.value.toUpperCase(); ownCode.removeAttribute("aria-invalid"); } });
  if (ownCode) {
    ownCode.addEventListener("input", () => {
      ownTouched = true;
      const h = normHex(ownCode.value);
      if (h) { ownHex.value = h.toLowerCase(); ownCode.removeAttribute("aria-invalid"); }
      else ownCode.setAttribute("aria-invalid", ownCode.value.trim() ? "true" : "false");
    });
    ownCode.addEventListener("change", () => { const h = normHex(ownCode.value); ownCode.value = h || ownHex.value.toUpperCase(); ownCode.removeAttribute("aria-invalid"); });
  }
  host.querySelector("#genOwnAdd").addEventListener("click", () => {
    const nameEl = host.querySelector("#genOwnName");
    const name = nameEl.value.trim().replace(/\s+/g, " ").slice(0, 40);
    const typed = ownCode ? normHex(ownCode.value) : safeHex(ownHex.value);
    if (!typed) { if (ownCode) { ownCode.setAttribute("aria-invalid", "true"); ownCode.focus(); } toast("That colour code isn’t right. Use six letters or numbers, like #FF5733.", "error", 5000); return; }
    if (!name) { nameEl.focus(); toast("Type the colour name first", "error"); return; }
    const found = colorOptions.find((c) => lc(c.name) === lc(name));
    if (found) { if (ownTouched) found.hex = typed; pickedColors.add(found.name); } else { colorOptions.push({ name, hex: typed }); pickedColors.add(name); }
    nameEl.value = ""; ownTouched = false; renderChips();
  });
  // Enter inside the builder never saves the whole product by accident.
  variantsBody.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
    e.preventDefault();
    if (e.target.id === "genOwnName" || e.target.id === "genOwnCode") host.querySelector("#genOwnAdd").click();
    else if (e.target.closest("#variantGenerator")) genCreateBtn.click();
    else if (e.target.closest("#variantBulk")) host.querySelector("#bulkApply").click();
  });

  const colorPhotos = (name) => { const same = variants.find((v) => lc(v.color) === lc(name) && v.images && v.images.length); return same ? same.images.slice() : []; };
  genCreateBtn.addEventListener("click", () => {
    const plan = plannedCombos();
    if (!plan.fresh.length) { toast("Pick at least one new size or colour first", "error"); return; }
    const price = Number(genPriceInput.value) || 0;
    if (!(price > 0)) { genPriceInput.focus(); toast("Enter the selling price first. It is the same for all variants, and you can change any one afterwards.", "error", 5000); return; }
    if (variants.length + plan.fresh.length > VARIANT_CAP) { toast(`A product can have up to ${VARIANT_CAP} variants.`, "error", 5000); return; }
    const stock = Math.max(0, Math.floor(Number(genStockInput.value) || 0));
    plan.fresh.forEach(({ color, size }) => variants.push({
      variantId: genId("v"), color: color.name, colorHex: color.name ? safeHex(color.hex) : "", size, optionName: "", optionValue: "", sku: "",
      mrp: price, price, stock, discountPercent: 0, images: color.name ? colorPhotos(color.name) : [],
    }));
    pickedSizes.clear(); pickedColors.clear(); genSizesInput.value = "";
    renderChips(); renderVariants();
    toast(`${plan.fresh.length} variant${plan.fresh.length === 1 ? "" : "s"} added. Check the list below, then save the product.`, "success", 4500);
  });

  // ---- The list of variants: one block per colour, one line per size (price + stock) ----
  const rowLabel = (v) => [v.size, v.optionName && v.optionValue ? `${v.optionName}: ${v.optionValue}` : v.optionValue].filter(Boolean).join(" · ") || "Variant";
  const labelFor = (v) => [v.color, rowLabel(v)].filter(Boolean).join(" ");
  const linkedMrp = (v) => !(Number(v.mrp) > 0) || Number(v.mrp) === Number(v.price);   // the original price follows the selling price unless it was set on its own
  const setDiscount = (v) => { v.discountPercent = v.mrp > 0 ? Math.max(0, Math.round(((v.mrp - v.price) / v.mrp) * 100)) : 0; };
  const rowHtml = (v) => `<li class="vrow" data-vid="${escapeHtml(v.variantId)}">
      <span class="vrow__size" data-vf="label">${escapeHtml(rowLabel(v))}</span>
      <input class="input" type="number" form="builderOnly" inputmode="decimal" min="0" step="0.01" data-vf="price" value="${Number(v.price) > 0 ? Number(v.price) : ""}" placeholder="Price" aria-label="Selling price for ${escapeHtml(labelFor(v))}">
      <input class="input" type="number" form="builderOnly" inputmode="numeric" min="0" step="1" data-vf="stock" value="${Math.max(0, Number(v.stock) || 0)}" aria-label="Stock for ${escapeHtml(labelFor(v))}">
      <span class="vrow__btns">
        <button class="icon-btn" type="button" data-vf="more" aria-expanded="false" aria-label="More details for ${escapeHtml(labelFor(v))}">${ico("sliders")}</button>
        <button class="icon-btn icon-btn--danger" type="button" data-vf="remove" aria-label="Remove ${escapeHtml(labelFor(v))}">${ico("x")}</button>
      </span>
      <div class="vrow__more" hidden>
        <label class="form-field"><span class="form-field__label">Size</span><input class="input" type="text" form="builderOnly" data-vf="size" maxlength="40" value="${escapeHtml(v.size || "")}"></label>
        <label class="form-field"><span class="form-field__label">Your own code (optional)</span><input class="input" type="text" form="builderOnly" data-vf="sku" maxlength="80" autocomplete="off" spellcheck="false" value="${escapeHtml(v.sku || "")}"></label>
        <label class="form-field"><span class="form-field__label">Original price (₹, optional)</span><input class="input" type="number" form="builderOnly" inputmode="decimal" min="0" step="0.01" data-vf="mrp" value="${Number(v.mrp) > 0 && Number(v.mrp) !== Number(v.price) ? Number(v.mrp) : ""}"></label>
        <label class="form-field"><span class="form-field__label">Other option name</span><input class="input" type="text" form="builderOnly" data-vf="optionName" maxlength="40" placeholder="e.g. Finish" value="${escapeHtml(v.optionName || "")}"></label>
        <label class="form-field"><span class="form-field__label">Other option value</span><input class="input" type="text" form="builderOnly" data-vf="optionValue" maxlength="40" placeholder="e.g. Matte" value="${escapeHtml(v.optionValue || "")}"></label>
      </div>
    </li>`;
  const photoStrip = (g) => {
    if (!images.length) return `<p class="form-field__hint">Add product photos above, then tap the ones that show ${escapeHtml(g.items[0].color)}.</p>`;
    return `<div class="vphotos" role="group" aria-label="Photos that show ${escapeHtml(g.items[0].color)}">${images.map((im, i) =>
      `<button type="button" class="vphoto" data-photo="${i}" aria-pressed="${g.items.every((v) => (v.images || []).includes(im.url))}" aria-label="Photo ${i + 1}"><img src="${escapeHtml(im.url)}" alt="" loading="lazy"></button>`).join("")}</div>`;
  };
  function updateTotals() {
    const total = variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
    host.querySelector("#variantTotal").textContent = variants.length ? `(${variants.length} variant${variants.length === 1 ? "" : "s"} · ${total} in stock)` : "";
  }
  function renderVariants() {
    variantsOut.hidden = variants.length === 0;
    variantList.innerHTML = "";
    const groups = [], byKey = new Map();
    variants.forEach((v) => { const k = lc(v.color); let g = byKey.get(k); if (!g) { g = { key: k, items: [] }; byKey.set(k, g); groups.push(g); } g.items.push(v); });
    groups.forEach((g) => {
      const first = g.items[0], named = !!g.key;
      const li = document.createElement("li"); li.className = "vgroup"; li.dataset.key = g.key;
      const head = named
        ? `<div class="vgroup__head">
            <input class="input input--color vgroup__swatch" type="color" form="builderOnly" data-gf="hex" value="${safeHex(first.colorHex).toLowerCase()}" aria-label="Swatch for ${escapeHtml(first.color)}">
            <input class="input vgroup__name" type="text" form="builderOnly" data-gf="name" maxlength="40" value="${escapeHtml(first.color)}" aria-label="Colour name">
            <button class="icon-btn icon-btn--danger vgroup__del" type="button" data-gf="remove" aria-label="Remove ${escapeHtml(first.color)} and all its sizes">${ico("trash")}</button>
            <input class="input input--code vgroup__code" type="text" form="builderOnly" data-gf="code" maxlength="7" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="#RRGGBB" value="${safeHex(first.colorHex).toUpperCase()}" aria-label="Colour code for ${escapeHtml(first.color)}">
          </div>${photoStrip(g)}`
        : `<div class="vgroup__head vgroup__head--plain"><strong>No colour</strong></div>`;
      li.innerHTML = `${head}<ul class="vrows"><li class="vrow vrow--head" aria-hidden="true"><span>Size</span><span>Price ₹</span><span>Stock</span><span></span></li>${g.items.map(rowHtml).join("")}</ul>`;
      variantList.appendChild(li);
    });
    updateTotals(); updateSummary();
  }
  const groupItems = (el) => variants.filter((v) => lc(v.color) === el.dataset.key);
  variantList.addEventListener("input", (e) => {
    const t = e.target, row = t.closest("[data-vid]"), gEl = t.closest("[data-key]");
    if (row && t.dataset.vf) {
      const v = variants.find((x) => x.variantId === row.dataset.vid); if (!v) return;
      const f = t.dataset.vf;
      if (f === "price") { const linked = linkedMrp(v); v.price = Number(t.value) || 0; if (linked) v.mrp = v.price; }
      else if (f === "stock") { v.stock = Math.max(0, Math.floor(Number(t.value) || 0)); updateTotals(); }
      else if (f === "mrp") v.mrp = Number(t.value) || v.price;
      else if (f === "size" || f === "sku" || f === "optionName" || f === "optionValue") v[f] = t.value;
      setDiscount(v);
      if (f === "size" || f === "optionName" || f === "optionValue") row.querySelector('[data-vf="label"]').textContent = rowLabel(v);
    } else if (gEl && t.dataset.gf === "hex") {
      // the colour square was used: its code follows
      groupItems(gEl).forEach((v) => { v.colorHex = t.value; });
      const codeBox = gEl.querySelector('[data-gf="code"]'); if (codeBox) { codeBox.value = t.value.toUpperCase(); codeBox.removeAttribute("aria-invalid"); }
    } else if (gEl && t.dataset.gf === "code") {
      // a colour code was typed ("#FF5733", "ff5733" or "#f53"): the square follows as soon as the code is complete
      const h = normHex(t.value);
      if (h) { groupItems(gEl).forEach((v) => { v.colorHex = h; }); const sq = gEl.querySelector('[data-gf="hex"]'); if (sq) sq.value = h.toLowerCase(); t.removeAttribute("aria-invalid"); }
      else t.setAttribute("aria-invalid", t.value.trim() ? "true" : "false");
    }
  });
  variantList.addEventListener("change", (e) => {   // renaming a colour renames it on all its sizes
    const t = e.target, gEl = t.closest("[data-key]");
    if (gEl && t.dataset.gf === "code") {   // leaving the code box: show the clean code, or go back to the colour that is really saved
      const h = normHex(t.value), keep = (groupItems(gEl)[0] || {}).colorHex;
      t.value = h || safeHex(keep).toUpperCase(); t.removeAttribute("aria-invalid"); return;
    }
    if (!gEl || t.dataset.gf !== "name") return;
    const items = groupItems(gEl), name = t.value.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!name) { t.value = items[0] ? items[0].color : ""; return; }
    items.forEach((v) => { v.color = name; });
    renderVariants();
  });
  variantList.addEventListener("click", (e) => {
    const t = e.target.closest("[data-vf],[data-gf],[data-photo]"); if (!t) return;
    const row = t.closest("[data-vid]"), gEl = t.closest("[data-key]");
    if (t.dataset.vf === "remove" && row) { variants = variants.filter((v) => v.variantId !== row.dataset.vid); renderVariants(); return; }
    if (t.dataset.vf === "more" && row) { const box = row.querySelector(".vrow__more"); box.hidden = !box.hidden; t.setAttribute("aria-expanded", String(!box.hidden)); return; }
    if (t.dataset.gf === "remove" && gEl) { const key = gEl.dataset.key; variants = variants.filter((v) => lc(v.color) !== key); renderVariants(); return; }
    if (t.dataset.photo !== undefined && gEl && images[Number(t.dataset.photo)]) {
      const url = images[Number(t.dataset.photo)].url, items = groupItems(gEl);
      const on = !items.every((v) => (v.images || []).includes(url));
      items.forEach((v) => { const set = new Set(v.images || []); if (on) set.add(url); else set.delete(url); v.images = images.map((im) => im.url).filter((u) => set.has(u)); });
      t.setAttribute("aria-pressed", String(on));
    }
  });
  host.querySelector("#variantsClear").addEventListener("click", () => {
    if (variants.length && confirm(`Remove all ${variants.length} variants?`)) { variants = []; renderVariants(); }
  });
  host.querySelector("#bulkApply").addEventListener("click", () => {
    const pEl = host.querySelector("#bulkPrice"), sEl = host.querySelector("#bulkStock");
    const hasP = pEl.value.trim() !== "", hasS = sEl.value.trim() !== "";
    if (!variants.length || (!hasP && !hasS)) { toast("Type a price or a stock number to set for all variants", "error"); return; }
    const price = Number(pEl.value) || 0, stock = Math.max(0, Math.floor(Number(sEl.value) || 0));
    if (hasP && !(price > 0)) { pEl.focus(); toast("Enter a price above 0", "error"); return; }
    variants.forEach((v) => {
      if (hasP) { const linked = linkedMrp(v); v.price = price; if (linked) v.mrp = price; setDiscount(v); }
      if (hasS) v.stock = stock;
    });
    pEl.value = ""; sEl.value = "";
    renderVariants();
    toast("All variants updated", "success");
  });
  // Product photos change in another section: keep the colour photo pickers in step (a deleted photo is also dropped from the variants).
  let knownPhotoUrls = new Set(images.map((im) => im.url));
  function renderVariantImageChecks() {
    const live = new Set(images.map((im) => im.url));
    const gone = [...knownPhotoUrls].filter((u) => !live.has(u));
    if (gone.length) variants.forEach((v) => { if (Array.isArray(v.images)) v.images = v.images.filter((u) => !gone.includes(u)); });
    knownPhotoUrls = live;
    if (variants.length) renderVariants();
  }
  genPriceInput.value = (variants[0] && variants[0].price) || (existing && existing.price) || "";
  renderChips(); renderVariants(); applyType();

  // ---- Print on demand ----
  const POD_PRESETS = { chest: { x: 30, y: 22, w: 40, h: 40 }, large: { x: 20, y: 18, w: 60, h: 56 }, small: { x: 38, y: 24, w: 24, h: 22 }, mug: { x: 22, y: 25, w: 56, h: 45 } };
  const podEnabled = host.querySelector("#podEnabled"), podBody = host.querySelector("#podBody"), podPreset = host.querySelector("#podPreset");
  const podInputs = { x: host.querySelector("#podX"), y: host.querySelector("#podY"), w: host.querySelector("#podW"), h: host.querySelector("#podH") };
  const podAllowBack = host.querySelector("#podAllowBack"), podBackExtra = host.querySelector("#podBackExtra"), podBackImage = host.querySelector("#podBackImage");
  const podArea = () => ({ x: clamp(Number(podInputs.x.value) || 0, 0, 100), y: clamp(Number(podInputs.y.value) || 0, 0, 100), w: clamp(Number(podInputs.w.value) || 40, 5, 100), h: clamp(Number(podInputs.h.value) || 40, 5, 100) });
  const setPodArea = (a) => Object.entries(a).forEach(([k, v]) => { podInputs[k].value = v; });
  const presetFor = (a) => (Object.entries(POD_PRESETS).find(([, p]) => p.x === a.x && p.y === a.y && p.w === a.w && p.h === a.h) || ["custom"])[0];
  function updatePodPreview() {
    const main = images.find((im) => im.isMain) || images[0];
    host.querySelector("#podPreviewImg").src = main ? main.url : "";
    const a = podArea(), box = host.querySelector("#podPreviewArea");
    box.style.left = a.x + "%"; box.style.top = a.y + "%"; box.style.width = a.w + "%"; box.style.height = a.h + "%";
    const keep = podBackImage.value;
    podBackImage.innerHTML = '<option value="">Same photo as the front</option>' + images.map((im, i) => `<option value="${escapeHtml(im.url)}">Photo ${i + 1}</option>`).join("");
    podBackImage.value = images.some((im) => im.url === keep) ? keep : "";
  }
  {
    const pod0 = existing?.pod || { enabled: false, allowBack: true, backExtra: 100, area: POD_PRESETS.chest, backImage: "" };
    podEnabled.checked = !!pod0.enabled; podBody.hidden = !podEnabled.checked;
    podAllowBack.value = pod0.allowBack === false ? "no" : "yes";
    podBackExtra.value = pod0.backExtra ?? 100;
    setPodArea(pod0.area); podPreset.value = presetFor(podArea());
    podBackImage.innerHTML = '<option value="">Same photo as the front</option>' + images.map((im, i) => `<option value="${escapeHtml(im.url)}">Photo ${i + 1}</option>`).join("");
    podBackImage.value = images.some((im) => im.url === pod0.backImage) ? pod0.backImage : "";
    updatePodPreview();
  }
  podEnabled.addEventListener("change", () => { podBody.hidden = !podEnabled.checked; updatePodPreview(); });
  podPreset.addEventListener("change", () => { if (POD_PRESETS[podPreset.value]) setPodArea(POD_PRESETS[podPreset.value]); updatePodPreview(); });
  Object.values(podInputs).forEach((inp) => inp.addEventListener("input", () => { podPreset.value = presetFor(podArea()); updatePodPreview(); }));
  new MutationObserver(updatePodPreview).observe(host.querySelector("#imageList"), { childList: true, subtree: true });

  // ---- Images ----
  const imageList = host.querySelector("#imageList");
  function renderImages() {
    imageList.innerHTML = "";
    host.querySelector("#imageCount").textContent = `${images.length} of 10 images (minimum 5)`;
    const tpl = document.getElementById("tpl-image-item");
    images.forEach((img, i) => {
      const node = tpl.content.cloneNode(true);
      const li = node.querySelector("[data-image-item]");
      node.querySelector('[data-field="preview"]').src = img.url;
      const radio = node.querySelector('[data-field="main"]'); radio.checked = img.isMain; radio.name = "mainImage";
      radio.addEventListener("change", () => { images.forEach((im) => (im.isMain = false)); img.isMain = true; renderImages(); });
      const alt = node.querySelector('[data-field="alt"]'); alt.value = img.alt || ""; alt.addEventListener("input", () => (img.alt = alt.value));
      node.querySelector('[data-action="move-up"]').addEventListener("click", () => { if (i > 0) { [images[i - 1], images[i]] = [images[i], images[i - 1]]; renderImages(); } });
      node.querySelector('[data-action="move-down"]').addEventListener("click", () => { if (i < images.length - 1) { [images[i + 1], images[i]] = [images[i], images[i + 1]]; renderImages(); } });
      node.querySelector('[data-action="delete-image"]').addEventListener("click", () => { images.splice(i, 1); if (images.length && !images.some((im) => im.isMain)) images[0].isMain = true; renderImages(); renderVariantImageChecks(); });
      imageList.appendChild(li);
    });
    renderVariantImageChecks();
  }
  host.querySelector("#pImages").addEventListener("change", async (e) => {
    const files = Array.from(e.target.files).slice(0, 10 - images.length);
    for (const file of files) {
      const url = await resizeImage(file);
      images.push({ url, alt: "", isMain: images.length === 0 });
    }
    e.target.value = "";
    renderImages();
  });
  ["dragover", "dragleave", "drop"].forEach((evt) => host.querySelector("#imageDropzone").addEventListener(evt, (e) => e.preventDefault()));
  host.querySelector("#imageDropzone").addEventListener("drop", async (e) => {
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/")).slice(0, 10 - images.length);
    for (const file of files) { const url = await resizeImage(file); images.push({ url, alt: "", isMain: images.length === 0 }); }
    renderImages();
  });
  renderImages();

  // ---- Product video (optional): one short clip, shown after the photos on the product page ----
  let video = existing && existing.video ? String(existing.video) : "", videoPoster = existing && existing.videoPoster ? String(existing.videoPoster) : "";
  let videoUploading = false, videoToken = 0;   // videoToken: the result of an earlier choice that was replaced or removed is ignored
  const videoInput = host.querySelector("#pVideo");
  if (videoInput) {
    const vPreview = host.querySelector("#pVideoPreview"), vRemove = host.querySelector("#pVideoRemove"), vWrap = host.querySelector("#pVideoProgressWrap");
    const vBar = host.querySelector("#pVideoProgress"), vText = host.querySelector("#pVideoProgressText"), vError = host.querySelector("#pVideoError");
    const drawVideo = () => {
      if (video) { vPreview.src = video; if (videoPoster) vPreview.poster = videoPoster; else vPreview.removeAttribute("poster"); vPreview.hidden = false; }
      else { vPreview.removeAttribute("src"); vPreview.removeAttribute("poster"); vPreview.hidden = true; try { vPreview.load(); } catch { /* nothing to load */ } }
      vRemove.hidden = !video;
    };
    const vProgress = (pct, label) => { vWrap.hidden = pct === null; if (pct === null) return; vBar.style.width = pct + "%"; vBar.setAttribute("aria-valuenow", String(Math.round(pct))); vText.textContent = label || Math.round(pct) + "%"; };
    const vFail = (msg) => { vError.textContent = msg; vError.hidden = false; };
    vProgress(null); drawVideo();
    videoInput.addEventListener("change", async (e) => {
      const file = e.target.files[0]; if (!file) return;
      vError.hidden = true;
      const mine = ++videoToken; videoUploading = true; vProgress(0, "Starting…");
      try {
        const up = await uploadProductVideo(file, (pct) => { if (mine === videoToken) vProgress(Math.min(99, pct)); });
        if (mine !== videoToken) return;
        video = up.url; videoPoster = up.poster; drawVideo(); vProgress(100, "Uploaded");
      } catch (err) {
        if (mine === videoToken) { vProgress(null); vFail(friendlyStorageError(err) || (err && err.message) || "The video couldn’t be uploaded. Please try again."); }
      } finally { if (mine === videoToken) { videoUploading = false; videoInput.value = ""; } }
    });
    vRemove.addEventListener("click", () => { videoToken++; videoUploading = false; video = ""; videoPoster = ""; vProgress(null); vError.hidden = true; videoInput.value = ""; drawVideo(); });
  }

  // ---- Repeatable rows: highlights / specs / offers ----
  function wireRepeatable(listId, addBtnId, tplId, seedArr, fields) {
    const listEl = host.querySelector("#" + listId);
    function renderRow(item) {
      const tpl = document.getElementById(tplId);
      const node = tpl.content.cloneNode(true);
      const li = node.querySelector("li");
      fields.forEach((f) => { const input = node.querySelector(`[data-field="${f}"]`); if (input) { input.value = item[f] || ""; input.addEventListener("input", () => (item[f] = input.value)); } });
      node.querySelector('[data-action="remove-row"]').addEventListener("click", () => { const idx = seedArr.indexOf(item); if (idx > -1) seedArr.splice(idx, 1); li.remove(); });
      listEl.appendChild(node);
    }
    seedArr.forEach(renderRow);
    host.querySelector("#" + addBtnId).addEventListener("click", () => { const item = fields.length === 1 ? { [fields[0]]: "" } : { key: "", value: "" }; seedArr.push(item); renderRow(item); });
  }
  const highlights = (existing?.highlights || []).map((h) => ({ text: h }));
  const specs = (existing?.specifications || []).map((s) => ({ ...s }));
  const offers = (existing?.offers || []).map((o) => ({ text: o }));
  wireRepeatable("highlightList", "addHighlightBtn", "tpl-highlight-row", highlights, ["text"]);
  wireRepeatable("specList", "addSpecBtn", "tpl-spec-row", specs, ["key", "value"]);
  wireRepeatable("offerList", "addOfferBtn", "tpl-offer-row", offers, ["text"]);

  // ---- Slug auto-fill ----
  host.querySelector("#pName").addEventListener("blur", () => { const slugEl = host.querySelector("#pSlug"); if (!slugEl.value) slugEl.value = slugify(host.querySelector("#pName").value); });

  // ---- Populate for edit ----
  if (existing) {
    const setVal = (id, val) => { const el = host.querySelector("#" + id); if (el) el.value = val ?? ""; };
    setVal("pName", existing.name); setVal("pBrand", existing.brand); catSelect.value = existing.categoryId; refreshSubcats(existing.subcategoryId);
    setVal("pCode", existing.productCode); setVal("pSku", existing.sku); setVal("pShortDesc", existing.shortDescription); setVal("pDesc", existing.description);
    setVal("pTags", (existing.tags || []).join(", "));
    setVal("pMrp", existing.mrp); setVal("pPrice", existing.price); recalcDiscount(pMrp, pPrice, pDiscount);
    host.querySelector(`input[name="codAvailable"][value="${existing.codAvailable ? "yes" : "no"}"]`).checked = true;
    setVal("pCodFee", existing.codHandlingFee || 0); updateCodState();
    const cp = DB.getCoupon(existing.id);
    if (cp) {
      host.querySelector(`input[name="couponEnabled"][value="${cp.enabled ? "yes" : "no"}"]`).checked = true;
      setVal("pCouponCode", cp.code); setVal("pCouponPercent", cp.percent || ""); updateCouponState();
    }
    setVal("pStock", existing.stock); setVal("pLowStock", existing.lowStockThreshold); setVal("pBarcode", existing.barcode);
    setVal("pMaterial", existing.material); setVal("pDimensions", existing.dimensions); setVal("pWeight", existing.weight);
    setVal("pOrigin", existing.countryOfOrigin); setVal("pManufacturer", existing.manufacturer); setVal("pPackContents", existing.packContents);
    setVal("pWarranty", existing.warranty);
    setVal("pDeliveryMin", existing.deliveryDaysMin); setVal("pDeliveryMax", existing.deliveryDaysMax); setVal("pShipping", existing.shippingCharge);
    host.querySelector("#pFreeShipping").checked = !!existing.freeShipping;
    setVal("pSeoTitle", existing.seoTitle); setVal("pMetaDesc", existing.metaDescription); setVal("pSlug", existing.slug); setVal("pKeywords", existing.keywords);
    setVal("pStatus", existing.status);
    (existing.flags || []).forEach((f) => { const cb = host.querySelector(`input[name="flags"][value="${f}"]`); if (cb) cb.checked = true; });
    host.querySelector("#viewOnStoreLink").href = buildHash("/product", { id: existing.id });
  }

  // ---- Save / delete / archive / duplicate ----
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    if (!catSelect.value) { showFormError("Please choose a category."); return; }
    if (videoUploading) { showFormError("Please wait a moment: the video is still uploading."); return; }
    const product = {
      id: existing?.id, name: fd.get("name").trim(), brand: fd.get("brand").trim(), categoryId: catSelect.value, subcategoryId: subSelect.value || null,
      productCode: fd.get("productCode").trim(), sku: fd.get("sku").trim(), shortDescription: fd.get("shortDescription").trim(), description: fd.get("description").trim(),
      tags: fd.get("tags").split(",").map((t) => t.trim()).filter(Boolean),
      mrp: Number(fd.get("mrp")) || 0, price: Number(fd.get("price")) || 0,
      codAvailable: fd.get("codAvailable") === "yes", codHandlingFee: Math.max(0, Number(codFeeInput.value) || 0),
      stock: Number(fd.get("stock")) || 0, lowStockThreshold: Number(fd.get("lowStockThreshold")) || 5, barcode: fd.get("barcode").trim(),
      images, video, videoPoster, hasVariants: variantsOn(), variants: variantsOn() ? variants : [],
      highlights: highlights.map((h) => h.text).filter(Boolean), specifications: specs.filter((s) => s.key), offers: offers.map((o) => o.text).filter(Boolean),
      material: fd.get("material").trim(), dimensions: fd.get("dimensions").trim(), weight: fd.get("weight").trim(),
      countryOfOrigin: fd.get("countryOfOrigin").trim(), manufacturer: fd.get("manufacturer").trim(), packContents: fd.get("packContents").trim(),
      warranty: fd.get("warranty").trim(),
      deliveryDaysMin: Number(fd.get("deliveryDaysMin")) || 0, deliveryDaysMax: Number(fd.get("deliveryDaysMax")) || 0,
      shippingCharge: fd.get("shippingCharge") ? Number(fd.get("shippingCharge")) : undefined, freeShipping: fd.get("freeShipping") === "on",
      seoTitle: fd.get("seoTitle").trim(), metaDescription: fd.get("metaDescription").trim(), slug: fd.get("slug").trim() || slugify(fd.get("name")), keywords: fd.get("keywords").trim(),
      status: fd.get("status"), flags: fd.getAll("flags"),
      pod: { enabled: podEnabled.checked, allowBack: podAllowBack.value === "yes", backExtra: Math.max(0, Number(podBackExtra.value) || 0), area: podArea(), backImage: podBackImage.value || "" },
      rating: existing?.rating || { average: 0, count: 0 }, reviewCount: existing?.reviewCount || 0,
    };
    if (product.pod.enabled && !images.length) { showFormError("Print on demand needs at least one product photo to show the customer's design on. Add a photo first."); return; }
    if (product.hasVariants && !product.variants.length) { showFormError("Pick the sizes and colours above, then tap “Add variants”. Or choose “One product” at the top."); return; }
    if (product.hasVariants && product.variants.length) {
      const bad = product.variants.find((v) => !(Number(v.price) > 0));
      if (bad) { showFormError(`Please enter the selling price for the variant "${[bad.color, bad.size].filter(Boolean).join(" / ") || "unnamed"}".`); return; }
      product.variants.forEach((v) => { if (!(Number(v.mrp) > 0)) v.mrp = Number(v.price); });   // the original price is optional: left empty it equals the selling price
      // The shop shows the first variant's price, so the product-level price/MRP/stock follow the variants.
      product.price = product.variants[0].price; product.mrp = product.variants[0].mrp;
      product.stock = product.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
    }
    if (!(product.mrp > 0)) product.mrp = product.price;   // the original price is optional (it is never shown to shoppers)
    if (!product.name || !product.brand || product.price <= 0) { showFormError("Please fill in all required fields."); return; }

    // Product coupon
    const couponOn = fd.get("couponEnabled") === "yes";
    const couponCode = couponCodeInput.value.trim().toUpperCase(), couponPercent = Number(couponPercentInput.value) || 0;
    if (couponOn && (!/^[A-Z0-9_-]{3,20}$/.test(couponCode) || !(couponPercent >= 1 && couponPercent <= 90))) {
      showFormError("For the coupon, enter a code of 3 to 20 letters or numbers and a discount between 1% and 90%."); return;
    }
    // Shoppers see the code next to "Apply" at checkout, so a public copy (code + percent) is kept on the product itself.
    product.couponHint = couponOn ? { code: couponCode, percent: couponPercent } : null;
    const saved = DB.saveProduct(product);
    if (couponOn || couponCode) DB.saveCoupon(saved.id, { enabled: couponOn, code: couponCode, percent: couponPercent });
    else if (DB.getCoupon(saved.id)) DB.deleteCoupon(saved.id);
    toast(mode === "add" ? "Product created" : "Product updated", "success");
    location.hash = buildHash("/admin/products");
  });
  function showFormError(msg) { const el = host.querySelector("#productFormError"); el.textContent = msg; el.hidden = false; el.scrollIntoView({ block: "center" }); }

  host.querySelector("#duplicateProductBtn")?.addEventListener("click", () => { const copy = { ...existing, id: undefined, name: existing.name + " (copy)", status: "draft", couponHint: null }; DB.saveProduct(copy); toast("Duplicated as a new draft", "success"); location.hash = buildHash("/admin/products"); });
  host.querySelector("#archiveProductBtn")?.addEventListener("click", () => { DB.saveProduct({ ...existing, status: "archived" }); toast("Product archived"); location.hash = buildHash("/admin/products"); });
  host.querySelector("#deleteProductBtn")?.addEventListener("click", () => { if (confirm(`Delete "${existing.name}"? This can't be undone.`)) { DB.deleteProduct(existing.id); toast("Product deleted"); location.hash = buildHash("/admin/products"); } });
};

/* ---- Admin: Orders list ---- */
const ORDER_ACTION_FLOW = ["confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered"];
PageControllers.adminOrders = function (host, params) {
  let statusFilter = params.get("status") || "";
  let page = 1; const PAGE_SIZE = 10;

  const tabs = host.querySelector("#orderStatusTabs");
  $$("[data-status]", tabs).forEach((t) => { t.setAttribute("aria-selected", String(t.dataset.status === statusFilter)); t.tabIndex = t.dataset.status === statusFilter ? 0 : -1; });
  tabs.addEventListener("click", (e) => { const t = e.target.closest("[data-status]"); if (!t) return; statusFilter = t.dataset.status; $$("[data-status]", tabs).forEach((x) => { x.setAttribute("aria-selected", String(x === t)); x.tabIndex = x === t ? 0 : -1; }); page = 1; render(); });

  const queueList = host.querySelector("#trackingQueueList");
  function renderQueue() {
    const needTracking = DB.getOrders({}).filter((o) => ["shipped", "out_for_delivery"].includes(o.orderStatus) && !o.courier?.trackingNumber);
    host.querySelector("#trackingQueueCount").hidden = needTracking.length === 0; host.querySelector("#trackingQueueCount").textContent = needTracking.length;
    queueList.innerHTML = ""; queueList.removeAttribute("aria-busy");
    const tpl = document.getElementById("tpl-queue-item");
    needTracking.forEach((o) => {
      const node = tpl.content.cloneNode(true);
      node.querySelector('[data-field="link"]').textContent = o.orderId; node.querySelector('[data-field="link"]').href = buildHash("/admin/order-details", { id: o.orderId });
      node.querySelector('[data-field="meta"]').textContent = `${statusLabel(o.orderStatus)} · ${o.shippingAddressSnapshot?.fullName || ""}`;
      node.querySelector('[data-action="add-tracking"]').addEventListener("click", () => openTrackingDialog(o, render));
      queueList.appendChild(node);
    });
    host.querySelector("#trackingQueueEmpty").hidden = needTracking.length !== 0;
  }

  function render() {
    let list = DB.getOrders({ status: statusFilter || undefined });
    const q = host.querySelector("#orderSearch").value.trim();
    if (q) list = DB.getOrders({ status: statusFilter || undefined, q });
    const method = host.querySelector("#filterPaymentMethod").value;
    if (method) list = list.filter((o) => o.payment.method === method);
    const pstatus = host.querySelector("#filterPaymentStatus").value;
    if (pstatus) list = list.filter((o) => o.payment.status === pstatus);
    const from = host.querySelector("#filterDateFrom").value, to = host.querySelector("#filterDateTo").value;
    if (from) list = list.filter((o) => o.createdAt >= new Date(from).getTime());
    if (to) list = list.filter((o) => o.createdAt <= new Date(to).getTime() + 86399999);

    const tbody = host.querySelector("#orderRows"); tbody.innerHTML = ""; tbody.removeAttribute("aria-busy");
    const visible = list.slice(0, page * PAGE_SIZE);
    const tpl = document.getElementById("tpl-order-row");
    visible.forEach((o) => {
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-order-row]"); root.dataset.id = o.orderId;
      const link = node.querySelector('[data-field="link"]'); link.textContent = o.orderId; link.href = buildHash("/admin/order-details", { id: o.orderId });
      node.querySelector('[data-field="date"]').textContent = formatDateTime(o.createdAt);
      node.querySelector('[data-field="customer"]').textContent = o.shippingAddressSnapshot?.fullName || "";
      node.querySelector('[data-field="phone"]').textContent = "+91 " + (o.shippingAddressSnapshot?.phone || "");
      node.querySelector('[data-field="items"]').textContent = o.items.reduce((s, it) => s + it.quantity, 0) + " items";
      node.querySelector('[data-field="total"]').textContent = formatMoney(orderTotalOf(o));
      node.querySelector('[data-field="method"]').textContent = o.payment.method === "cod" ? "COD" : "Online";
      const pStatusEl = node.querySelector('[data-field="paymentStatus"]'); pStatusEl.textContent = statusLabel(o.payment.status); pStatusEl.dataset.status = o.payment.status;
      node.querySelector('[data-field="paidNote"]').textContent = "Paid " + formatMoney(o.payment.paidAmount);
      const statusEl = node.querySelector('[data-field="status"]'); statusEl.textContent = statusLabel(o.orderStatus); statusEl.dataset.status = o.orderStatus;
      node.querySelector('[data-field="viewLink"]').href = buildHash("/admin/order-details", { id: o.orderId });
      if (["pending_admin_approval", "pending_admin_confirmation"].includes(o.orderStatus)) { node.querySelector('[data-action="approve"]').hidden = false; node.querySelector('[data-action="reject"]').hidden = false; }
      tbody.appendChild(node);
    });
    host.querySelector("#ordersEmpty").hidden = list.length !== 0;
    host.querySelector("#loadMoreOrders").hidden = visible.length >= list.length;
  }
  ["orderSearch"].forEach((id) => host.querySelector("#" + id).addEventListener("input", debounce(() => { page = 1; render(); }, 200)));
  ["filterPaymentMethod", "filterPaymentStatus", "filterDateFrom", "filterDateTo"].forEach((id) => host.querySelector("#" + id).addEventListener("change", () => { page = 1; render(); }));
  host.querySelector("#clearOrderFilters")?.addEventListener("click", () => { ["filterPaymentMethod", "filterPaymentStatus", "filterDateFrom", "filterDateTo"].forEach((id) => (host.querySelector("#" + id).value = "")); host.querySelector("#orderSearch").value = ""; page = 1; render(); });
  host.querySelector("#loadMoreOrders").addEventListener("click", () => { page += 1; render(); });

  host.querySelector("#orderRows").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]"); if (!btn) return;
    const row = btn.closest("[data-order-row]"); const order = DB.getOrderById(row.dataset.id);
    if (btn.dataset.action === "approve") approveOrder(order, btn, render);
    if (btn.dataset.action === "reject") openStatusDialog(order, "rejected", render);
  });

  renderQueue(); render();
  wireTrackingAndStatusDialogs(host, () => { render(); renderQueue(); });
};

function openTrackingDialog(order, onSaved) {
  const dlg = $("#trackingDialog");
  $("#trackingOrderLabel", dlg).textContent = order.orderId;
  $("#trackingOrderId", dlg).value = order.orderId;
  $("#trkCourier", dlg).value = order.courier?.name || "";
  $("#trkNumber", dlg).value = order.courier?.trackingNumber || "";
  $("#trkUrl", dlg).value = order.courier?.trackingUrl || "";
  $("#trkShipDate", dlg).value = order.courier?.shipmentDate || "";
  $("#trkEta", dlg).value = order.courier?.estimatedDelivery || "";
  $("#trackingFormError", dlg).hidden = true;
  $("#trackingForm", dlg).onsubmit = (e) => {
    e.preventDefault();
    const btn = $("#saveTrackingBtn", dlg), errEl = $("#trackingFormError", dlg);
    btn.disabled = true; errEl.hidden = true;
    adminOrderOp("tracking", order.orderId, "", { tracking: {
      name: $("#trkCourier", dlg).value.trim(), trackingNumber: $("#trkNumber", dlg).value.trim(),
      trackingUrl: $("#trkUrl", dlg).value.trim(), shipmentDate: $("#trkShipDate", dlg).value, estimatedDelivery: $("#trkEta", dlg).value,
    } }).then(async () => {
      await waitForOrderChange(order.orderId, order.updatedAt);
      closeDialog(dlg); toast("Tracking updated", "success"); onSaved?.();
    }).catch((err) => { errEl.textContent = err.message || "Couldn't save the tracking details."; errEl.hidden = false; })
      .finally(() => { btn.disabled = false; });
  };
  openDialog(dlg);
}

/* ---- Admin actions that need the server (it checks the admin again and restores stock) ---- */
function adminOrderOp(op, orderId, note, extra) { return Api.post("/api", { action: "admin-order", op, orderId, note: note || "", ...(extra || {}) }); }
// The order document changes on the server; wait until the new version reaches this screen before redrawing.
async function waitForOrderChange(orderId, previousUpdatedAt) {
  const t0 = Date.now();
  while ((DB.getOrderById(orderId)?.updatedAt || 0) === previousUpdatedAt && Date.now() - t0 < 5000) await new Promise((r) => setTimeout(r, 150));
}
async function approveOrder(order, btn, onDone) {
  if (!confirm(`Approve ${order.orderId}? It becomes "Confirmed" and you can start packing it.`)) return;
  if (btn) btn.disabled = true;
  try {
    await adminOrderOp("approve", order.orderId);
    await waitForOrderChange(order.orderId, order.updatedAt);
    toast("Order approved. It is now Confirmed.", "success");
  } catch (err) { toast(err.message || "Couldn't approve the order.", "error", 7000); }
  if (btn) btn.disabled = false;
  onDone?.();
}

function openStatusDialog(order, status, onSaved) {
  const dlg = $("#statusDialog");
  $("#statusDialogTitle", dlg).textContent = `Mark as ${statusLabel(status)}`;
  $("#statusDialogText", dlg).textContent = `Order ${order.orderId} will move to "${statusLabel(status)}".`;
  $("#statusOrderId", dlg).value = order.orderId; $("#statusTarget", dlg).value = status;
  const noteRequired = status === "rejected" || status === "cancelled";
  $("#statusNoteLabel", dlg).textContent = noteRequired ? "Reason (shown to the customer)" : "Note (optional)";
  $("#statusNote", dlg).required = noteRequired;
  $("#statusNote", dlg).value = "";
  $("#statusForm", dlg).onsubmit = (e) => {
    e.preventDefault();
    const note = $("#statusNote", dlg).value.trim();
    if (noteRequired && !note) { $("#statusFormError", dlg).textContent = "Please add a reason."; $("#statusFormError", dlg).hidden = false; return; }
    if (status === "rejected" || status === "cancelled") {
      // Rejecting / cancelling goes through the server so the stock is put back and any refund follow-up is flagged.
      const submitBtn = $("#statusSubmit", dlg); submitBtn.disabled = true;
      adminOrderOp(status === "rejected" ? "reject" : "cancel", order.orderId, note).then(async (res) => {
        await waitForOrderChange(order.orderId, order.updatedAt);
        closeDialog(dlg);
        const extra = res.refundPending ? "The customer paid online: refund them from your PayU dashboard." : "";
        toast(`Order ${status}. ${extra}`.trim(), extra ? "default" : "success", extra ? 10000 : 3200); onSaved?.();
      }).catch((err) => { $("#statusFormError", dlg).textContent = err.message || "Couldn't update the order."; $("#statusFormError", dlg).hidden = false; })
        .finally(() => { submitBtn.disabled = false; });
      return;
    }
    // Moving an order along goes through the store server too: it checks the step is allowed and tells the customer.
    const submitBtn = $("#statusSubmit", dlg); submitBtn.disabled = true; $("#statusFormError", dlg).hidden = true;
    adminOrderOp("status", order.orderId, note, { status }).then(async () => {
      await waitForOrderChange(order.orderId, order.updatedAt);
      closeDialog(dlg); toast(`Order marked ${statusLabel(status).toLowerCase()}`, "success"); onSaved?.();
    }).catch((err) => { $("#statusFormError", dlg).textContent = err.message || "Couldn't update the order."; $("#statusFormError", dlg).hidden = false; })
      .finally(() => { submitBtn.disabled = false; });
  };
  openDialog(dlg);
}

function wireTrackingAndStatusDialogs(host, onSaved) {
  host.querySelector("#editTrackingBtn")?.addEventListener("click", () => { const order = DB.getOrderById(host.dataset.orderId); if (order) openTrackingDialog(order, onSaved); });
}

/* ---- Admin: Order details ---- */
PageControllers.adminOrderDetails = function (host, params) {
  const id = params.get("id");
  const order = id && DB.getOrderById(id);
  const notFound = host.querySelector("#orderNotFound"), view = host.querySelector("#orderView");
  if (!order) { notFound.hidden = false; view.hidden = true; return; }
  notFound.hidden = true; view.hidden = false;
  host.dataset.orderId = order.orderId;

  function render() {
    const o = DB.getOrderById(order.orderId);
    host.querySelector("#orderIdText").textContent = o.orderId;
    const badge = host.querySelector("#orderStatusBadge"); badge.textContent = statusLabel(o.orderStatus); badge.dataset.status = o.orderStatus;
    host.querySelector("#createdAt").textContent = formatDateTime(o.createdAt);
    host.querySelector("#updatedAt").textContent = formatDateTime(o.updatedAt);

    const tbody = host.querySelector("#orderItemRows"); tbody.innerHTML = "";
    const tpl = document.getElementById("tpl-admin-order-item");
    o.items.forEach((it) => {
      const node = tpl.content.cloneNode(true);
      if (it.image) node.querySelector('[data-field="image"]').src = it.image;
      node.querySelector('[data-field="name"]').textContent = it.productName;
      node.querySelector('[data-field="brand"]').textContent = it.brand;
      node.querySelector('[data-field="variant"]').innerHTML = escapeHtml(it.variant || "—") + (it.custom ? customSummaryHtml(it.custom, { links: true }) + `<p class="design-note">Custom print: ${it.custom.front ? "front" : ""}${it.custom.front && it.custom.back ? " + " : ""}${it.custom.back ? "back" : ""}. Open the design to download the original file.</p>` : "");
      node.querySelector('[data-field="sku"]').textContent = it.sku || "—";
      node.querySelector('[data-field="qty"]').textContent = it.quantity;
      node.querySelector('[data-field="price"]').textContent = formatMoney(it.unitPrice);
      node.querySelector('[data-field="discount"]').textContent = formatMoney(it.discount);
      node.querySelector('[data-field="total"]').textContent = formatMoney(it.itemTotal);
      tbody.appendChild(node);
    });

    host.querySelector("#courierName").textContent = o.courier?.name || "—";
    host.querySelector("#trackingNumber").textContent = o.courier?.trackingNumber || "—";
    host.querySelector("#trackingUrl").textContent = o.courier?.trackingUrl || "—";
    host.querySelector("#shipmentDate").textContent = formatDate(o.courier?.shipmentDate);
    host.querySelector("#estimatedDelivery").textContent = formatDate(o.courier?.estimatedDelivery);

    const historyEl = host.querySelector("#statusHistory"); historyEl.innerHTML = "";
    const hTpl = document.getElementById("tpl-history-item");
    [...o.statusHistory].reverse().forEach((h) => {
      const node = hTpl.content.cloneNode(true);
      const badgeEl = node.querySelector('[data-field="status"]'); badgeEl.textContent = statusLabel(h.status); badgeEl.dataset.status = h.status;
      if (h.note) { const n = node.querySelector('[data-field="note"]'); n.hidden = false; n.textContent = h.note; }
      node.querySelector('[data-field="time"]').textContent = formatDateTime(h.at);
      node.querySelector('[data-field="by"]').textContent = h.by === "admin" ? "by admin" : "";
      historyEl.appendChild(node);
    });

    host.querySelector("#customerName").textContent = o.shippingAddressSnapshot.fullName;
    host.querySelector("#customerPhone").textContent = "+91 " + o.shippingAddressSnapshot.phone;
    host.querySelector("#customerEmail").textContent = o.customerEmail || "—";
    host.querySelector("#shippingAddress").innerHTML = addressHtml(o.shippingAddressSnapshot);

    host.querySelector("#paymentMethodText").textContent = o.payment.method === "cod" ? "Cash on Delivery" : "Online payment";
    const pBadge = host.querySelector("#paymentStatusBadge"); pBadge.textContent = statusLabel(o.payment.status); pBadge.dataset.status = o.payment.status;
    host.querySelector("#paidAmount").textContent = formatMoney(o.payment.paidAmount);
    host.querySelector("#codFee").textContent = formatMoney(o.pricing.codFee || 0);
    host.querySelector("#codRemaining").textContent = formatMoney(orderDueAtDelivery(o));
    host.querySelector("#transactionId").textContent = o.payment.transactionId || "—";

    host.querySelector("#orderSubtotal").textContent = formatMoney(o.pricing.subtotal);
    host.querySelector("#orderCouponRow").hidden = !(o.pricing.discount > 0);
    host.querySelector("#orderCouponLabel").textContent = o.pricing.couponCode ? `Coupon discount (${o.pricing.couponCode})` : "Discount";
    host.querySelector("#orderDiscount").textContent = "−" + formatMoney(o.pricing.discount);
    host.querySelector("#orderPrepaidRow").hidden = !(o.pricing.prepaidDiscount > 0);
    host.querySelector("#orderPrepaid").textContent = "−" + formatMoney(o.pricing.prepaidDiscount || 0);
    host.querySelector("#orderShipping").textContent = o.pricing.shipping === 0 ? "Free" : formatMoney(o.pricing.shipping);
    host.querySelector("#orderCodFeeRow").hidden = !(o.pricing.codFee > 0);
    host.querySelector("#orderCodFee").textContent = formatMoney(o.pricing.codFee || 0);
    host.querySelector("#orderTotal").textContent = formatMoney(orderTotalOf(o));

    const nextAllowed = nextActionsFor(o.orderStatus);
    host.querySelectorAll("[data-order-action]").forEach((btn) => { btn.disabled = !nextAllowed.includes(btn.dataset.orderAction); });
    const hints = [];
    const hasTracking = !!(o.courier && (o.courier.trackingNumber || o.courier.trackingUrl));
    if (o.orderStatus === "delivered") hints.push("This order has been delivered.");
    else if (["cancelled", "rejected"].includes(o.orderStatus)) hints.push("This order is closed.");
    else if (["pending_admin_approval", "pending_admin_confirmation"].includes(o.orderStatus)) hints.push("This Cash on Delivery order is waiting for you. Approve it to confirm it, or reject it.");
    else if (["shipped", "out_for_delivery"].includes(o.orderStatus) && !hasTracking) hints.push("Add the courier name and tracking number so the customer can follow the parcel (use “Add / edit tracking”).");
    else hints.push("You handle this order by hand: pack it, then move it along (Processing, Packed, Shipped, Out for delivery, Delivered). When you ship it, add the courier and tracking number.");
    if (o.payment && o.payment.refundStatus === "refund_pending") hints.push("Refund pending: the customer paid online and the order is cancelled. Refund them from your PayU dashboard.");
    host.querySelector("#orderActionsHint").textContent = hints.join(" ");
  }

  host.querySelector("#orderActions").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-order-action]"); if (!btn || btn.disabled) return;
    const status = btn.dataset.orderAction;
    const o = DB.getOrderById(order.orderId);
    if (status === "approve") approveOrder(o, btn, render);
    else openStatusDialog(o, status, () => {
      render();
      // After "Shipped" it's natural to add the courier and tracking number straight away.
      if (status === "shipped") openTrackingDialog(DB.getOrderById(order.orderId), render);
    });
  });
  host.querySelector("#editTrackingBtn").addEventListener("click", () => openTrackingDialog(DB.getOrderById(order.orderId), render));

  render();
};

function nextActionsFor(status) {
  if (["delivered", "cancelled", "rejected", "returned"].includes(status)) return [];
  if (status === "pending_admin_approval" || status === "pending_admin_confirmation") return ["approve", "rejected", "cancelled"];
  // Any later step is allowed (e.g. Confirmed -> Shipped, or Packed -> Delivered), plus Cancel.
  const idx = ORDER_ACTION_FLOW.indexOf(status);
  const later = idx > -1 ? ORDER_ACTION_FLOW.slice(idx + 1) : ORDER_ACTION_FLOW.slice();
  return [...later, "cancelled"];
}

/* ---- Admin: Customers ---- */
PageControllers.adminCustomers = function (host) {
  let page = 1; const PAGE_SIZE = 10;
  let viewing = "";   // the customer whose card is open
  function render() {
    let list = DB.getAllCustomers();
    const q = host.querySelector("#customerSearch").value.trim().toLowerCase();
    if (q) list = list.filter((u) => [u.fullName, u.email, u.phone].filter(Boolean).some((f) => f.toLowerCase().includes(q)));
    const tbody = host.querySelector("#customerRows"); tbody.innerHTML = ""; tbody.removeAttribute("aria-busy");
    const visible = list.slice(0, page * PAGE_SIZE);
    const tpl = document.getElementById("tpl-customer-row");
    visible.forEach((u) => {
      const orders = DB.getOrders({ userId: u.uid });
      const spent = orders.reduce((s, o) => s + (o.payment.paidAmount || 0), 0);
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-customer-row]"); root.dataset.id = u.uid;
      node.querySelector('[data-field="name"]').textContent = u.fullName;
      node.querySelector('[data-field="email"]').textContent = u.email;
      node.querySelector('[data-field="phone"]').textContent = u.phone ? "+91 " + u.phone : "—";
      node.querySelector('[data-field="orders"]').textContent = orders.length;
      node.querySelector('[data-field="spent"]').textContent = formatMoney(spent);
      node.querySelector('[data-field="joined"]').textContent = formatDate(u.createdAt);
      tbody.appendChild(node);
    });
    host.querySelector("#customersEmpty").hidden = list.length !== 0;
    host.querySelector("#loadMoreCustomers").hidden = visible.length >= list.length;
  }
  host.querySelector("#customerSearch").addEventListener("input", debounce(() => { page = 1; render(); }, 200));
  host.querySelector("#loadMoreCustomers").addEventListener("click", () => { page += 1; render(); });
  host.querySelector("#customerRows").addEventListener("click", (e) => {
    const btn = e.target.closest('[data-action="view-customer"]'); if (!btn) return;
    const uid = btn.closest("[data-customer-row]").dataset.id;
    const u = DB.getUserById(uid);
    viewing = uid;
    const dlg = host.querySelector("#customerDialog");
    dlg.querySelector("#custName").textContent = u.fullName; dlg.querySelector("#custEmail").textContent = u.email;
    dlg.querySelector("#custPhone").textContent = u.phone ? "+91 " + u.phone : "—"; dlg.querySelector("#custJoined").textContent = formatDate(u.createdAt);
    const addrs = DB.getAddresses(uid);
    dlg.querySelector("#custAddresses").innerHTML = addrs.map((a) => `<li>${escapeHtml(formatAddress(a))}</li>`).join("");
    dlg.querySelector("#custAddressesEmpty").hidden = addrs.length !== 0;
    const orders = DB.getOrders({ userId: uid });
    const ordersList = dlg.querySelector("#custOrders"); ordersList.innerHTML = "";
    const tpl = document.getElementById("tpl-customer-order");
    orders.slice(0, 8).forEach((o) => {
      const node = tpl.content.cloneNode(true);
      node.querySelector('[data-field="link"]').href = buildHash("/admin/order-details", { id: o.orderId });
      node.querySelector('[data-field="orderId"]').textContent = o.orderId;
      node.querySelector('[data-field="date"]').textContent = formatDate(o.createdAt);
      node.querySelector('[data-field="total"]').textContent = formatMoney(orderTotalOf(o));
      const s = node.querySelector('[data-field="status"]'); s.textContent = statusLabel(o.orderStatus); s.dataset.status = o.orderStatus;
      ordersList.appendChild(node);
    });
    dlg.querySelector("#custOrdersEmpty").hidden = orders.length !== 0;
    openDialog(dlg);
  });

  // ---- A notice for everyone, or for one customer: it lands in their notifications and on their phone ----
  const noticeDlg = host.querySelector("#notifyDialog"), noticeForm = host.querySelector("#notifyForm");
  const hintEl = host.querySelector("#notifyHint"), hintAll = hintEl.textContent;
  let audience = { target: "all", userId: "", name: "" };
  function openNotice(next) {
    audience = next;
    noticeForm.reset(); host.querySelector("#notifyCount").textContent = "0"; host.querySelector("#notifyError").hidden = true;
    host.querySelector("#notifyAudience").textContent = next.target === "all" ? `To: all customers (${DB.getAllCustomers().length})` : `To: ${next.name}`;
    hintEl.textContent = next.target === "all" ? hintAll : "It appears in this customer’s notifications on the website and is also sent to their phone if they turned notifications on.";
    openDialog(noticeDlg);
  }
  host.querySelector("#notifyAllBtn").addEventListener("click", () => openNotice({ target: "all", userId: "", name: "" }));
  host.querySelector("#custNotifyBtn").addEventListener("click", () => {
    const u = DB.getUserById(viewing); if (!u) return;
    closeDialog(host.querySelector("#customerDialog"));
    openNotice({ target: "user", userId: viewing, name: u.fullName || u.email });
  });
  host.querySelector("#notifyBody").addEventListener("input", (e) => { host.querySelector("#notifyCount").textContent = String(e.target.value.length); });
  noticeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = host.querySelector("#notifyError"), btn = host.querySelector("#notifySend");
    const title = host.querySelector("#notifyTitle").value.trim(), body = host.querySelector("#notifyBody").value.trim();
    if (title.length < 2 || body.length < 2) { errEl.textContent = "Please write a title and a message."; errEl.hidden = false; return; }
    if (audience.target === "all" && !confirm("Send this to all customers?")) return;
    btn.disabled = true; errEl.hidden = true;
    try {
      const r = await Inbox.adminNotify({ target: audience.target, userId: audience.userId, title, body, link: host.querySelector("#notifyLink").value });
      closeDialog(noticeDlg);
      const phones = r.pushed ? `, and ${r.pushed} phone${r.pushed === 1 ? "" : "s"} notified.`
        : r.devices ? ". The phone messages were not accepted by Google" + (r.error && r.error.message ? " (" + String(r.error.message).slice(0, 120) + ")" : "") + "."
        : ". No customer phone has notifications turned on yet, so it shows inside the website only.";
      toast(`Sent to ${r.recipients} customer${r.recipients === 1 ? "" : "s"}` + phones, r.pushed || !r.devices ? "success" : "error", 9000);
    } catch (err) { errEl.textContent = err.message || "We couldn’t send that. Please try again."; errEl.hidden = false; }
    btn.disabled = false;
  });
  render();
};

/* ---- Admin: Messages (the inbox) ---- */
PageControllers.adminMessages = function (host, params) {
  const inbox = host.querySelector("#inbox"), rowsEl = host.querySelector("#inboxRows"), emptyEl = host.querySelector("#inboxEmpty");
  const pick = host.querySelector("#inboxPick"), body = host.querySelector("#inboxThreadBody"), rowTpl = host.querySelector("#tpl-inbox-row");
  const subjectEl = host.querySelector("#adminThreadSubject"), metaEl = host.querySelector("#adminThreadMeta"), statusEl = host.querySelector("#adminThreadStatus");
  const listEl = host.querySelector("#adminThreadList"), form = host.querySelector("#adminReplyForm"), text = host.querySelector("#adminReplyText");
  const sendBtn = host.querySelector("#adminReplySubmit"), sendResolveBtn = host.querySelector("#adminReplyResolveBtn");
  const resolveBtn = host.querySelector("#adminResolveBtn"), reopenBtn = host.querySelector("#adminReopenBtn");
  const attach = makeAttach(form);
  let filter = "all", openId = "", stopThread = null, shown = 0;
  let want = params.get("id") || "";     // a tapped notification opens straight into the conversation
  const here = (id) => { try { history.replaceState(null, "", "#/admin/messages" + (id ? "?id=" + encodeURIComponent(id) : "")); } catch { /* not important */ } };

  function drawRows() {
    const all = Inbox.allTickets().filter((t) => filter === "all" || t.status === filter);
    rowsEl.innerHTML = ""; rowsEl.removeAttribute("aria-busy");
    all.forEach((t) => {
      const node = rowTpl.content.cloneNode(true), li = node.querySelector("[data-inbox-row]");
      li.dataset.id = t.id;
      li.classList.toggle("is-unread", t.adminUnread === true);
      li.classList.toggle("is-active", t.id === openId);
      li.querySelector('[data-field="name"]').textContent = t.userName || "Customer";
      li.querySelector('[data-field="time"]').textContent = agoText(t.lastAt);
      li.querySelector('[data-field="subject"]').textContent = t.subject || "";
      li.querySelector('[data-field="preview"]').textContent = (t.lastBy === "admin" ? "You: " : "") + (t.lastMessage || "");
      ticketBadge(li.querySelector('[data-field="status"]'), t.status, "admin");
      li.querySelector('[data-field="open"]').addEventListener("click", () => openThread(t.id));
      rowsEl.appendChild(node);
    });
    emptyEl.hidden = all.length > 0;
  }

  function drawHead() {
    const t = Inbox.ticketById(openId);
    if (!t) return null;
    subjectEl.textContent = t.subject || "Message";
    const bits = [t.userName, t.userEmail, t.userPhone ? "+91 " + t.userPhone : ""].filter(Boolean).map(escapeHtml);
    if (t.orderId) bits.push(`<a href="${buildHash("/admin/order-details", { id: t.orderId })}">Order ${escapeHtml(t.orderId)}</a>`);
    metaEl.innerHTML = bits.join(" · ");
    ticketBadge(statusEl, t.status, "admin");
    resolveBtn.hidden = t.status === "resolved"; reopenBtn.hidden = t.status !== "resolved";
    return t;
  }

  function drawThread(messages) {
    const t = Inbox.ticketById(openId);
    const list = (messages || []).slice();
    listEl.innerHTML = "";
    list.forEach((m) => listEl.appendChild(bubbleEl(m, t, "admin")));
    if (list.length !== shown) { shown = list.length; listEl.lastElementChild?.scrollIntoView({ block: "end" }); }
  }

  function openThread(id) {
    if (stopThread) { stopThread(); stopThread = null; }
    openId = id; shown = 0; text.value = ""; attach.clear();
    const t = drawHead();
    if (!t) return;
    inbox.dataset.view = "thread";           // a phone shows the conversation alone; a computer shows both
    pick.hidden = true; body.hidden = false;
    listEl.innerHTML = "";
    stopThread = Inbox.watchThread(id, (messages, err) => { if (err) toast("Couldn’t load this conversation.", "error"); else drawThread(messages); });
    Inbox.markTicketSeen(t, "admin");
    here(id); drawRows();
  }

  function closeThread() {
    if (stopThread) { stopThread(); stopThread = null; }
    openId = ""; inbox.dataset.view = "list";
    pick.hidden = false; body.hidden = true;
    here(""); drawRows();
  }
  host.querySelector("#inboxBack").addEventListener("click", closeThread);

  host.querySelector(".inbox__filters").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter]"); if (!chip) return;
    filter = chip.dataset.filter;
    host.querySelectorAll(".inbox__filters [data-filter]").forEach((c) => { const on = c === chip; c.classList.toggle("is-active", on); c.setAttribute("aria-selected", String(on)); });
    drawRows();
  });

  // ---- reply / resolve / reopen: these go through the store server, which also sends the customer their notification ----
  async function run(btn, work, done) {
    const buttons = [sendBtn, sendResolveBtn, resolveBtn, reopenBtn], label = sendBtn.textContent;
    buttons.forEach((b) => { b.disabled = true; }); attach.busy(true);
    try { await work(); if (done) toast(done, "success"); }
    catch (err) { toast(err.message || "That didn’t go through. Please try again.", "error", 9000); return false; }
    finally { buttons.forEach((b) => { b.disabled = false; }); attach.busy(false); sendBtn.textContent = label; }
    return true;
  }
  // The photos go to this shopper's own folder first; the server then checks the links before saving them in the conversation.
  const photosForOpen = async () => {
    if (!attach.count()) return [];
    const owner = (Inbox.ticketById(openId) || {}).userId;
    if (!owner) throw new Error("We couldn’t find this conversation.");
    return uploadMessagePhotos(attach.files(), owner, (i, total) => { sendBtn.textContent = `Uploading photo ${i} of ${total}…`; });
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const t = text.value.trim(); if ((!t && !attach.count()) || !openId) { text.focus(); return; }
    if (await run(sendBtn, async () => { const images = await photosForOpen(); await Inbox.adminReply(openId, t, images); }, "Reply sent. The customer has been notified.")) { text.value = ""; attach.clear(); }
  });
  sendResolveBtn.addEventListener("click", async () => {
    const t = text.value.trim(); if ((!t && !attach.count()) || !openId) { text.focus(); toast("Write your reply first, or use “Mark as resolved”."); return; }
    if (await run(sendResolveBtn, async () => { const images = await photosForOpen(); await Inbox.adminSet(openId, "resolve", t, images); }, "Reply sent and marked as resolved.")) { text.value = ""; attach.clear(); }
  });
  resolveBtn.addEventListener("click", () => { if (openId) run(resolveBtn, () => Inbox.adminSet(openId, "resolve"), "Marked as resolved. The customer has been told."); });
  reopenBtn.addEventListener("click", () => { if (openId) run(reopenBtn, () => Inbox.adminSet(openId, "reopen"), "Reopened."); });
  text.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") form.requestSubmit(); });

  // new messages arrive live: redraw the list, keep the open one up to date and "seen"
  const onData = (e) => {
    if (!e.detail || e.detail.key !== "tickets") return;
    drawRows();
    if (openId) { const t = drawHead(); if (t && t.adminUnread === true) Inbox.markTicketSeen(t, "admin"); }
    else if (want && Inbox.ticketById(want)) { const id = want; want = ""; openThread(id); }
  };
  document.addEventListener("db:change", onData);

  drawRows();
  if (want && Inbox.ticketById(want)) { const id = want; want = ""; openThread(id); }
  return () => { document.removeEventListener("db:change", onData); if (stopThread) stopThread(); };
};

/* ---- Admin: Reviews ---- */
PageControllers.adminReviews = function (host) {
  let page = 1; const PAGE_SIZE = 10;
  function render() {
    let list = DB.getAllReviews({});
    const status = host.querySelector("#filterReviewStatus").value;
    if (status) list = list.filter((r) => (status === "visible" ? r.visible : !r.visible));
    const rating = host.querySelector("#filterRating").value;
    if (rating) list = list.filter((r) => r.rating === Number(rating));
    const q = host.querySelector("#reviewSearch").value.trim().toLowerCase();
    if (q) list = list.filter((r) => [r.title, r.text, r.userName].filter(Boolean).some((f) => f.toLowerCase().includes(q)) || DB.getProductById(r.productId)?.name.toLowerCase().includes(q));
    const listEl = host.querySelector("#reviewAdminList"); listEl.innerHTML = ""; listEl.removeAttribute("aria-busy");
    const visible = list.slice(0, page * PAGE_SIZE);
    const tpl = document.getElementById("tpl-admin-review");
    visible.forEach((r) => {
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-review-item]"); root.dataset.id = r.id;
      node.querySelector('[data-field="rating"]').textContent = r.rating.toFixed(1);
      node.querySelector('[data-field="title"]').textContent = r.title || "(No title)";
      const statusEl = node.querySelector('[data-field="status"]'); statusEl.textContent = r.visible ? "Visible" : "Hidden"; statusEl.dataset.status = r.visible ? "visible" : "hidden";
      const p = DB.getProductById(r.productId);
      const pLink = node.querySelector('[data-field="productLink"]'); pLink.textContent = p?.name || "Product"; pLink.href = buildHash("/product", { id: r.productId });
      node.querySelector('[data-field="text"]').textContent = r.text;
      node.querySelector('[data-field="author"]').textContent = r.userName;
      node.querySelector('[data-field="verified"]').hidden = !r.verifiedPurchase;
      node.querySelector('[data-field="date"]').textContent = formatDate(r.createdAt);
      node.querySelector('[data-action="toggle-visibility"]').textContent = r.visible ? "Hide review" : "Show review";
      listEl.appendChild(node);
    });
    host.querySelector("#reviewsEmpty").hidden = list.length !== 0;
    host.querySelector("#loadMoreReviews").hidden = visible.length >= list.length;
  }
  ["reviewSearch"].forEach((id) => host.querySelector("#" + id).addEventListener("input", debounce(() => { page = 1; render(); }, 200)));
  ["filterReviewStatus", "filterRating"].forEach((id) => host.querySelector("#" + id).addEventListener("change", () => { page = 1; render(); }));
  host.querySelector("#loadMoreReviews").addEventListener("click", () => { page += 1; render(); });
  host.querySelector("#reviewAdminList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]"); if (!btn) return;
    const id = btn.closest("[data-review-item]").dataset.id;
    if (btn.dataset.action === "toggle-visibility") { const r = DB.getAllReviews({}).find((x) => x.id === id); DB.setReviewVisibility(id, !r.visible); render(); }
    if (btn.dataset.action === "remove-review") { if (confirm("Remove this review?")) { DB.deleteReview(id); toast("Review removed"); render(); } }
  });
  render();
};

/* ---- Admin: Inventory ---- */
PageControllers.adminInventory = function (host, params) {
  let filter = params.get("filter") === "low" ? "low" : "all", page = 1; const PAGE_SIZE = 15;
  $$("[data-filter]", host.querySelector("#inventoryFilters")).forEach((t) => { t.setAttribute("aria-selected", String(t.dataset.filter === filter)); t.tabIndex = t.dataset.filter === filter ? 0 : -1; });
  host.querySelector("#inventoryFilters").addEventListener("click", (e) => { const t = e.target.closest("[data-filter]"); if (!t) return; filter = t.dataset.filter; $$("[data-filter]", host.querySelector("#inventoryFilters")).forEach((x) => { x.setAttribute("aria-selected", String(x === t)); x.tabIndex = x === t ? 0 : -1; }); page = 1; render(); });

  function rows() {
    const out = [];
    DB.getProducts({}).forEach((p) => {
      if (p.hasVariants) p.variants.forEach((v) => out.push({ product: p, variant: v, stock: v.stock, threshold: p.lowStockThreshold, sku: v.sku }));
      else out.push({ product: p, variant: null, stock: p.stock, threshold: p.lowStockThreshold, sku: p.sku });
    });
    return out;
  }
  function render() {
    let list = rows();
    const q = host.querySelector("#inventorySearch").value.trim().toLowerCase();
    if (q) list = list.filter((r) => [r.product.name, r.sku].filter(Boolean).some((f) => f.toLowerCase().includes(q)));
    if (filter === "low") list = list.filter((r) => r.stock > 0 && r.stock <= r.threshold);
    if (filter === "out") list = list.filter((r) => r.stock === 0);
    const tbody = host.querySelector("#inventoryRows"); tbody.innerHTML = ""; tbody.removeAttribute("aria-busy");
    const visible = list.slice(0, page * PAGE_SIZE);
    const tpl = document.getElementById("tpl-inventory-row");
    visible.forEach((r) => {
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-inventory-row]"); root.dataset.id = r.product.id; root.dataset.variantId = r.variant?.variantId || "";
      if (firstImage(r.product)) node.querySelector('[data-field="image"]').src = firstImage(r.product);
      node.querySelector('[data-field="editLink"]').textContent = r.product.name; node.querySelector('[data-field="editLink"]').href = buildHash("/admin/edit-product", { id: r.product.id });
      node.querySelector('[data-field="variant"]').textContent = r.variant ? [r.variant.color, r.variant.size].filter(Boolean).join(" / ") : r.product.brand;
      node.querySelector('[data-field="sku"]').textContent = r.sku || "—";
      node.querySelector('[data-field="stock"]').value = r.stock;
      node.querySelector('[data-field="threshold"]').value = r.threshold;
      const statusEl = node.querySelector('[data-field="status"]');
      statusEl.textContent = r.stock === 0 ? "Out of stock" : r.stock <= r.threshold ? "Low stock" : "In stock";
      statusEl.dataset.status = r.stock === 0 ? "out_of_stock" : r.stock <= r.threshold ? "pending" : "published";
      tbody.appendChild(node);
    });
    host.querySelector("#inventoryEmpty").hidden = list.length !== 0;
    host.querySelector("#loadMoreInventory").hidden = visible.length >= list.length;
  }
  host.querySelector("#inventorySearch").addEventListener("input", debounce(() => { page = 1; render(); }, 200));
  host.querySelector("#inventoryRows").addEventListener("input", (e) => { if (e.target.matches('[data-field="stock"], [data-field="threshold"]')) e.target.closest("[data-inventory-row]").querySelector('[data-action="save-stock"]').disabled = false; });
  host.querySelector("#inventoryRows").addEventListener("click", (e) => {
    const btn = e.target.closest('[data-action="save-stock"]'); if (!btn) return;
    const row = btn.closest("[data-inventory-row]");
    const stock = Number(row.querySelector('[data-field="stock"]').value) || 0;
    DB.updateProductStock(row.dataset.id, row.dataset.variantId || null, stock);
    DB.setLowStockThreshold(row.dataset.id, row.dataset.variantId || null, Number(row.querySelector('[data-field="threshold"]').value) || 0);
    btn.disabled = true; toast("Stock updated", "success"); render();
  });
  render();
};

/* ---- Admin: Categories ---- */
PageControllers.adminCategories = function (host) {
  function render() {
    const tree = DB.getCategoryTree();
    const treeEl = host.querySelector("#categoryTree"); treeEl.innerHTML = ""; treeEl.removeAttribute("aria-busy");
    const tpl = document.getElementById("tpl-category-item"), subTpl = document.getElementById("tpl-subcategory-item");
    tree.forEach((cat) => {
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-category-item]"); root.dataset.id = cat.id;
      if (cat.image) node.querySelector('[data-field="image"]').src = cat.image;
      node.querySelector('[data-field="name"]').textContent = cat.name;
      node.querySelector('[data-field="meta"]').textContent = `${cat.subcategories.length} subcategor${cat.subcategories.length === 1 ? "y" : "ies"}`;
      const statusEl = node.querySelector('[data-field="status"]'); statusEl.textContent = cat.active ? "Active" : "Hidden"; statusEl.dataset.status = cat.active ? "published" : "draft";
      const subsWrap = node.querySelector('[data-field="subcategories"]');
      cat.subcategories.forEach((sub) => {
        const subNode = subTpl.content.cloneNode(true);
        const subRoot = subNode.querySelector("[data-subcategory-item]"); subRoot.dataset.id = sub.id;
        subNode.querySelector('[data-field="name"]').textContent = sub.name;
        subNode.querySelector('[data-field="meta"]').textContent = DB.getProducts({ subcategoryId: sub.id }).length + " products";
        const sStatus = subNode.querySelector('[data-field="status"]'); sStatus.textContent = sub.active ? "Active" : "Hidden"; sStatus.dataset.status = sub.active ? "published" : "draft";
        subsWrap.appendChild(subNode);
      });
      node.querySelector('[data-action="add-subcategory"]').addEventListener("click", () => openCategoryDialog(host, { parentId: cat.id }, render));
      node.querySelector('[data-action="edit-category"]').addEventListener("click", () => openCategoryDialog(host, cat, render));
      node.querySelector('[data-action="delete-category"]').addEventListener("click", () => { if (confirm(`Delete "${cat.name}" and its subcategories?`)) { DB.deleteCategory(cat.id); render(); } });
      treeEl.appendChild(node);
    });
    treeEl.addEventListener("click", (e) => {
      const editSub = e.target.closest('[data-action="edit-subcategory"]');
      const delSub = e.target.closest('[data-action="delete-subcategory"]');
      if (editSub) { const id = editSub.closest("[data-subcategory-item]").dataset.id; openCategoryDialog(host, DB.getCategoryById(id), render); }
      if (delSub) { const id = delSub.closest("[data-subcategory-item]").dataset.id; if (confirm("Delete this subcategory?")) { DB.deleteCategory(id); render(); } }
    });
    host.querySelector("#categoriesEmpty").hidden = tree.length !== 0;
  }
  host.querySelector("#addCategoryBtn")?.addEventListener("click", () => openCategoryDialog(host, {}, render));
  host.querySelector("#addFirstCategoryBtn")?.addEventListener("click", () => openCategoryDialog(host, {}, render));
  render();
};

function openCategoryDialog(host, cat, onSaved) {
  const dlg = host.querySelector("#categoryDialog");
  const form = dlg.querySelector("#categoryForm"); form.reset();
  dlg.querySelector("#categoryFormError").hidden = true;
  const isSub = !!cat.parentId || (cat.parentId === undefined && cat.id && DB.getCategoryById(cat.id)?.parentId);
  const parentField = dlg.querySelector("#parentField"), parentSelect = dlg.querySelector("#categoryParent");
  const topCats = DB.getCategories().filter((c) => !c.parentId && c.id !== cat.id);
  parentSelect.innerHTML = '<option value="">Select parent category</option>' + topCats.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
  const willBeSub = !!cat.parentId || (cat.id && DB.getCategoryById(cat.id)?.parentId);
  parentField.hidden = !willBeSub;
  dlg.querySelector("#categoryDialogTitle").textContent = cat.id ? "Edit " + (willBeSub ? "subcategory" : "category") : willBeSub ? "Add subcategory" : "Add category";
  dlg.querySelector("#categoryId").value = cat.id || "";
  dlg.querySelector("#categoryFeaturedField").hidden = willBeSub;
  if (cat.id) {
    dlg.querySelector("#categoryName").value = cat.name || "";
    dlg.querySelector("#categorySlug").value = cat.slug || "";
    dlg.querySelector("#categoryDescription").value = cat.description || "";
    dlg.querySelector("#categorySort").value = cat.sortOrder || 0;
    dlg.querySelector("#categoryActive").checked = cat.active !== false;
    dlg.querySelector("#categoryFeatured").checked = !!cat.featured;
    if (cat.parentId) parentSelect.value = cat.parentId;
    if (cat.image) dlg.querySelector("#categoryImagePreview").src = cat.image;
  } else if (cat.parentId) parentSelect.value = cat.parentId;

  let newImage = cat.image || "";
  dlg.querySelector("#categoryImage").onchange = async (e) => { const file = e.target.files[0]; if (file) { newImage = await resizeImage(file, 480, "site/categories"); dlg.querySelector("#categoryImagePreview").src = newImage; } };

  form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = fd.get("name").trim();
    if (!name) { dlg.querySelector("#categoryFormError").textContent = "Please enter a name."; dlg.querySelector("#categoryFormError").hidden = false; return; }
    if (!parentField.hidden && !fd.get("parentId")) { dlg.querySelector("#categoryFormError").textContent = "Please choose a parent category."; dlg.querySelector("#categoryFormError").hidden = false; return; }
    DB.saveCategory({
      id: cat.id, name, slug: fd.get("slug").trim() || slugify(name), description: fd.get("description").trim(),
      image: newImage, sortOrder: Number(fd.get("sortOrder")) || 0, active: fd.get("active") === "on",
      featured: fd.get("featured") === "on", parentId: parentField.hidden ? (cat.parentId || null) : fd.get("parentId"),
    });
    closeDialog(dlg); toast("Category saved", "success"); onSaved?.();
  };
  openDialog(dlg);
}

/* ---- Admin: Homepage ---- */
// What the owner controls here: the opening images / videos, the three editions, the featured stories and the order / titles of the sections.
// Everything is kept in settings/store -> homepage = { hero:[], promo:[], editions:[3 slots], sections:{key:{title,enabled,order}} }.
PageControllers.adminHomepage = function (host) {
  const stored = DB.getSettings().homepage || {};
  // work on a copy, so nothing is half-changed until it is saved
  const homepage = {
    hero: Array.isArray(stored.hero) ? stored.hero.map((b) => ({ ...b })) : [],
    promo: Array.isArray(stored.promo) ? stored.promo.map((b) => ({ ...b })) : [],
    editions: Array.isArray(stored.editions) ? stored.editions.map((e) => ({ ...(e || {}) })) : [],
    sections: stored.sections && typeof stored.sections === "object" ? { ...stored.sections } : {},
  };
  const LISTS = { hero: ["heroBannerList", "heroBannersEmpty"], promo: ["promoBannerList", "promoBannersEmpty"] };
  const save = () => DB.saveSettings({ homepage: { hero: homepage.hero, promo: homepage.promo, editions: homepage.editions, sections: homepage.sections } });
  const THUMB = (host.querySelector("#tpl-banner-item")?.content.querySelector('[data-field="image"]')?.getAttribute("src")) || "";

  function renderBanners(placement) {
    const [listId, emptyId] = LISTS[placement];
    const list = host.querySelector("#" + listId); list.innerHTML = ""; list.removeAttribute("aria-busy");
    const banners = homepage[placement];
    const tpl = host.querySelector("#tpl-banner-item");
    banners.forEach((b, i) => {
      const node = tpl.content.cloneNode(true);
      const root = node.querySelector("[data-banner-item]"); root.dataset.id = b.id;
      const img = node.querySelector('[data-field="image"]');
      if (b.image) img.src = b.image; else img.src = THUMB;
      const isVideo = b.mediaType === "video" && b.video;
      node.querySelector('[data-field="kind"]').hidden = !isVideo;
      node.querySelector('[data-field="title"]').textContent = b.title || (isVideo ? "Video" : "Image");
      node.querySelector('[data-field="subtitle"]').textContent = b.subtitle || "";
      node.querySelector('[data-field="link"]').textContent = b.buttonText ? `${b.buttonText} → ${b.buttonUrl || "#/products"}` : "";
      const on = node.querySelector('[data-field="enabled"]'); on.checked = b.enabled !== false;
      on.addEventListener("change", () => { b.enabled = on.checked; save(); });
      node.querySelector('[data-action="move-up"]').addEventListener("click", () => { if (i > 0) { [banners[i - 1], banners[i]] = [banners[i], banners[i - 1]]; save(); renderBanners(placement); } });
      node.querySelector('[data-action="move-down"]').addEventListener("click", () => { if (i < banners.length - 1) { [banners[i + 1], banners[i]] = [banners[i], banners[i + 1]]; save(); renderBanners(placement); } });
      node.querySelector('[data-action="edit-banner"]').addEventListener("click", () => openBannerDialog(host, placement, b, onBannerSaved(placement)));
      node.querySelector('[data-action="delete-banner"]').addEventListener("click", () => {
        if (!confirm("Delete this? It will disappear from your homepage.")) return;
        homepage[placement] = banners.filter((x) => x !== b); save(); renderBanners(placement);
      });
      list.appendChild(node);
    });
    host.querySelector("#" + emptyId).hidden = banners.length !== 0;
  }
  // a banner dialog edits one banner and hands it back; the list is saved straight away (same as the switches and arrows)
  const onBannerSaved = (placement) => (data, isNew) => {
    if (isNew) homepage[placement].push(data);
    else { const at = homepage[placement].findIndex((x) => x.id === data.id); if (at >= 0) homepage[placement][at] = data; }
    save(); renderBanners(placement);
  };
  renderBanners("hero"); renderBanners("promo");
  host.querySelectorAll("[data-add-banner]").forEach((btn) => btn.addEventListener("click", () => {
    const placement = btn.dataset.addBanner;
    openBannerDialog(host, placement, null, onBannerSaved(placement), btn.dataset.media === "video" ? "video" : "image");
  }));

  // ---- the three editions ----
  const editionItems = Array.from(host.querySelectorAll("#editionAdminList [data-edition-slot]"));
  const products = DB.getAllProducts().slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  editionItems.forEach((item) => {
    const slot = Number(item.dataset.editionSlot), saved = homepage.editions[slot] || {};
    const sel = item.querySelector('[data-field="productId"]');
    sel.innerHTML = "";
    sel.appendChild(new Option("Choose a product…", ""));
    products.forEach((p) => sel.appendChild(new Option(p.name + (p.status !== "published" ? " (not published, hidden)" : ""), p.id)));
    if (saved.productId && !products.some((p) => p.id === saved.productId)) sel.appendChild(new Option("(a product that no longer exists)", saved.productId));
    sel.value = saved.productId || "";
    item.querySelector('[data-field="name"]').value = saved.name || "";
    item.querySelector('[data-field="badge"]').value = saved.badge || "";
    item.querySelector('[data-field="spec"]').value = saved.spec || "";
    // choosing a product for the first time fills the name from the product, so the card is never nameless
    sel.addEventListener("change", () => {
      const nameEl = item.querySelector('[data-field="name"]'), p = products.find((x) => x.id === sel.value);
      if (p && !nameEl.value.trim()) nameEl.value = p.name;
    });
  });
  const readEditions = () => editionItems.map((item) => {
    const get = (f) => String(item.querySelector(`[data-field="${f}"]`).value || "").trim();
    return { productId: get("productId"), name: get("name"), badge: get("badge"), spec: get("spec") };
  });

  // ---- sections: order, title, on/off ----
  const sectionList = host.querySelector("#sectionList");
  const sectionItems = () => Array.from(sectionList.querySelectorAll(":scope > .section-list__item"));
  // put the list in the saved order first, then fill in the saved titles / switches
  sectionItems().map((item, i) => { const c = homepage.sections[item.dataset.sectionKey]; return { item, i, rank: c && Number.isFinite(Number(c.order)) ? Number(c.order) : i }; })
    .sort((a, b) => a.rank - b.rank || a.i - b.i).forEach(({ item }) => sectionList.appendChild(item));
  sectionItems().forEach((item) => {
    const c = homepage.sections[item.dataset.sectionKey]; if (!c) return;
    const title = item.querySelector('[data-field="title"]');
    if (c.title) title.value = c.title;
    item.querySelector('[data-field="enabled"]').checked = c.enabled !== false;
  });
  sectionList.addEventListener("click", (e) => {
    const item = e.target.closest(".section-list__item"); if (!item) return;
    if (e.target.closest('[data-action="move-up"]')) { const prev = item.previousElementSibling; if (prev) sectionList.insertBefore(item, prev); }
    if (e.target.closest('[data-action="move-down"]')) { const next = item.nextElementSibling; if (next) sectionList.insertBefore(next, item); }
  });

  host.querySelector("#saveHomepageBtn")?.addEventListener("click", () => {
    const sections = {};
    sectionItems().forEach((item, i) => {
      sections[item.dataset.sectionKey] = { title: item.querySelector('[data-field="title"]').value.trim(), enabled: item.querySelector('[data-field="enabled"]').checked, order: i };
    });
    homepage.sections = sections;
    homepage.editions = readEditions();
    save();
    toast("Homepage saved", "success");
  });
};

// Add / edit one banner. `mode` ("image" | "video") only matters for a new hero banner.
function openBannerDialog(host, placement, banner, onSaved, mode) {
  const dlg = host.querySelector("#bannerDialog");
  const form = dlg.querySelector("#bannerForm"); form.reset();
  const $in = (id) => dlg.querySelector("#" + id);
  const errorEl = $in("bannerFormError"), saveBtn = $in("saveBannerBtn");
  const isHero = placement === "hero";
  errorEl.hidden = true;
  $in("bannerDialogTitle").textContent = banner ? (isHero ? "Edit opening banner" : "Edit story") : (isHero ? (mode === "video" ? "Add a video" : "Add an image") : "Add a story");
  $in("bannerPlacement").value = placement;
  dlg.querySelectorAll("[data-hero-only]").forEach((el) => { el.hidden = !isHero; });

  const preview = $in("bannerImagePreview"), blank = preview.getAttribute("src");
  const videoField = $in("bannerVideoField"), videoPreview = $in("bannerVideoPreview"), videoFile = $in("bannerVideo");
  const progWrap = $in("bannerVideoProgressWrap"), progBar = $in("bannerVideoProgress"), progText = $in("bannerVideoProgressText");
  let image = banner?.image || "", videoUrl = banner?.video || "", uploading = null, token = 0;   // token: a late result of an earlier choice is ignored

  const startType = banner ? (banner.mediaType === "video" ? "video" : "image") : (isHero && mode === "video" ? "video" : "image");
  dlg.querySelectorAll('input[name="mediaType"]').forEach((r) => { r.checked = r.value === startType; });
  const typeNow = () => (isHero && dlg.querySelector('input[name="mediaType"]:checked')?.value === "video" ? "video" : "image");

  function drawType() {
    const video = typeNow() === "video";
    videoField.hidden = !video;
    $in("bannerImageLabel").textContent = video ? "Cover picture (optional)" : (isHero ? "Banner image" : "Story image");
    $in("bannerImageHint").textContent = video
      ? "Shown while the video loads, and for people who have switched movement off. Leave it empty and one is taken from the video."
      : (banner ? "Choose a new file to replace the current image. A wide, high-quality picture works best." : "A wide, high-quality picture works best.");
  }
  dlg.querySelectorAll('input[name="mediaType"]').forEach((r) => { r.onchange = drawType; });

  // fill the form
  $in("bannerId").value = banner?.id || "";
  $in("bannerAlt").value = banner?.alt || "";
  $in("bannerTitle").value = banner?.title || "";
  $in("bannerSubtitle").value = banner?.subtitle || "";
  $in("bannerButtonText").value = banner?.buttonText || "";
  $in("bannerButtonUrl").value = banner?.buttonUrl || "";
  $in("bannerTone").value = banner?.tone === "dark" ? "dark" : "light";
  $in("bannerFocus").value = banner?.focus === "top" || banner?.focus === "bottom" ? banner.focus : "center";
  $in("bannerEnabled").checked = banner ? banner.enabled !== false : true;
  $in("bannerVideoUrl").value = banner?.video || "";
  preview.src = image || blank;
  videoFile.value = ""; $in("bannerImage").value = "";
  const showVideo = (url) => { if (url) { videoPreview.src = url; videoPreview.hidden = false; } else { videoPreview.removeAttribute("src"); videoPreview.hidden = true; videoPreview.load?.(); } };
  showVideo(videoUrl);
  const progress = (pct, label) => { progWrap.hidden = pct === null; if (pct === null) return; progBar.style.width = pct + "%"; progBar.setAttribute("aria-valuenow", String(Math.round(pct))); progText.textContent = label || Math.round(pct) + "%"; };
  progress(null);
  drawType();

  const fail = (msg) => { errorEl.textContent = msg; errorEl.hidden = false; errorEl.scrollIntoView?.({ block: "nearest" }); };
  const busy = (on) => { saveBtn.disabled = on; saveBtn.textContent = on ? "Please wait…" : "Save"; };

  // ---- picture ----
  $in("bannerImage").onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    errorEl.hidden = true; const mine = ++token; busy(true);
    try { const url = await uploadImage(file, "site/banners", 1600, 0.82); if (mine === token) { image = url; preview.src = url; } }
    catch (err) { if (mine === token) fail(err.message || "That picture couldn’t be used."); }
    finally { if (mine === token) busy(false); }
  };

  // ---- video: upload with a progress bar (a cover picture is taken from its first moments) ----
  const MAX_MB = 25;
  async function grabPoster(file) {
    const url = URL.createObjectURL(file);
    try {
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
      await new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error("timeout")), 6000);
        v.onloadeddata = () => { try { v.currentTime = Math.min(0.5, (v.duration || 1) / 4); } catch { /* seek not allowed: use the first frame */ } };
        v.onseeked = () => { clearTimeout(t); resolve(); };
        v.onerror = () => { clearTimeout(t); reject(new Error("unreadable")); };
      });
      const w = Math.min(1280, v.videoWidth || 1280), h = Math.max(1, Math.round(w * ((v.videoHeight || 720) / (v.videoWidth || 1280))));
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
      canvas.getContext("2d").drawImage(v, 0, 0, w, h);
      const blob = await canvasToBlob(canvas, "image/jpeg", 0.82);
      await loadStorage();
      const r = storageRef(fbStorage, `site/banners/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_cover.jpg`);
      await uploadBytes(r, blob, { contentType: "image/jpeg", cacheControl: "public,max-age=31536000" });
      return await getDownloadURL(r);
    } finally { URL.revokeObjectURL(url); }
  }
  videoFile.onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    errorEl.hidden = true;
    if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) { videoFile.value = ""; return fail("Please choose an MP4, WebM or MOV video."); }
    if (file.size > MAX_MB * 1024 * 1024) { videoFile.value = ""; return fail(`That video is ${(file.size / 1048576).toFixed(0)} MB. Please keep it under ${MAX_MB} MB (a 5–15 second clip is plenty).`); }
    const mine = ++token; busy(true); progress(0, "Starting…");
    try {
      await loadStorage();
      const ext = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
      const r = storageRef(fbStorage, `site/banners/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`);
      const task = uploadBytesResumable(r, file, { contentType: file.type, cacheControl: "public,max-age=31536000" });
      uploading = task;
      await new Promise((resolve, reject) => {
        task.on("state_changed",
          (snap) => { if (mine === token) { const pct = snap.totalBytes ? (snap.bytesTransferred / snap.totalBytes) * 100 : 0; progress(Math.min(99, pct), Math.round(pct) + "%"); } },
          reject, resolve);
      });
      const url = await getDownloadURL(r);
      if (mine !== token) return;
      videoUrl = url; $in("bannerVideoUrl").value = url; showVideo(url);
      progress(100, "Uploaded");
      if (!image) {   // a cover picture, so the opening is never blank while the film loads
        try { const poster = await grabPoster(file); if (mine === token && !image) { image = poster; preview.src = poster; } } catch { /* the video still works without a cover */ }
      }
    } catch (err) {
      if (mine === token) { progress(null); videoFile.value = ""; fail(friendlyStorageError(err) || (err && err.message) || "The video couldn’t be uploaded. Please try again."); }
    } finally { uploading = null; if (mine === token) busy(false); }
  };
  // pasting a link instead of uploading: show it so it can be checked
  $in("bannerVideoUrl").onchange = () => { const v = $in("bannerVideoUrl").value.trim(); videoUrl = /^https?:\/\//i.test(v) ? v : ""; showVideo(videoUrl); };

  form.onsubmit = (e) => {
    e.preventDefault();
    if (uploading) { fail("Please wait, the video is still uploading."); return; }
    const fd = new FormData(form), text = (n) => String(fd.get(n) || "").trim();
    const type = typeNow();
    const pasted = text("videoUrl");
    const video = type === "video" ? (pasted || videoUrl) : "";
    if (type === "video" && !/^https?:\/\//i.test(video)) return fail("Choose a video file, or paste a link that starts with https://");
    if (type === "image" && !image && isHero && !text("title") && !text("subtitle")) return fail("Add a picture, or at least a headline.");
    if (!isHero && !image) return fail("Please add a picture for this story.");
    const buttonUrl = text("buttonUrl");
    if (buttonUrl && !/^(#\/|https?:\/\/|tel:|mailto:)/i.test(buttonUrl)) return fail("The button link should start with #/ (a page of your store), or https:// (another website).");
    const data = {
      id: banner?.id || genId("banner"), image, alt: text("alt"), title: text("title"), subtitle: text("subtitle"),
      buttonText: text("buttonText"), buttonUrl, enabled: $in("bannerEnabled").checked,
    };
    if (isHero) {
      data.mediaType = type; data.video = video;
      data.tone = $in("bannerTone").value === "dark" ? "dark" : "light";
      data.focus = ["top", "bottom"].includes($in("bannerFocus").value) ? $in("bannerFocus").value : "center";
    }
    closeDialog(dlg); toast("Saved. It is live on your homepage.", "success");
    onSaved?.(data, !banner);
  };
  // closing the box in the middle of an upload cancels it
  dlg.addEventListener("close", () => { if (uploading) { try { uploading.cancel(); } catch { /* already done */ } uploading = null; } token += 1; }, { once: true });
  openDialog(dlg);
}

/* ---- Admin: Settings ---- */
PageControllers.adminSettings = function (host) {
  const settings = DB.getSettings();
  const form = host.querySelector("#settingsForm");
  const setVal = (id, val) => { const el = host.querySelector("#" + id); if (el) el.value = val ?? ""; };
  setVal("setStoreName", settings.storeName); setVal("setSupportEmail", settings.supportEmail); setVal("setSupportPhone", settings.supportPhone);
  setVal("setSupportWhatsapp", settings.supportWhatsapp); setVal("setStoreAddress", settings.storeAddress);
  setVal("setAnnouncement", settings.announcementText); setVal("setAnnouncementLink", settings.announcementLink);
  setVal("setDeliveryMin", settings.deliveryDaysMin); setVal("setDeliveryMax", settings.deliveryDaysMax);
  setVal("setShippingCharge", settings.defaultShippingCharge); setVal("setFreeShippingThreshold", settings.freeShippingThreshold);
  host.querySelector("#setTaxEnabled").checked = !!settings.taxEnabled;
  setVal("setGstin", settings.gstin); setVal("setTaxLabel", settings.taxLabel); setVal("setTaxRate", settings.taxRate);
  setVal("policyShipping", settings.policyShipping); setVal("policyReturns", settings.policyReturns); setVal("policyPrivacy", settings.policyPrivacy); setVal("policyTerms", settings.policyTerms);
  setVal("setPrepaidDiscount", settings.prepaidDiscount > 0 ? settings.prepaidDiscount : ""); host.querySelector("#setPrepaidPriority").checked = settings.prepaidPriority !== false;
  setVal("setCareText", settings.careInstructions); setVal("setPackagingText", settings.packagingNote); setVal("setSizeGuide", settings.sizeGuide);

  function updateTaxFields() { const on = host.querySelector("#setTaxEnabled").checked; ["setGstin", "setTaxLabel", "setTaxRate"].forEach((id) => (host.querySelector("#" + id).disabled = !on)); }
  host.querySelector("#setTaxEnabled").addEventListener("change", updateTaxFields); updateTaxFields();
  {
    const badge = host.querySelector("#payuStatusBadge");
    const show = (text, status) => { badge.textContent = text; badge.dataset.status = status; badge.style.whiteSpace = "normal"; badge.style.textAlign = "left"; };   // long messages must wrap on a phone
    fetch("/api").then(async (r) => {
      if (r.status === 404) return show("Server file missing: /api not found. Upload api/index.js and package.json to GitHub, then redeploy.", "failed");
      if (!r.ok) return show("The server file crashed (error " + r.status + "). Open your hosting dashboard → Logs to see why.", "failed");
      let s; try { s = await r.json(); } catch { return show("/api answered, but not with the expected data. Check that api/index.js is the one-line file.", "failed"); }
      const problems = [];
      if (!s.hasKey) problems.push("PAYU_CLIENT_ID missing in your hosting settings");
      if (!s.hasSecret) problems.push("PAYU_CLIENT_SECRET missing in your hosting settings");
      if (s.adminPackage === false) problems.push("firebase-admin not installed (upload package.json)");
      else if (s.firebaseKey === "missing") problems.push("FIREBASE_SERVICE_ACCOUNT missing in your hosting settings");
      else if (s.firebaseKey === "invalid") problems.push("FIREBASE_SERVICE_ACCOUNT is not valid JSON (paste the whole key file)");
      if (s.firebaseAccess === "failed") problems.push("the server key can't use the database (" + (s.firebaseError || "unknown error") + "). Generate a new key in Firebase and paste it again");
      if (s.firebaseKey === "ok" && s.firebaseProject && FB_CONFIG && FB_CONFIG.projectId && s.firebaseProject !== FB_CONFIG.projectId) problems.push(`the server key is for Firebase project "${s.firebaseProject}" but this website uses "${FB_CONFIG.projectId}". Use the key of the same project`);
      if (problems.length) return show("Not ready: " + problems.join(" · ") + ". After fixing, Redeploy.", "failed");
      show(`Connected (${s.mode === "live" ? "live" : "test mode"}) · Firebase server key OK`, "confirmed");
    }).catch(() => show("Couldn't reach the server. Check your internet and refresh.", "pending"));
  }

  // ---- notifications for the owner: a new order or a customer message reaches this phone / computer ----
  let stopPush = () => {};
  {
    const status = host.querySelector("#adminPushStatus"), on = host.querySelector("#adminPushEnable"), test = host.querySelector("#adminPushTest"), off = host.querySelector("#adminPushDisable");
    const WORDS = {
      on: "On for this device. You are told about every new order and customer message, even when this page is closed.",
      off: "Off for this device. Turn it on to get a notification here for every new order and every customer message.",
      install: "On iPhone and iPad, first add this website to your Home Screen (Share, then Add to Home Screen), open it from there, and turn this on.",
      blocked: "Notifications are blocked for this website. Allow them in your browser’s site settings, then come back here.",
      unsupported: "This browser can’t show website notifications. Try Chrome on Android or on a computer.",
      elsewhere: "Notifications are sent from sayat.store, not from this address. Open sayat.store, log in as owner, and turn them on there.",
      "signed-out": "Log in to turn notifications on.",
    };
    const mainLink = host.querySelector("#adminPushMain");
    const draw = () => { const st = Push.state(); status.dataset.state = st; status.textContent = WORDS[st] || ""; on.hidden = st !== "off"; test.hidden = st !== "on"; off.hidden = st !== "on"; if (mainLink) { mainLink.hidden = st !== "elsewhere"; mainLink.href = Push.mainUrl(); } };
    const run = async (btn, work, done) => {
      btn.disabled = true;
      try { await work(); if (done) toast(done, "success"); }
      catch (err) { toast(err.message || "Something went wrong. Please try again.", "error", 7000); }
      btn.disabled = false; draw();
    };
    on.addEventListener("click", () => run(on, () => Push.enable(), "Notifications are on for this device"));
    const result = host.querySelector("#adminPushResult");
    test.addEventListener("click", async () => {
      test.disabled = true; if (result) result.hidden = true;
      try {
        const r = Push.testResult(await Inbox.sendTest());
        if (result) { result.textContent = r.text; result.dataset.tone = r.ok ? "ok" : "bad"; result.hidden = false; }
        toast(r.ok ? "Test sent" : "The test did not reach this device", r.ok ? "success" : "error", 5000);
      } catch (err) { toast(err.message || "Something went wrong. Please try again.", "error", 7000); }
      test.disabled = false; draw();
    });
    off.addEventListener("click", () => run(off, () => Push.disable(), "Notifications are off for this device"));
    document.addEventListener("push:change", draw); draw();
    stopPush = () => document.removeEventListener("push:change", draw);
  }

  // ---- Website version: which copy of each file is online (a file that was not uploaded shows as "old") ----
  {
    const list = host.querySelector("#buildList"), again = host.querySelector("#buildRecheck");
    if (list) {
      const draw = (rows) => {
        list.innerHTML = rows.map((r) => {
          const ok = r.got === BuildCheck.want, state = ok ? "OK" : r.got ? `old (${r.got})` : "not found";
          return `<li class="build-row" data-ok="${ok}"><span class="build-row__name">${escapeHtml(r.name)}</span><strong class="build-row__state">${escapeHtml(state)}</strong>${ok || !r.fix ? "" : `<small class="build-row__fix">${escapeHtml(r.fix)}</small>`}</li>`;
        }).join("");
      };
      const check = async () => {
        if (again) again.disabled = true;
        list.innerHTML = '<li class="build-row">Checking…</li>';
        try { draw(await BuildCheck.full()); } catch { list.innerHTML = '<li class="build-row">Could not check just now. Refresh the page and try again.</li>'; }
        if (again) again.disabled = false;
      };
      if (again) again.addEventListener("click", check);
      check();
    }
  }

  host.querySelector("#setLogo").addEventListener("change", async (e) => { const file = e.target.files[0]; if (file) { const url = await resizeImage(file, 240, "site/logo"); host.querySelector("#logoPreview").src = url; host.dataset.newLogo = url; } });

  const adminList = host.querySelector("#adminList");
  function renderAdminList() {
    const admins = DB.getAdmins();
    adminList.innerHTML = ""; adminList.removeAttribute("aria-busy");
    const tpl = document.getElementById("tpl-admin-user");
    admins.forEach((u) => {
      const node = tpl.content.cloneNode(true);
      node.querySelector('[data-field="email"]').textContent = u.email;
      node.querySelector('[data-field="role"]').textContent = "Admin";
      const removeBtn = node.querySelector('[data-action="remove-admin"]');
      if (u.uid === Auth.currentUser()?.uid) removeBtn.hidden = true;
      else removeBtn.addEventListener("click", () => { if (confirm(`Remove admin access for ${u.email}?`)) { DB.setAdmin(u.uid, u.email, false); renderAdminList(); } });
      adminList.appendChild(node);
    });
  }
  renderAdminList();
  host.querySelector("#inviteAdminBtn").addEventListener("click", () => openDialog(host.querySelector("#inviteAdminDialog")));
  host.querySelector("#inviteAdminForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = host.querySelector("#inviteAdminEmail").value.trim();
    const user = DB.findUserByEmail(email);
    const errorEl = host.querySelector("#inviteAdminError");
    if (!user) { errorEl.textContent = "No account found with that email. They need to sign up first."; errorEl.hidden = false; return; }
    DB.setAdmin(user.uid, user.email, true);
    closeDialog(host.querySelector("#inviteAdminDialog"));
    toast("Admin access granted", "success");
    renderAdminList();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    // Read straight from the fields: FormData skips disabled ones (GST fields are disabled while tax is off) and that used to crash the save.
    const get = (name) => { const el = form.elements[name]; return el ? String(el.value ?? "").trim() : ""; };
    const num = (name, fallback = 0) => Number(get(name)) || fallback;
    DB.saveSettings({
      storeName: get("storeName") || STORE_NAME, logo: host.dataset.newLogo || settings.logo || "",
      supportEmail: get("supportEmail"), supportPhone: get("supportPhone"), supportWhatsapp: get("supportWhatsapp"),
      announcementText: get("announcementText"), announcementLink: get("announcementLink"),
      storeAddress: get("storeAddress"), deliveryDaysMin: num("deliveryDaysMin", 3), deliveryDaysMax: num("deliveryDaysMax", 7),
      defaultShippingCharge: num("defaultShippingCharge"), freeShippingThreshold: num("freeShippingThreshold"),
      taxEnabled: host.querySelector("#setTaxEnabled").checked, gstin: get("gstin"), taxLabel: get("taxLabel") || "GST", taxRate: num("taxRate"),
      policyShipping: get("policyShipping"), policyReturns: get("policyReturns"), policyPrivacy: get("policyPrivacy"), policyTerms: get("policyTerms"),
      prepaidDiscount: Math.min(10000, Math.max(0, Math.round(num("prepaidDiscount")))), prepaidPriority: host.querySelector("#setPrepaidPriority").checked,
      careInstructions: get("careInstructions"), packagingNote: get("packagingNote"), sizeGuide: get("sizeGuide"),
    });
    applyStoreName();
    const guide = get("sizeGuide");
    if (guide && !parseSizeGuide(guide).some((r) => r.height || r.weight)) toast("Settings saved. But the size guide has no height or weight ranges, so “Find your fit” stays hidden. Write each line like: M | 40 | 28 | 168-175 | 65-75", "default", 9000);
    else toast("Settings saved", "success");
    const notice = host.querySelector("#settingsSavedNotice");   // keep the element: the owner may have moved to another page when the timer fires
    notice.hidden = false;
    setTimeout(() => { notice.hidden = true; }, 3000);
  });
  return () => stopPush();
};

/* ==========================================================================
   12. BOOTSTRAP
   ========================================================================== */
async function boot() {
  wireDialogDismiss(document);
  wireHeaderSearch();
  wireAccountMenu();
  wireAdminEntry();
  wireAdminChrome();
  wireGlobalActions();
  updateHeaderBadges();
  ["gesturestart", "gesturechange", "gestureend"].forEach((t) => document.addEventListener(t, (e) => e.preventDefault()));
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  const yearEl = $("#footerYear"); if (yearEl) yearEl.textContent = new Date().getFullYear();

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { $$("dialog[open]").forEach(closeDialog); }
  });

  Push.wirePrompt(); Push.listen();
  Auth.onChange((user) => {
    updateAccountMenu(); updateHeaderBadges();
    if (user) { Push.sync(); Push.offerSoon(); } else Push.hidePrompt();
  });

  // ---- 1. The first screen ----
  // index.html already shows a designed skeleton (see #app). If this device has a saved copy of the shop from an earlier visit,
  // the real page is drawn from it straight away; otherwise the skeleton stays until the live data arrives.
  const fromCache = hydrateFromCache();
  if (fromCache) { applyStoreName(); populateCategoryNav(); }
  updateAccountMenu(); updateHeaderBadges();

  const here = parseHash();
  const hereRoute = ROUTES[here.path] || ROUTES["/"];
  const hereTpl = document.getElementById(hereRoute.tpl);
  // These pages need to know who is signed in before they can be drawn right (admin, account pages, product page's review button, login).
  const waitsForAuth = hereRoute.mode === "admin" || hereTpl.dataset.requiresAuth === "true" || ["page-product", "page-login", "page-register"].includes(hereRoute.tpl);
  // These pages use no Firebase call while drawing, so they can be drawn from the saved copy before Firebase has even loaded.
  const drawableFromCache = fromCache && ["page-home", "page-products", "page-category", "page-search", "page-cart", "page-help"].includes(hereRoute.tpl);

  const endBooting = () => { document.body.removeAttribute("data-booting"); document.documentElement.setAttribute("data-ready", ""); };
  const drawFirstScreen = () => {
    try { navigate(); }
    catch (err) { console.error(err); $("#app").innerHTML = '<div class="container" style="padding:4rem 0;text-align:center"><p>Something went wrong while opening this page. Please refresh.</p></div>'; }
    endBooting();
  };

  // After the first screen came from the saved copy, a quiet redraw is allowed once, only if the live data really differs
  // and only while the visitor hasn't touched anything yet (so nothing they're doing is ever interrupted).
  let drawnSignature = null, drawnHash = "", touched = false;
  ["pointerdown", "keydown", "touchstart", "wheel"].forEach((t) => window.addEventListener(t, () => { touched = true; }, { once: true, passive: true }));
  if (drawableFromCache) { drawFirstScreen(); drawnSignature = publicSignature(); drawnHash = location.hash; }

  // ---- 2. Keep everything fresh while the admin edits things in real time ----
  let refreshTimer, cacheDirty = false;
  const refresh = () => {
    Cart.prune(); Wishlist.prune();
    if (Auth.currentUser() && Auth.currentUser().isAdmin) DB.syncCouponHints();
    applyStoreName(); populateCategoryNav(); updateAccountMenu(); updateHeaderBadges();
    if (cacheDirty) { cacheDirty = false; saveBootCache(); }
    if (touched || location.hash !== drawnHash) drawnSignature = null;
    if (drawnSignature !== null) {
      const now = publicSignature();
      if (now !== drawnSignature) { drawnSignature = now; navigate({ keepScroll: true }); }
    }
  };
  document.addEventListener("db:change", (e) => {
    const key = e.detail && e.detail.key;
    if (key === "settings" || key === "categories" || key === "products") cacheDirty = true;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refresh, 150);
  });

  // ---- 3. Connect to Firebase (its download has been running since the page opened) ----
  const live = await Backend.start();
  const timeout = (ms) => new Promise((resolve) => setTimeout(() => resolve(false), ms));
  const offlineBanner = $("#appOffline");
  if (!live) {
    // Firebase couldn't start (the banner says why): show what we have.
    document.documentElement.setAttribute("data-brand", "ready");
    if (!drawableFromCache) drawFirstScreen();
    return;
  }
  if (!drawableFromCache) {
    // Wait only for what this page needs: the shop data, plus the sign-in check for pages that depend on it.
    const ok = await Promise.race([waitsForAuth ? Promise.all([live.publicData, live.auth]) : live.publicData, timeout(15000)]);
    if (!ok && offlineBanner) offlineBanner.hidden = false;
    cacheDirty = true; refresh();
    drawFirstScreen();
  } else {
    const ok = await Promise.race([live.publicData, timeout(15000)]);
    if (!ok && offlineBanner) offlineBanner.hidden = false;
    cacheDirty = true; refresh();
  }
  // The sign-in check may still be running for a page that didn't need it: once done, the header/menus are refreshed by Auth.onChange.
  await Promise.race([live.auth, timeout(15000)]);
  refresh();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

}
