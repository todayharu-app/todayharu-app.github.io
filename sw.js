// 오늘 하루 - 오프라인에서도 열리도록 화면 파일을 보관합니다. 기록 자체는 휴대폰 저장소(IndexedDB)에 있습니다.
const C = "haru-journal-20261222-v0800";
const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./privacy.html",
  "./icon-192.png",
  "./icon-512.png",
  "./schema.js",
  "./validation.js",
  "./ledger.js",
  "./storage.js",
  "./backup.js",
  "./startup.js",
  "./app.js",
  "./theme.js",
  "./journal.css",
  "./base.css",
  "./assets/winter.webp",
  "./assets/PretendardVariable.woff2",
  "./apple-touch-icon.png",
  "./maskable-512.png",
];
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(C)
      .then((c) => c.addAll(CORE.map(path => new Request(path, {cache:"reload"}))))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) =>
        Promise.all(ks.filter((k) => k.startsWith("haru-journal-") && k !== C).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const q = e.request;
  if (q.method !== "GET") return;
  const u = new URL(q.url);
  // 하루공간(/space/)과 우리 하루(/couple/)는 각자 서비스 워커가 맡습니다.
  if (u.origin === location.origin && /\/(space|couple|money|move|meal)(\/|$)/.test(u.pathname)) return;
  // 화면(html)은 새 버전을 먼저 받고, 인터넷이 안 되면 보관본을 엽니다.
  if (q.mode === "navigate" || (u.origin === location.origin && /\.(css|js)$/.test(u.pathname))) {
    e.respondWith(
      fetch(q, {cache:"no-cache"})
        .catch(() =>
          caches.open(C).then(c => c.match(q).then(r => r || (q.mode === "navigate" ? c.match("./").then(x => x || Response.error()) : Response.error()))),
        ),
    );
    return;
  }
  // 같은 사이트 파일과 글꼴은 보관본을 먼저 쓰고 뒤에서 새로 받아 둡니다.
  const ok = u.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(u.host);
  if (!ok) return;
  e.respondWith(
    caches.open(C).then((c) =>
      c.match(q).then((hit) => {
        const net = fetch(q)
          .then((r) => {
            if (r && (r.ok || r.type === "opaque")) c.put(q, r.clone());
            return r;
          })
          .catch(() => hit || Response.error());
        return hit || net;
      }),
    ),
  );
});
