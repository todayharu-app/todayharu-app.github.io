// 하루공간 - 오프라인에서도 열리도록 화면 파일을 보관합니다. 평면도 기록은 이 기기 저장소에 있습니다.
const C = "space-20261227-v0540-plan26";
const VENDOR = new URL("./vendor/",self.location.href).pathname;
const CORE = ["./", "./index.html", "./space.css", "./space.js", "./room3d.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./maskable-512.png", "./apple-touch-icon.png", "./privacy.html", "./PretendardVariable.woff2"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(CORE.map(path => new Request(path, {cache:"reload"})))));
});
self.addEventListener("message", (e) => {
  if (e.data?.type === "SKIP_WAITING") e.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("space-") && k !== C).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const q = e.request;
  if (q.method !== "GET") return;
  const u = new URL(q.url);
  if (u.origin !== location.origin) return;
  // OCR·3D 번들과 각 조각은 처음 사용할 때 URL별로 보관한다.
  if (u.pathname.startsWith(VENDOR) && /\.(?:js|part[0-3])$/.test(u.pathname)) {
    e.respondWith((async ()=>{
      const cache = await caches.open(C);
      const hit = await cache.match(q);
      if (hit) return hit;
      const response = await fetch(q);
      if (response.ok) await cache.put(q,response.clone()).catch(()=>{});
      return response;
    })());
    return;
  }
  // 같은 배포의 화면 파일을 함께 사용한다.
  if (CORE.some(path => new URL(path,self.location.href).pathname === u.pathname)) {
    e.respondWith(caches.open(C).then(async c => (await c.match(u.pathname)) || fetch(q)));
    return;
  }
  // 화면과 코드는 새 버전을 먼저 받고, 인터넷이 안 되면 보관본을 씁니다.
  if (q.mode === "navigate" || /\.(css|js|html|webmanifest)$/.test(u.pathname)) {
    e.respondWith(
      fetch(q)
        .then((r) => {
          if (r.ok) {
            const k = r.clone();
            caches.open(C).then((c) => c.put(q, k));
          }
          return r;
        })
        .catch(() => caches.open(C).then(c => c.match(q).then(r => r || (q.mode === "navigate" ? c.match("./").then(x => x || Response.error()) : Response.error())))),
    );
    return;
  }
  e.respondWith(caches.open(C).then(c => c.match(q).then(r => r || fetch(q))));
});
