"use strict";
/* 하루 공간 오픈 베타 — 평면도에 가구·마감재를 배치하고 상담용 도면으로 뽑는다.
   기록은 이 휴대폰(브라우저)에만 저장한다. 서버로 보내는 것은 없다. */
(() => {
  const $ = (i) => document.getElementById(i);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const uid = () => Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 8);
  const p2 = (n) => String(n).padStart(2, "0");
  const ymd = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  const today = () => ymd(new Date());
  const won = (n) => Math.round(+n || 0).toLocaleString("ko-KR") + "원";
  const num = (v, d = 0) => (isFinite(+v) && String(v).trim() !== "" ? +v : d);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const snap = (v, s = 5) => Math.round(v / s) * s;
  const m2 = (w, h) => (w * h) / 10000;
  const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString("ko-KR");
  const DKEY = "haruSpace:data:v1",
    SKEY = "haruSpace:v1";

  /* ---------- 목록 ---------- */
  const FLOORS = [
    { id: "oakN", n: "내추럴 오크", c: "#e8d3b3", l: "#d2b893", k: "plank" },
    { id: "oakW", n: "화이트 오크", c: "#f2e8d8", l: "#e0d0b8", k: "plank" },
    { id: "walnut", n: "월넛 마루", c: "#a98166", l: "#8c6a52", k: "plank" },
    { id: "ash", n: "애쉬 그레이", c: "#dcd7cf", l: "#c5bfb5", k: "plank" },
    { id: "herring", n: "헤링본 오크", c: "#dcc29d", l: "#c0a37b", k: "herring" },
    { id: "tileW", n: "화이트 타일", c: "#f3f2ee", l: "#d9d6cf", k: "tile" },
    { id: "tileG", n: "그레이 타일", c: "#d5d5d1", l: "#b9b9b4", k: "tile" },
    { id: "porB", n: "베이지 포세린", c: "#e9dfd0", l: "#d3c5b0", k: "tile60" },
  ];
  const WALLS = [
    { id: "wW", n: "화이트 실크", c: "#f7f5f0" },
    { id: "wG", n: "웜 그레이", c: "#d6cfc6" },
    { id: "wB", n: "베이지", c: "#eadfcc" },
    { id: "wS", n: "세이지 그린", c: "#c5d0bc" },
    { id: "wN", n: "네이비 포인트", c: "#3c4a63" },
    { id: "wT", n: "테라코타 포인트", c: "#c98b6b" },
  ];
  const FURN = [
    { k: "sofa3", n: "3인 소파", w: 220, d: 95, cat: "거실" },
    { k: "sofa2", n: "2인 소파", w: 170, d: 90, cat: "거실" },
    { k: "chair", n: "1인 체어", w: 80, d: 80, cat: "거실" },
    { k: "ctable", n: "소파 테이블", w: 110, d: 55, cat: "거실" },
    { k: "tv", n: "TV장", w: 180, d: 45, cat: "거실" },
    { k: "rug", n: "러그", w: 200, d: 140, cat: "거실" },
    { k: "module", n: "모듈 소파 1칸", w: 90, d: 95, cat: "거실" },
    { k: "chaise", n: "카우치 소파", w: 280, d: 160, cat: "거실" },
    { k: "lounge", n: "라운지 체어", w: 80, d: 80, cat: "거실" },
    { k: "side", n: "사이드 테이블", w: 45, d: 45, cat: "거실" },
    { k: "floorLamp", n: "스탠드 조명", w: 35, d: 35, cat: "거실" },
    { k: "lowShelf", n: "낮은 책장", w: 120, d: 30, cat: "거실" },
    { k: "modShelf", n: "모듈 선반", w: 80, d: 35, cat: "거실" },
    { k: "audioCab", n: "스피커·턴테이블장", w: 120, d: 40, cat: "거실" },
    { k: "stool", n: "스툴", w: 70, d: 70, cat: "거실" },
    { k: "bedQ", n: "퀸 침대", w: 160, d: 210, cat: "침실" },
    { k: "bedK", n: "킹 침대", w: 185, d: 215, cat: "침실" },
    { k: "bedS", n: "슈퍼싱글 침대", w: 115, d: 210, cat: "침실" },
    { k: "night", n: "협탁", w: 45, d: 40, cat: "침실" },
    { k: "ward", n: "옷장", w: 200, d: 60, cat: "침실" },
    { k: "dresser", n: "화장대", w: 100, d: 45, cat: "침실" },
    { k: "single", n: "싱글 침대", w: 100, d: 200, cat: "침실" },
    { k: "mirror", n: "전신 거울", w: 60, d: 40, cat: "침실" },
    { k: "drawers", n: "서랍장", w: 80, d: 45, cat: "침실" },
    { k: "hanger", n: "행거", w: 100, d: 50, cat: "침실" },
    { k: "bench", n: "벤치", w: 120, d: 40, cat: "침실" },
    { k: "desk", n: "책상", w: 140, d: 70, cat: "서재/아이방" },
    { k: "dchair", n: "의자", w: 55, d: 55, cat: "서재/아이방" },
    { k: "shelf", n: "책장", w: 120, d: 35, cat: "서재/아이방" },
    { k: "bunk", n: "이층침대", w: 110, d: 210, cat: "서재/아이방" },
    { k: "kidBed", n: "아이 침대", w: 80, d: 160, cat: "서재/아이방" },
    { k: "kidDesk", n: "아이 책상", w: 100, d: 60, cat: "서재/아이방" },
    { k: "toyShelf", n: "교구장", w: 120, d: 35, cat: "서재/아이방" },
    { k: "bigDesk", n: "대형 책상", w: 160, d: 70, cat: "서재/아이방" },
    { k: "dine4", n: "4인 식탁", w: 140, d: 80, cat: "주방" },
    { k: "dine6", n: "6인 식탁", w: 180, d: 90, cat: "주방" },
    { k: "fridge", n: "냉장고", w: 91, d: 75, cat: "주방" },
    { k: "island", n: "아일랜드", w: 160, d: 80, cat: "주방" },
    { k: "dine2", n: "2인 식탁", w: 80, d: 80, cat: "주방" },
    { k: "roundDining", n: "원형 식탁", w: 100, d: 100, cat: "주방" },
    { k: "diningChair", n: "식탁 의자", w: 45, d: 50, cat: "주방" },
    { k: "kimchi", n: "김치냉장고", w: 90, d: 75, cat: "주방" },
    { k: "coffeeCab", n: "홈카페장", w: 100, d: 45, cat: "주방" },
    { k: "washer", n: "세탁기", w: 60, d: 65, cat: "가전/생활" },
    { k: "cab", n: "수납장", w: 120, d: 45, cat: "가전/생활" },
    { k: "plant", n: "화분", w: 45, d: 45, cat: "가전/생활" },
    { k: "dryer", n: "건조기", w: 70, d: 80, cat: "가전/생활" },
    { k: "styler", n: "스타일러", w: 60, d: 60, cat: "가전/생활" },
    { k: "floorAC", n: "스탠드 에어컨", w: 40, d: 35, cat: "가전/생활" },
    { k: "purifier", n: "공기청정기", w: 35, d: 35, cat: "가전/생활" },
    { k: "robotDock", n: "로봇청소기 스테이션", w: 45, d: 50, cat: "가전/생활" },
    { k: "massage", n: "안마의자", w: 80, d: 150, cat: "가전/생활" },
    { k: "shoeCab", n: "신발장", w: 100, d: 35, cat: "가전/생활" },
    { k: "catTower", n: "캣타워", w: 60, d: 60, cat: "취미" },
    { k: "treadmill", n: "러닝머신", w: 80, d: 170, cat: "취미" },
    { k: "bike", n: "실내자전거", w: 55, d: 110, cat: "취미" },
  ];
  const LIGHTS = [
    { k: "socket", n: "콘센트", w: 12, d: 8 },
    { k: "switch", n: "스위치", w: 8, d: 12 },
    { k: "down", n: "매입등", w: 16, d: 16 },
    { k: "pend", n: "펜던트 조명", w: 40, d: 40 },
    { k: "ac4", n: "시스템 에어컨", w: 90, d: 90 },
    { k: "ac1", n: "1way 에어컨", w: 100, d: 40 },
  ];
  const OPS = [
    { t: "open", n: "개방 통로", len: 180 },
    { t: "door", n: "여닫이문", len: 90 },
    { t: "win", n: "창문", len: 120 },
    { t: "win", n: "큰 창(발코니)", len: 240 },
  ];
  const fl = (id) => FLOORS.find((x) => x.id === id) || FLOORS[0];
  const wl = (id) => WALLS.find((x) => x.id === id) || WALLS[0];
  const fd = (k) => catalog().find((x) => x.k === k) || LIGHTS.find((x) => x.k === k);

  /* ---------- 기본 구조 ---------- */
  const R = (n, x, y, w, h, f) => ({ id: uid(), n, x, y, w, h, fl: f || "oakN", wl: "wW" });
  const O = (t, x, y, len, o, flp) => ({ id: uid(), t, x, y, len, o, fl: flp ? 1 : 0 });
  const TPL = {
    one: {
      n: "원룸 (약 25㎡)",
      make: () => ({
        rooms: [R("방", 0, 0, 420, 420), R("욕실", 420, 0, 180, 200, "tileG"), R("현관·주방", 420, 200, 180, 220, "tileW")],
        ops: [O("open", 420, 200, 220, "v"), O("win", 120, 0, 180, "h"), O("door", 420, 70, 80, "v", 1), O("door", 600, 300, 90, "v")],
      }),
    },
    two: {
      n: "투룸 (약 59㎡)",
      make: () => ({
        rooms: [
          R("거실", 0, 0, 400, 380),
          R("주방", 0, 380, 400, 270, "tileW"),
          R("안방", 400, 0, 320, 260),
          R("복도", 400, 260, 320, 120),
          R("침실", 400, 380, 320, 270),
          R("현관", 720, 180, 180, 200, "tileG"),
          R("팬트리", 720, 0, 180, 180),
          R("욕실", 720, 380, 180, 270, "tileG"),
        ],
        ops: [
          O("win", 80, 0, 240, "h"),
          O("win", 480, 0, 160, "h"),
          O("open", 0, 380, 400, "h"),
          O("open", 400, 260, 120, "v"),
          O("open", 720, 260, 120, "v"),
          O("door", 440, 260, 90, "h", 1),
          O("door", 400, 420, 90, "v", 1),
          O("door", 760, 380, 80, "h"),
          O("door", 760, 180, 90, "h"),
          O("door", 900, 260, 90, "v", 1),
          O("win", 120, 650, 160, "h"),
        ],
      }),
    },
    three: {
      n: "쓰리룸 판상형 (약 84㎡)",
      make: () => ({
        rooms: [
          R("침실 2", 0, 0, 300, 360),
          R("침실 3", 0, 360, 300, 390),
          R("거실", 300, 0, 460, 450),
          R("주방", 300, 450, 460, 300, "tileW"),
          R("안방", 760, 0, 360, 420),
          R("욕실", 760, 420, 180, 190, "tileG"),
          R("드레스룸", 940, 420, 180, 190),
          R("현관", 760, 610, 360, 140, "tileG"),
        ],
        ops: [
          O("win", 60, 0, 180, "h"),
          O("win", 340, 0, 380, "h"),
          O("win", 820, 0, 240, "h"),
          O("win", 60, 750, 160, "h"),
          O("open", 300, 450, 460, "h"),
          O("door", 300, 250, 90, "v"),
          O("door", 300, 500, 90, "v"),
          O("door", 760, 330, 90, "v", 1),
          O("door", 780, 420, 80, "h", 1),
          O("open", 760, 610, 140, "v"),
          O("door", 980, 420, 90, "h"),
          O("door", 1120, 630, 100, "v", 1),
        ],
      }),
    },
  };

  /* ---------- 저장 ---------- */
  let D = { v: 1, current: "", projects: [] },
    sample = null;
  /* 처음 열 때 보여 주는 예시 평면도: 손대기 전까지 sample 표시가 붙어 있다 */
  const dropSample = () => {
    D.projects = D.projects.filter((x) => !x.sample);
    sample = null;
  };
  const hasSample = () => D.projects.some((x) => x.sample);
  const blankP = (name) => ({ id: uid(), name: name || "우리 집", rooms: [], ops: [], items: [], lts: [], bg: null, move: "", budget: 0, events: [], exps: [], logs: [], tasks41: [], budgets41: {}, buys41: [], moving51: [], created: Date.now() });
  let storageBlocked = false;
  const record = x => x !== null && typeof x === "object" && !Array.isArray(x);
  const identifier = x => typeof x === "string" && x || (Number.isFinite(x) ? String(x) : uid());
  function rows(value) {
    if (Array.isArray(value)) return value.filter(record);
    if (!record(value)) return [];
    if (["id","name","x","k","rooms","items","title"].some(k => Object.hasOwn(value,k))) return [value];
    return Object.entries(value).filter(([,v]) => record(v)).map(([id,v]) => ({id,...v}));
  }
  function normalizeProject(source) {
    const p = {...blankP(), ...source};
    p.id = identifier(p.id);
    if (typeof p.name !== "string") p.name = "우리 집";
    if (typeof p.move !== "string") p.move = "";
    if (p.sample !== true) delete p.sample;
    for (const key of ["rooms","items","ops","lts","events","exps","logs","tasks41","buys41","moving51"]) {
      p[key] = rows(p[key]).map(row => ({...row,id:identifier(row.id)}));
    }
    if (!Array.isArray(p.alts)) p.alts = record(p.alts) ? Object.values(p.alts) : [];
    if (!record(p.budgets41)) p.budgets41 = {};
    if (!record(p.bg)) p.bg = null;
    const positive = (v,d) => num(v)>0 ? num(v) : d;
    for (const r of p.rooms) {
      r.w = positive(r.w,300);
      r.h = positive(r.h,300);
      if (typeof r.n !== "string") r.n = "공간";
    }
    for (const o of p.ops) {
      o.len = positive(o.len,90);
      o.o = o.o === "v" ? "v" : "h";
      if (typeof o.t !== "string") o.t = "door";
    }
    for (const i of [...p.items,...p.lts]) {
      const f = catalog().find(x=>x.k===i.k) || LIGHTS.find(x=>x.k===i.k);
      if (typeof i.k !== "string") i.k = "custom";
      if (typeof i.n !== "string") i.n = f?.n || "기타";
      i.w = positive(i.w,f?.w || 60);
      i.d = positive(i.d,f?.d || 60);
      i.r = num(i.r);
    }
    if (p.bg) {
      p.bg.w = positive(p.bg.w,1);
      p.bg.h = positive(p.bg.h,1);
      p.bg.sc = positive(p.bg.sc,1);
    }
    for (const x of [...p.rooms,...p.ops,...p.items,...p.lts,p.bg]) {
      if (x) { x.x = num(x.x); x.y = num(x.y); }
    }
    return p;
  }
  function load() {
    try {
      const raw = localStorage.getItem(DKEY);
      if (raw === null) return;
      const o = JSON.parse(raw);
      if (!record(o) || (o.v != null && Number(o.v)!==1)) throw Error("지원하지 않는 저장 형식");
      D = {...o,v:1,projects:[],current:String(o.current ?? ""),custom:rows(o.custom)};
      for (const f of D.custom) {
        f.k = identifier(f.k);
        if (typeof f.n !== "string") f.n = "내 가구";
        f.w = num(f.w)>0 ? num(f.w) : 60;
        f.d = num(f.d)>0 ? num(f.d) : 60;
      }
      D.projects = rows(o.projects).map(normalizeProject);
      if (JSON.stringify(D) !== raw) {
        const key = DKEY+":before-plan23";
        const previous = localStorage.getItem(key);
        if (previous !== raw) localStorage.setItem(previous === null ? key : key+":"+uid(), raw);
      }
    } catch (error) {
      storageBlocked = true;
      console.error(error);
    }
  }
  const P = () => D.projects.find((p) => p.id === D.current) || D.projects[0];
  let lastSaved;
  function writeDesigns(data) {
    const raw = JSON.stringify(data);
    localStorage.setItem(DKEY, raw);
    lastSaved = raw;
  }
  function persist() {
    if (storageBlocked) {
      $("saveState").textContent = "저장 중지";
      showIssue("저장", "원본 보호를 위해 저장을 중지했어요. 변경 사항은 백업해 주세요.");
      return;
    }
    try {
      writeDesigns(D);
      if (D.projects.some((p) => !p.sample)) localStorage.setItem(SKEY, JSON.stringify(summary()));
      else localStorage.removeItem(SKEY);
      $("saveState").textContent = "저장됨";
      return true;
    } catch (e) {
      $("saveState").textContent = "저장 확인 필요";
      toast("저장 공간이 부족해요. 백업을 받고 오래된 평면도를 지워 주세요.");
    }
  }
  /* 오늘 하루가 읽는 요약 (하루 공간_연계_규격 v1) */
  function summary() {
    const L = D.projects.filter((p) => !p.sample),
      cur = L.find((p) => p.id === D.current) || L[0];
    return {
      v: 1,
      updatedAt: new Date().toISOString(),
      current: cur ? cur.id : "",
      projects: L.map((p) => {
        const b = bounds(p, true);
        return {
          id: p.id,
          name: String(p.name).slice(0, 30),
          areaM2: Math.round(p.rooms.reduce((a, r) => a + m2(r.w, r.h), 0) * 10) / 10,
          placed: p.items.length,
          total: forecast(p),
          budget: Math.round(num(p.budget)),
          spent: Math.round(p.exps.reduce((a, e) => a + num(e.amount), 0)),
          moveDate: p.move || "", prep:progress41(p).pct, prepTotal:progress41(p).total, prepDone:progress41(p).n,
          plan: {
            w: Math.round(b.w),
            h: Math.round(b.h),
            rooms: p.rooms.slice(0, 30).map((r) => ({ x: Math.round(r.x - b.x), y: Math.round(r.y - b.y), w: Math.round(r.w), h: Math.round(r.h) })),
            items: p.items.slice(0, 80).map((i) => {
              const q = ibox(i);
              return { x: Math.round(q.x - b.x), y: Math.round(q.y - b.y), w: Math.round(q.w), h: Math.round(q.h) };
            }),
          },
        };
      }),
      events: L.flatMap((p) => [...p.events.map((e) => ({ id: e.id, date: e.date, time: e.time || "", title: String(e.title).slice(0, 40), projectId: p.id })), ...deliveries41(p).map((x) => ({ id: "b41_" + x.id, date: x.delivery, time: "", title: (String(x.title).slice(0, 36) + " 배송"), projectId: p.id }))]),
      expenses: L.flatMap((p) => p.exps.map((e) => ({ id: e.id, origin:e.origin43||e.id, date: e.date, amount: Math.round(num(e.amount)), title: String(e.title).slice(0, 40), projectId: p.id }))),
      logs: L.flatMap((p) => p.logs.map((e) => ({ id: e.id, origin:e.origin43||e.id, date: e.date, note: String(e.note).slice(0, 120), projectId: p.id }))),
    };
  }
  /* 사진(밑그림)은 IndexedDB에 둔다 */
  const idb = () =>
    new Promise((ok, no) => {
      const q = indexedDB.open("haru-space", 1);
      q.onupgradeneeded = () => q.result.createObjectStore("img");
      q.onsuccess = () => ok(q.result);
      q.onerror = () => no(q.error);
    });
  async function imgPut(id, blob) {
    const db = await idb();
    await new Promise((ok, no) => {
      const t = db.transaction("img", "readwrite");
      t.objectStore("img").put(blob, id);
      t.oncomplete = ok;
      t.onerror = () => no(t.error);
    });
  }
  async function imgGet(id) {
    const db = await idb();
    return new Promise((ok) => {
      const q = db.transaction("img").objectStore("img").get(id);
      q.onsuccess = () => ok(q.result || null);
      q.onerror = () => ok(null);
    });
  }
  async function imgDel(id) {
    try {
      const db = await idb();
      db.transaction("img", "readwrite").objectStore("img").delete(id);
    } catch (_) {}
  }
  const urls = {};
  async function bgUrl(p) {
    if (!p.bg) return "";
    if (urls[p.bg.id]) return urls[p.bg.id];
    const b = await imgGet(p.bg.id).catch(() => null);
    if (!b) return "";
    urls[p.bg.id] = URL.createObjectURL(b);
    return urls[p.bg.id];
  }

  /* ---------- 되돌리기 ---------- */
  let undo = [],
    redo = [];
  function commit(fn, keepRedo) {
    const p = P();
    undo.push(JSON.stringify(p));
    delete p.sample;
    if (undo.length > 60) undo.shift();
    if (!keepRedo) redo = [];
    fn(p);
    persist();
    draw();
  }
  function swap(from, to) {
    const p = P();
    if (!from.length) return;
    to.push(JSON.stringify(p));
    const o = JSON.parse(from.pop());
    for(const k of ["moving51","truck51","settings52","geometry531"]) {if(k in p)o[k]=p[k];else delete o[k];}
    D.projects[D.projects.indexOf(p)] = o;
    sel = null;
    persist();
    draw();
  }

  /* ---------- 도형 계산 ---------- */
  const rot90 = (i) => i.r === 90 || i.r === 270;
  function ibox(i) {
    const w = rot90(i) ? i.d : i.w,
      h = rot90(i) ? i.w : i.d;
    return { x: i.x - w / 2, y: i.y - h / 2, w, h };
  }
  function bounds(p, roomsOnly) {
    const B = [];
    p.rooms.forEach((r) => B.push([r.x, r.y, r.x + r.w, r.y + r.h]));
    if (!roomsOnly || !B.length) {
      p.items.forEach((i) => {
        const q = ibox(i);
        B.push([q.x, q.y, q.x + q.w, q.y + q.h]);
      });
      if (p.bg && p.bg.show !== false) B.push([p.bg.x, p.bg.y, p.bg.x + p.bg.w * p.bg.sc, p.bg.y + p.bg.h * p.bg.sc]);
    }
    if (!B.length) return { x: 0, y: 0, w: 1000, h: 700, none: true };
    const x = Math.min(...B.map((b) => b[0])),
      y = Math.min(...B.map((b) => b[1])),
      X = Math.max(...B.map((b) => b[2])),
      Y = Math.max(...B.map((b) => b[3]));
    return { x, y, w: Math.max(50, X - x), h: Math.max(50, Y - y) };
  }
  const roomAt = (p, x, y) => p.rooms.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  const area = (p) => p.rooms.reduce((a, r) => a + m2(r.w, r.h), 0);

  /* ---------- 위에서 본 가구 그림 (cm 단위) ---------- */
  const WD = "#d9c3a5",
    WDL = "#a78c6b",
    FB = "#ebe5da",
    FBL = "#b9ad9c",
    GR = "#9fb59a",
    DK = "#1C1C1A";
  function furnSvg(k, w, h) {
    const r = (x, y, ww, hh, f, s, rx) => `<rect x="${x}" y="${y}" width="${Math.max(0.5, ww)}" height="${Math.max(0.5, hh)}" rx="${rx || 0}" fill="${f}" stroke="${s || "none"}" stroke-width="${Math.max(1, Math.min(w, h) / 60)}"/>`;
    const sw = Math.max(1, Math.min(w, h) / 60);
    switch (k) {
      case "stool":
      case "bench":
        return r(0, 0, w, h, FB, FBL, 8);
      case "floorAC":
      case "purifier":
        return r(0, 0, w, h, "#eef0f2", "#9aa3ad", 8) + r(w*.15, h*.65, w*.7, h*.12, DK);
      case "chaise":
        return furnSvg("sofa3", w, h*.6) + r(w*.66, h*.56, w*.34, h*.44, FB, FBL, 6);
      case "treadmill":
        return r(0, 0, w, h, "#ddd", DK, 5) + r(w*.1, h*.18, w*.8, h*.78, DK, DK, 4);
      case "bike":
        return r(w*.35, 0, w*.3, h, "#ddd", DK, 6) + r(0, h*.1, w, h*.08, DK) + r(w*.2, h*.6, w*.6, h*.2, DK, DK, 8);
      case "sofa3":
      case "sofa2":
      case "module":
      case "lounge":
      case "massage":
      case "chair": {
        const bk = h * 0.24,
          ar = Math.min(w * 0.12, 18),
          n = k === "sofa3" ? 3 : k === "sofa2" ? 2 : 1,
          cw = (w - ar * 2) / n;
        let s = r(0, 0, w, h, FB, FBL, 8) + r(0, 0, w, bk, "#ddd5c8", FBL, 6) + r(0, 0, ar, h, "#ddd5c8", FBL, 6) + r(w - ar, 0, ar, h, "#ddd5c8", FBL, 6);
        for (let i = 0; i < n; i++) s += r(ar + i * cw + 2, bk + 2, cw - 4, h - bk - 6, "#f4efe6", FBL, 5);
        return s;
      }
      case "bedQ":
      case "bedK":
      case "single":
      case "bunk":
      case "kidBed":
      case "bedS": {
        const pw = k === "bedQ" || k === "bedK" ? 2 : 1,
          pl = (w - 24) / pw;
        let s = r(0, 0, w, h, WD, WDL, 6) + r(6, 6, w - 12, h - 12, "#f7f3ec", FBL, 4);
        for (let i = 0; i < pw; i++) s += r(12 + i * pl, 14, pl - 8, h * 0.13, "#ffffff", FBL, 6);
        s += r(6, h * 0.36, w - 12, h * 0.64 - 6, "#c9d6c4", "#93a98c", 3) + `<path d="M6 ${h * 0.46}H${w - 6}" stroke="#93a98c" stroke-width="${sw}"/>`;
        return s;
      }
      case "dine2":
      case "dine4":
      case "dine6": {
        const n = k === "dine6" ? 3 : k === "dine2" ? 1 : 2,
          cw = 42,
          gap = (w - n * cw) / (n + 1);
        let s = "";
        for (let i = 0; i < n; i++) {
          const x = gap + i * (cw + gap);
          s += r(x, 0, cw, h * 0.22, "#e4dccf", FBL, 6) + r(x, h * 0.78, cw, h * 0.22, "#e4dccf", FBL, 6);
        }
        return s + r(0, h * 0.16, w, h * 0.68, WD, WDL, 4);
      }
      case "side":
      case "roundDining":
      case "ctable":
        return `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2 - 1}" ry="${h / 2 - 1}" fill="${WD}" stroke="${WDL}" stroke-width="${sw}"/>`;
      case "audioCab":
      case "hanger":
      case "tv":
        return r(0, 0, w, h, WD, WDL, 3) + r(w * 0.15, h * 0.3, w * 0.7, h * 0.18, DK, "none", 2);
      case "rug":
        return r(0, 0, w, h, "#efe7da", "#cdbfa9", 6) + `<rect x="10" y="10" width="${w - 20}" height="${h - 20}" fill="none" stroke="#cdbfa9" stroke-width="${sw}" stroke-dasharray="6 5"/>`;
      case "floorLamp":
      case "catTower":
      case "night":
        return r(0, 0, w, h, WD, WDL, 3) + `<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) * 0.22}" fill="#fff6dd" stroke="${WDL}" stroke-width="${sw}"/>`;
      case "ward":
      case "drawers":
      case "coffeeCab":
      case "shoeCab":
      case "cab":
      case "lowShelf":
      case "modShelf":
      case "toyShelf":
      case "shelf": {
        const n = Math.max(2, Math.round(w / 50));
        let s = r(0, 0, w, h, k === "shelf" ? WD : "#e2ddd5", k === "shelf" ? WDL : "#a9a196", 2);
        for (let i = 1; i < n; i++) s += `<path d="M${(w / n) * i} 0V${h}" stroke="${k === "shelf" ? WDL : "#a9a196"}" stroke-width="${sw}"/>`;
        return s;
      }
      case "mirror":
      case "dresser":
        return r(0, 0, w, h, WD, WDL, 3) + `<ellipse cx="${w / 2}" cy="${h * 0.28}" rx="${w * 0.22}" ry="${h * 0.16}" fill="#e6eef4" stroke="#9fb3c4" stroke-width="${sw}"/>`;
      case "kidDesk":
      case "bigDesk":
      case "desk":
        return r(0, 0, w, h, WD, WDL, 3) + r(w * 0.3, h * 0.12, w * 0.4, h * 0.12, DK, "none", 2) + r(w * 0.72, h * 0.5, w * 0.16, h * 0.3, "#f1ebe2", WDL, 2);
      case "diningChair":
      case "dchair":
        return r(w * 0.08, h * 0.2, w * 0.84, h * 0.75, "#c8d6c3", "#8fa58a", 10) + r(w * 0.12, 0, w * 0.76, h * 0.24, "#aebfa9", "#8fa58a", 6);
      case "kimchi":
      case "styler":
      case "fridge":
        return r(0, 0, w, h, "#e9ecef", "#9aa3ad", 3) + `<path d="M${w / 2} 0V${h * 0.85}" stroke="#9aa3ad" stroke-width="${sw}"/>`;
      case "island":
        return r(0, 0, w, h, "#f1eee9", "#a9a196", 3) + r(w * 0.6, h * 0.2, w * 0.28, h * 0.5, "#dde3e8", "#9aa3ad", 4);
      case "dryer":
      case "robotDock":
      case "washer":
        return r(0, 0, w, h, "#eef0f2", "#9aa3ad", 5) + `<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) * 0.3}" fill="#d7e3ec" stroke="#9aa3ad" stroke-width="${sw}"/>`;
      case "plant": {
        const c = w / 2,
          R0 = Math.min(w, h) / 2;
        let s = `<circle cx="${c}" cy="${h / 2}" r="${R0 * 0.55}" fill="#c9b49a" stroke="${WDL}" stroke-width="${sw}"/>`;
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          s += `<ellipse cx="${c + Math.cos(a) * R0 * 0.5}" cy="${h / 2 + Math.sin(a) * R0 * 0.5}" rx="${R0 * 0.42}" ry="${R0 * 0.2}" transform="rotate(${(a * 180) / Math.PI} ${c + Math.cos(a) * R0 * 0.5} ${h / 2 + Math.sin(a) * R0 * 0.5})" fill="${GR}" stroke="#6f8f5e" stroke-width="${sw}"/>`;
        }
        return s;
      }
      case "socket":
        return r(0,0,w,h,"#fff","#696966",1)+`<circle cx="${w*.32}" cy="${h/2}" r="${Math.min(w,h)*.13}" fill="#696966"/><circle cx="${w*.68}" cy="${h/2}" r="${Math.min(w,h)*.13}" fill="#696966"/>`;
      case "switch":
        return r(0,0,w,h,"#fff","#696966",1)+`<path d="M${w*.25} ${h*.75}L${w*.75} ${h*.25}" stroke="#696966" stroke-width="1.5"/>`;
      case "down":
        return `<circle cx="${w / 2}" cy="${h / 2}" r="${w / 2}" fill="#FF5A36" stroke="#1C1C1A" stroke-width="1.5"/>`;
      case "pend":
        return `<circle cx="${w / 2}" cy="${h / 2}" r="${w / 2 - 1}" fill="#F7F7F5" stroke="#1C1C1A" stroke-width="2" stroke-dasharray="5 4"/><circle cx="${w / 2}" cy="${h / 2}" r="${w / 8}" fill="#FF5A36"/>`;
      case "ac4":
        return r(1, 1, w - 2, h - 2, "#f4f8fb", "#696966", 4) + `<path d="M6 6L${w - 6} ${h - 6}M${w - 6} 6L6 ${h - 6}" stroke="#696966" stroke-width="2"/>`;
      case "ac1":
        return r(1, 1, w - 2, h - 2, "#f4f8fb", "#696966", 4) + `<path d="M8 ${h * 0.65}H${w - 8}" stroke="#696966" stroke-width="3"/>`;
      default:
        return r(0, 0, w, h, "#eee", "#999", 3);
    }
  }
  function patDefs() {
    return (
      "<defs>" +
      FLOORS.map((f) => {
        if (f.k === "plank") return `<pattern id="pf-${f.id}" width="120" height="18" patternUnits="userSpaceOnUse"><rect width="120" height="18" fill="${f.c}"/><path d="M0 18H120M60 0V9M0 9H60M60 9H120M30 9V18M90 9V18" stroke="${f.l}" stroke-width="1.2" fill="none"/><path d="M4 5Q25 2 54 5M68 4Q88 7 112 4M35 14Q60 11 83 14" stroke="${f.l}" opacity=".55" fill="none"/></pattern>`;
        if (f.k === "herring") return `<pattern id="pf-${f.id}" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="${f.c}"/><path d="M0 20L20 0M20 40L40 20M0 0L40 40M-10 30L10 50" stroke="${f.l}" stroke-width="1.2" fill="none"/></pattern>`;
        const t = f.k === "tile60" ? 60 : 30;
        return `<pattern id="pf-${f.id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="${f.c}"/><path d="M${t} 0V${t}H0" stroke="${f.l}" stroke-width="1.2" fill="none"/></pattern>`;
      }).join("") +
      "</defs>"
    );
  }

  /* ---------- 그리기 ---------- */
  let vb = { x: -100, y: -100, w: 1200, h: 900 },
    fitW = 1200,
    sel = null,
    tab = "furn",
    mode = "",
    temp = null,
    cat = "전체",
    bgSrc = "";
  const cv = $("cv");
  const stage = $("stage");
  for (const type of ["contextmenu", "selectstart", "dragstart"]) {
    stage.addEventListener(type, (event) => event.preventDefault(), { capture: true });
  }
  let focusId=null, previousView=null, group=null, navKey="";
  const focused = () => P()?.rooms.find(r=>r.id===focusId);
  const touches = (a,b) => a.x<=b.x+b.w && b.x<=a.x+a.w && a.y<=b.y+b.h && b.y<=a.y+a.h;
  function roomCategory(n){
    if(/서재|아이|공부|자녀/.test(n)) return "서재/아이방";
    if(/거실|원룸/.test(n)) return "거실";
    if(/주방|식당|부엌/.test(n)) return "주방";
    if(/취미|운동/.test(n)) return "취미";
    if(/세탁|베란다|발코니|다용도|현관|욕실|수납|팬트리|창고/.test(n)) return "가전/생활";
    return /방|침실|드레스/.test(n) ? "침실" : "전체";
  }
  function fitRoom(r){
    const rect=cv.getBoundingClientRect(), width=rect.width||360, height=rect.height||400;
    const scale=Math.max(r.w/Math.max(1,width-36),r.h/Math.max(1,height-118));
    const w=width*scale,h=height*scale;
    vb={x:r.x+(r.w-w)/2,y:r.y+(r.h-h)/2,w,h};
    draw();
  }
  function enterRoom(id){
    const r=P().rooms.find(x=>x.id===id);
    if(!r)return;
    if(!previousView){
      previousView={box:{...vb},panel:!$("tray").hidden};
      history.pushState({roomView:true},"");
    }
    focusId=id;
    sel=group=null;
    cat=roomCategory(r.n);
    detail="전체";
    furnQuery="";
    setTab("furn");
    fitRoom(r);
  }
  function leaveRoom(pop=false){
    if(!previousView)return;
    setPanel(previousView.panel);
    vb=previousView.box;
    previousView=focusId=sel=group=null;
    if(!pop && history.state?.roomView) history.back();
    draw();
  }
  addEventListener("popstate",()=>leaveRoom(true));
  $("whole").onclick=()=>focusId ? leaveRoom() : fit();
  $("roomChips").onclick=e=>enterRoom(e.target.dataset.room);
  function refreshRooms(p){
    const key=JSON.stringify([focusId,p.rooms.map(r=>[r.id,r.n])]);
    if(navKey===key)return;
    navKey=key;
    $("roomChips").innerHTML=p.rooms.map(r=>`<button data-room="${esc(r.id)}" aria-pressed="${focusId===r.id}">${esc(r.n)}</button>`).join("");
    $("roomChips").querySelector('[aria-pressed=true]')?.scrollIntoView({block:"nearest",inline:"nearest"});
  }
  const members=()=>P().items.filter(i=>group?.has(i.id)&&!i.locked);
  $("multiItem").onclick=()=>{group=group?null:new Set([sel]);draw();};
  $("mirrorItem").onclick=()=>{
    const i=selBox(P())?.o;
    if(i&&!i.locked)commit(()=>i.mirror=!i.mirror);
  };
  $("wallItem").onclick=()=>{
    const b=selBox(P());
    if(!b||b.o.locked)return;
    const r=focused() || P().rooms.find(r=>b.o.x>=r.x&&b.o.x<=r.x+r.w&&b.o.y>=r.y&&b.o.y<=r.y+r.h);
    if(!r)return toast("가구를 방 안에 놓아 주세요");
    const [axis,delta]=[["x",r.x+5-b.x],["x",r.x+r.w-5-b.x-b.w],
      ["y",r.y+5-b.y],["y",r.y+r.h-5-b.y-b.h]].sort((a,b)=>Math.abs(a[1])-Math.abs(b[1]))[0];
    commit(()=>b.o[axis]+=delta);
  };
  function align(axis){
    const items=members();
    if(items.length<2)return;
    const edge=Math.min(...items.map(i=>ibox(i)[axis]));
    commit(()=>items.forEach(i=>i[axis]+=edge-ibox(i)[axis]));
  }
  $("alignX").onclick=()=>align("x");
  $("alignY").onclick=()=>align("y");
  function opSvg(o, print) {
    if(o.t==="door" && o.hinge){
      const flip=o.o==="h"?`translate(${2*o.x+o.len} 0) scale(-1 1)`:`translate(0 ${2*o.y+o.len}) scale(1 -1)`;
      return `<g transform="${flip}">${opSvg({...o,hinge:false},print)}</g>`;
    }
    const len = o.len,
      dir = o.fl ? -1 : 1;
    if (o.t === "open") {
      const path = `M${o.x} ${o.y}${o.o === "h" ? "h" : "v"}${len}`;
      return `<path d="${path}" stroke="white" stroke-width="16"/><path d="${path}" stroke="#698879" stroke-width="2" stroke-dasharray="8 6"/>`;
    }
    if (o.t === "win") {
      return o.o === "h"
        ? `<rect x="${o.x}" y="${o.y - 6}" width="${len}" height="12" fill="${print ? "#e6f0f8" : "#E6E5E1"}" stroke="#696966" stroke-width="2"/><path d="M${o.x} ${o.y}H${o.x + len}" stroke="#696966" stroke-width="1.5"/>`
        : `<rect x="${o.x - 6}" y="${o.y}" width="12" height="${len}" fill="${print ? "#e6f0f8" : "#E6E5E1"}" stroke="#696966" stroke-width="2"/><path d="M${o.x} ${o.y}V${o.y + len}" stroke="#696966" stroke-width="1.5"/>`;
    }
    if (o.o === "h")
      return `<rect x="${o.x}" y="${o.y - 8}" width="${len}" height="16" fill="#ffffff"/><path d="M${o.x} ${o.y}V${o.y + len * dir}" stroke="${DK}" stroke-width="3"/><path d="M${o.x + len} ${o.y}A${len} ${len} 0 0 ${dir > 0 ? 1 : 0} ${o.x} ${o.y + len * dir}" fill="none" stroke="#696966" stroke-width="1.5"/>`;
    return `<rect x="${o.x - 8}" y="${o.y}" width="16" height="${len}" fill="#ffffff"/><path d="M${o.x} ${o.y}H${o.x + len * dir}" stroke="${DK}" stroke-width="3"/><path d="M${o.x} ${o.y + len}A${len} ${len} 0 0 ${dir > 0 ? 0 : 1} ${o.x + len * dir} ${o.y}" fill="none" stroke="#696966" stroke-width="1.5"/>`;
  }
  function opBox(o) {
    return o.o === "h" ? { x: o.x, y: o.y - 14, w: o.len, h: 28 } : { x: o.x - 14, y: o.y, w: 28, h: o.len };
  }
  /* 평면도 SVG 본문: 편집 화면과 상담 자료가 함께 쓴다 */
  function planBody(p, o = {}) {
    const fs = o.fs || 20,
      b = bounds(p, true);
    const room=o.print ? null : focused();
    const mute=outside=>room && outside ? 'class="mutedRoom"' : "";
    let s = patDefs();
    if (!o.print && p.bg && p.bg.show !== false && bgSrc) {
      const W = p.bg.w * p.bg.sc,
        H = p.bg.h * p.bg.sc;
      s += `<image draggable="false" href="${esc(bgSrc)}" x="${p.bg.x}" y="${p.bg.y}" width="${W}" height="${H}" opacity="${p.bg.op || 0.55}" preserveAspectRatio="none"${p.bg.flip ? ` transform="translate(${2 * p.bg.x + W} 0) scale(-1 1)"` : ""}/>`;
    }
    p.rooms.forEach((r) => {
      s += `<g data-id="${r.id}" data-k="room" ${mute(room!==r)}><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="url(#pf-${fl(r.fl).id})" ${!o.print && p.bg && p.bg.show !== false ? 'fill-opacity="0.72"' : ""}/><rect x="${r.x + 9}" y="${r.y + 9}" width="${Math.max(1, r.w - 18)}" height="${Math.max(1, r.h - 18)}" fill="none" stroke="${wl(r.wl).c}" stroke-width="6" ${r.wl === "wW" ? 'stroke-opacity="0"' : ""}/></g>`;
    });
    if(!o.print){
      const lines=Array.from({length:9},(_,i)=>`M${10+i*10} 0v100M0 ${10+i*10}h100`).join('');
      s+=`<defs><pattern id="grid24" width="100" height="100" patternUnits="userSpaceOnUse">
        <path d="${lines}" stroke="#ECEBE7" stroke-width=".65" vector-effect="non-scaling-stroke"/>
        <path d="M0 0H100V100H0Z" fill="none" stroke="#D9D7D1" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
        </pattern></defs><rect x="${vb.x-vb.w}" y="${vb.y-vb.h}" width="${3*vb.w}" height="${3*vb.h}" fill="url(#grid24)" opacity=".7" pointer-events="none"/>`;
    }
    p.rooms.forEach((r) => (s += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="none" stroke="#1C1C1A" stroke-width="10" pointer-events="none"/>`));
    p.ops.forEach((q) => (s += `<g data-id="${q.id}" data-k="op" ${room&&!touches(room,opBox(q))?'pointer-events="none"':""}>${opSvg(q, o.print)}<rect x="${opBox(q).x}" y="${opBox(q).y}" width="${opBox(q).w}" height="${opBox(q).h}" fill="transparent"/></g>`));
    p.items.forEach((i, n) => {
      const q = ibox(i);
      s += `<g data-id="${i.id}" data-k="item" ${mute(room&&!touches(room,q))} transform="translate(${i.x} ${i.y}) rotate(${i.r || 0}) scale(${i.mirror?-1:1} 1)"><g transform="translate(${-i.w / 2} ${-i.d / 2})">${furnSvg(i.k, i.w, i.d)}</g></g>`;
      if (o.nums) s += `<circle cx="${i.x}" cy="${i.y}" r="${fs * 0.75}" fill="#16202f"/><text x="${i.x}" y="${i.y + fs * 0.28}" font-size="${fs * 0.8}" fill="#fff" text-anchor="middle" font-weight="700">${n + 1}</text>`;
      void q;
    });
    p.lts.forEach((l) => {
      s += `<g data-id="${l.id}" data-k="lt" ${mute(room&&!touches(room,ibox(l)))} transform="translate(${l.x} ${l.y}) rotate(${l.r || 0})"><g transform="translate(${-l.w / 2} ${-l.d / 2})">${furnSvg(l.k, l.w, l.d)}</g></g>`;
    });
    p.rooms.forEach((r) => {
      const big = Math.min(r.w, r.h) > fs * 3;
      const label=!o.print && !mode && !room;
      const occupied=label && p.items.some(i=>touches(ibox(i),{x:r.x+r.w/2-fs,y:r.y+r.h/2-fs,w:2*fs,h:2*fs}));
      const offset=occupied && big ? fs*1.5-r.h/2 : 0;
      s += `<g transform="translate(0 ${offset})" ${mute(room!==r)} pointer-events="none" font-size="${fs}" text-anchor="middle"><text ${label?'data-focus="'+esc(r.id)+'" pointer-events="bounding-box"':""} x="${r.x + r.w / 2}" y="${r.y + r.h / 2 - (big ? fs * 0.2 : -fs * 0.3)}" font-weight="700" fill="#1C1C1A" paint-order="stroke" stroke="#ffffff" stroke-width="${fs * 0.25}">${esc(r.n)}</text>${big ? `<text x="${r.x + r.w / 2}" y="${r.y + r.h / 2 + fs * 0.95}" font-size="${fs * 0.72}" fill="#1C1C1A" paint-order="stroke" stroke="#ffffff" stroke-width="${fs * 0.2}">${f1(m2(r.w, r.h))}㎡${o.print ? ` · ${f1(r.w / 100)}×${f1(r.h / 100)}m` : ""}</text>` : ""}</g>`;
    });
    if(!o.print) for(const q of p.ops) {
      if(!room || touches(room,opBox(q)))
        s+=`<g pointer-events="none">${opSvg(q,false)}</g>`;
    }
    if (p.rooms.length) {
      const y0 = b.y - fs * 2.2,
        x0 = b.x - fs * 2.2;
      s += `<g stroke="#696966" stroke-width="${fs * 0.06}" fill="none" pointer-events="none"><path d="M${b.x} ${y0}H${b.x + b.w}M${b.x} ${y0 - fs * 0.4}V${y0 + fs * 0.4}M${b.x + b.w} ${y0 - fs * 0.4}V${y0 + fs * 0.4}M${x0} ${b.y}V${b.y + b.h}M${x0 - fs * 0.4} ${b.y}H${x0 + fs * 0.4}M${x0 - fs * 0.4} ${b.y + b.h}H${x0 + fs * 0.4}"/></g><g font-size="${fs * 0.9}" font-weight="600" fill="#1C1C1A" text-anchor="middle" pointer-events="none"><text x="${b.x + b.w / 2}" y="${y0 - fs * 0.4}">${Math.round(b.w).toLocaleString("ko-KR")} cm</text><text x="${x0 - fs * 0.4}" y="${b.y + b.h / 2}" transform="rotate(-90 ${x0 - fs * 0.4} ${b.y + b.h / 2})">${Math.round(b.h).toLocaleString("ko-KR")} cm</text></g>`;
    }
    return s;
  }
  function selBox(p) {
    if (!sel) return null;
    const r = p.rooms.find((x) => x.id === sel);
    if (r) return { x: r.x, y: r.y, w: r.w, h: r.h, k: "room", o: r };
    const i = p.items.find((x) => x.id === sel);
    if (i) return { ...ibox(i), k: "item", o: i };
    const l = p.lts.find((x) => x.id === sel);
    if (l) return { ...ibox(l), k: "lt", o: l };
    const q = p.ops.find((x) => x.id === sel);
    if (q) return { ...opBox(q), k: "op", o: q };
    sel = null;
    return null;
  }
  // V0.3.3: axis-aligned footprints (editor supports quarter turns).
  const overlap33 = (a,b) => Math.min(a.x+a.w,b.x+b.w)>Math.max(a.x,b.x) && Math.min(a.y+a.h,b.y+b.h)>Math.max(a.y,b.y);
  function doorHit33(o,b) {
    if(o.t!=="door") return false;
    const d=o.fl?-1:1;
    const u=o.o==="h"?[b.x-o.x,b.x+b.w-o.x]:[b.y-o.y,b.y+b.h-o.y];
    if(o.hinge) for(let i=0;i<u.length;i++)u[i]=o.len-u[i];
    const v=o.o==="h"?[d*(b.y-o.y),d*(b.y+b.h-o.y)]:[d*(b.x-o.x),d*(b.x+b.w-o.x)];
    if(Math.max(...u)<=0||Math.max(...v)<=0) return false;
    return Math.hypot(Math.max(0,Math.min(...u)),Math.max(0,Math.min(...v)))<o.len;
  }
  function gaps33(a, rooms, boxes) {
    const best = new Map();
    function consider(vertical, sign, edge, lo, hi, wall, overlap = false) {
      const start = vertical ? a.y : a.x;
      const from = start + (sign > 0 ? (vertical ? a.h : a.w) : 0);
      const cross = vertical ? a.x : a.y;
      lo = Math.max(lo, cross);
      hi = Math.min(hi, cross + (vertical ? a.w : a.h));
      if (hi <= lo) return;
      const d = overlap ? -1 : Math.max(0, sign * (edge - from));
      const key = sign * (vertical ? 2 : 1);
      if (best.has(key) && best.get(key).d <= d) return;
      best.set(key, {vertical, sign, from, mid:(lo + hi) / 2, d, wall});
    }
    // 벽 중심선 양쪽으로 5cm씩 차지한다. 동거리에서는 벽을 우선한다.
    for (const r of rooms) {
      for (const x of [r.x, r.x+r.w]) {
        const sign = x < a.x+a.w/2 ? -1 : 1;
        consider(false, sign, x-sign*5, r.y, r.y+r.h, true);
      }
      for (const y of [r.y, r.y+r.h]) {
        const sign = y < a.y+a.h/2 ? -1 : 1;
        consider(true, sign, y-sign*5, r.x, r.x+r.w, true);
      }
    }
    for (const b of boxes) {
      const dx = b.x+b.w/2-a.x-a.w/2, dy = b.y+b.h/2-a.y-a.h/2;
      const overlap = overlap33(a,b);
      // 겹친 경우 분리하는 데 필요한 이동량이 작은 축에 한 번만 표시한다.
      if (overlap ? (a.w+b.w)/2-Math.abs(dx) <= (a.h+b.h)/2-Math.abs(dy)
                  : b.x >= a.x+a.w || b.x+b.w <= a.x) {
        consider(false, dx < 0 ? -1 : 1, dx < 0 ? b.x+b.w : b.x, b.y, b.y+b.h, false, overlap);
      } else {
        consider(true, dy < 0 ? -1 : 1, dy < 0 ? b.y+b.h : b.y, b.x, b.x+b.w, false, overlap);
      }
    }
    return [...best.values()];
  }

  function distanceSvg33(gaps, scale, finger) {
    let lines = "", labels = "";
    const used = [];
    for (const {vertical, sign, from, mid, d, wall} of gaps) {
      const color = d < 0 || (checks33 && d>0 && d<60) ? "#FF5A36" : wall ? "#FF5A36" : "#1C1C1A";
      const center = from + sign*Math.max(0,d)/2;
      const x = vertical ? mid : center, y = vertical ? center : mid;
      if (d > 0) {
        const half = d/(2*scale), tip = Math.min(6,half);
        const arrows = wall ? "" : `M${-half+tip} -3L${-half} 0l${tip} 3M${half-tip} -3L${half} 0l${-tip} 3`;
        lines += `<path transform="translate(${x} ${y}) rotate(${vertical?90:0}) scale(${scale})" d="M${-half} 0H${half}${arrows}" fill="none" stroke="${color}" stroke-width="2" ${wall?'stroke-dasharray="5 3"':""}/>`;
      }
      const lx = clamp(x+(vertical?30:0)*scale,vb.x+26*scale,vb.x+vb.w-26*scale);
      let ly = y-(vertical?0:13)*scale;
      for (const offset of [0,-22,22,-44,44,-66,66,-88,88]) {
        const cy = ly+offset*scale;
        if (cy < vb.y+10*scale || cy > vb.y+vb.h-10*scale) continue;
        if (finger && Math.abs(lx-finger.x)<56*scale && Math.abs(cy-finger.y)<45*scale) continue;
        if (used.some(p=>Math.abs(p.x-lx)<52*scale && Math.abs(p.y-cy)<20*scale)) continue;
        ly = cy;
        break;
      }
      used.push({x:lx,y:ly});
      if (Math.hypot(lx-x,ly-y)>32*scale)
        lines += `<path d="M${x} ${y}L${lx} ${ly}" stroke="${color}" stroke-width="${scale}"/>`;
      labels += `<text x="${lx}" y="${ly+4*scale}" font-size="${12*scale}" font-weight="700" text-anchor="middle" fill="${color}" stroke="white" stroke-width="${3*scale}" paint-order="stroke">${d<0?"겹침":Math.round(d)+"cm"}</text>`;
    }
    return `<g pointer-events="none">${lines}${labels}</g>`;
  }
  let checks33=true, measure33=true;
  function inspect33(p,sb,fs){
    let out="", narrow=0, pairs=0, doors=0, outside=0; const bad=new Set();
    const items=p.items.filter(i=>i.k!=="rug");
    const room=focused();
    if(checks33){
      const SEAT=["dchair","chair","diningChair","lounge","stool","bench"], TABLE=["desk","kidDesk","bigDesk","dine2","roundDining","dine4","dine6","island","ctable","side"];
      const okPair=(a,b)=>(SEAT.includes(a.k)&&TABLE.includes(b.k))||(SEAT.includes(b.k)&&TABLE.includes(a.k));
      items.forEach((i,n)=>{const b=ibox(i);
        items.slice(n+1).forEach(j=>{if(!okPair(i,j)&&overlap33(b,ibox(j))){pairs++;bad.add(i);bad.add(j);}});
        const obstacles=items.filter(j=>j!==i&&!okPair(i,j)).map(ibox);
        if(gaps33(b,p.rooms,obstacles).some(g=>g.d>0&&g.d<60)){
          narrow++;bad.add(i);
        }
        if(p.ops.some(o=>doorHit33(o,b))){doors++;bad.add(i);}
        if(p.rooms.length&&!p.rooms.some(r=>b.x>=r.x&&b.y>=r.y&&b.x+b.w<=r.x+r.w&&b.y+b.h<=r.y+r.h)){outside++;bad.add(i);}
      });
      bad.forEach(i=>{const b=ibox(i);if(room&&!touches(room,b))return;out+=`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="#FF5A36" stroke-width="${fs*.16}" pointer-events="none"/>`;});
    }
    const parts=[pairs?`겹침 ${pairs}쌍`:"",narrow?`통로 60cm 미만 · 가구 ${narrow}개`:"",doors?`문 열림 반경 내 가구 ${doors}개`:"",outside?`방 밖 가구 ${outside}개`:""].filter(Boolean);
    $("warn33").textContent=checks33?(parts.length?parts.join(" · "):"문제 없음"):"충돌 경고 꺼짐";
    $("warn33").classList.toggle("bad33",checks33&&parts.length>0);
    if(measure33&&sb&&sb.k==="item"){
      const gaps = gaps33(sb, p.rooms, items.filter(i=>i!==sb.o).map(ibox));
      const scale = Math.max(vb.w/Math.max(1,cv.clientWidth), vb.h/Math.max(1,cv.clientHeight));
      out += distanceSvg33(gaps, scale, drag?.finger);
    }
    return out;
  }
  $("check33").onclick=()=>{checks33=!checks33;$("check33").setAttribute("aria-pressed",checks33);draw();};
  $("measure33").onclick=()=>{measure33=!measure33;$("measure33").setAttribute("aria-pressed",measure33);draw();};
  $("lock33").onclick=()=>{const sb=selBox(P());if(sb&&sb.k==="item")commit(()=>sb.o.locked=!sb.o.locked);};
  let moveFrame = null;
  let recentSignature;
  const issues = new Map();
  function showIssue(part, message, error) {
    if (error && !issues.has(part)) console.error(part,error);
    if (message) issues.set(part,message);
    else issues.delete(part);
    let box = $("renderIssue");
    if (!box && issues.size) {
      box = document.createElement("div");
      box.id = "renderIssue";
      box.setAttribute("role","status");
      document.body.append(box);
    }
    if (box) box.textContent = [...issues.values()].join(" ");
  }
  function draw() {
    try {
      if (![vb.x,vb.y,vb.w,vb.h].every(Number.isFinite) || vb.w<=0 || vb.h<=0)
        vb = {x:0,y:0,w:1200,h:900};
      if (!Number.isFinite(fitW) || fitW<=0) fitW = vb.w;
      const pct = Math.round(fitW/vb.w*100);
      $("zPct").textContent = (Number.isFinite(pct) && pct>0 ? pct : 100)+"%";
      drawCanvas();
      showIssue("도면");
    } catch (error) {
      showIssue("도면","도면 표시 오류 · 기본 윤곽만 표시해요.",error);
      const p = P();
      if (!p) return;
      cv.setAttribute("viewBox", [vb.x,vb.y,vb.w,vb.h].join(" "));
      cv.innerHTML = [...p.rooms,...p.items.map(ibox)].map(b =>
        `<rect x="${esc(b.x)}" y="${esc(b.y)}" width="${esc(b.w)}" height="${esc(b.h)}" fill="none" stroke="#1C1C1A" stroke-width="3"/>`).join("");
      if (tab==="furn" && !$("furnList")?.childElementCount) basicFurniture();
    }
  }
  function drawCanvas() {
    if (moveFrame !== null) cancelAnimationFrame(moveFrame);
    moveFrame = null;
    const p = P();
    if (!p) return;
    const room=focused();
    if(focusId&&!room)return leaveRoom();
    $("plans").textContent=(p.variant||"A")+"안 · A/B 비교";
    refreshRooms(p);
    if(room&&!drag){
      const box=selBox(p);
      if(box && (box.k==="room" ? box.o!==room : !touches(room,box)))sel=null;
      if(group)for(const i of members())if(!touches(room,ibox(i)))group.delete(i.id);
    }
    if (tab === "furn" && $("furnList") && recentSignature !== recentKeys(p).join(",")) renderFurniture();
    const fs = Math.max(10, Math.min(vb.w, vb.h * 1.4) / 34);
    let s = planBody(p, { fs });
    const sb = selBox(p);
    if(sb?.k!=="item"||sb.o.locked||!group?.has(sel))group=null;
    for(const i of members()){
      if(i.id===sel)continue;
      const b=ibox(i);
      s+=`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="#FF5A36" stroke-width="${fs*.2}" pointer-events="none"/>`;
    }
    if (sb) {
      s += `<rect x="${sb.x - 4}" y="${sb.y - 4}" width="${sb.w + 8}" height="${sb.h + 8}" fill="none" stroke="#FF5A36" stroke-width="${fs * 0.18}" stroke-dasharray="${fs * 0.5} ${fs * 0.3}" pointer-events="none"/>`;
      if (sb.k !== "op") s += `<g pointer-events="none"><rect x="${sb.x + sb.w / 2 - fs * 2.6}" y="${sb.y - fs * 1.9}" width="${fs * 5.2}" height="${fs * 1.3}" rx="${fs * 0.65}" fill="#1C1C1A"/><text x="${sb.x + sb.w / 2}" y="${sb.y - fs * 0.95}" font-size="${fs * 0.72}" fill="#fff" text-anchor="middle" font-weight="700">${Math.round(sb.k === "room" ? sb.w : sb.o.w)}×${Math.round(sb.k === "room" ? sb.h : sb.o.d)}</text></g>`;
    }
    if (temp && temp.t === "rect") s += `<rect x="${temp.x}" y="${temp.y}" width="${temp.w}" height="${temp.h}" fill="rgba(255,90,54,.15)" stroke="#FF5A36" stroke-width="${fs * 0.15}" stroke-dasharray="${fs * 0.4} ${fs * 0.3}"/><text x="${temp.x + temp.w / 2}" y="${temp.y + temp.h / 2}" font-size="${fs}" text-anchor="middle" fill="#1C1C1A" font-weight="700">${Math.round(temp.w)}×${Math.round(temp.h)}</text>`;
    if (temp && temp.t === "cal" && temp.pts.length) {
      const [a, b2] = temp.pts;
      s += `<g fill="#fff" stroke="#696966" stroke-width="${fs * 0.18}">${b2 ? `<path d="M${a.x} ${a.y}L${b2.x} ${b2.y}" fill="none"/>` : ""}<circle cx="${a.x}" cy="${a.y}" r="${fs * 0.45}"/>${b2 ? `<circle cx="${b2.x}" cy="${b2.y}" r="${fs * 0.45}"/>` : ""}</g>`;
    }
    s += inspect33(p,sb,fs);
    cv.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    cv.innerHTML = s;
    $("pName").textContent = p.name;
    const a = area(p);
    $("pArea").textContent = a ? f1(a) + "㎡" : "";
    $("bUndo").disabled = !undo.length;
    $("bRedo").disabled = !redo.length;
    $("bBg").hidden = !p.bg;
    $("bBg").setAttribute("aria-pressed", String(!p.bg || p.bg.show !== false));
    drawSel(sb);
  }
  function drawSel(sb) {
    $("itemTools").hidden=sb?.k!=="item"||!!sb.o.locked;
    $("multiItem").setAttribute("aria-pressed",String(!!group));
    $("multiItem").textContent=group?`선택 완료 (${members().length})`:"다중선택";
    $("alignX").hidden=$("alignY").hidden=members().length<2;
    $("mirrorItem").hidden=$("wallItem").hidden=!!group;
    $("mirrorItem").setAttribute("aria-pressed",String(!!sb?.o.mirror));
    const opening=sb?.k==="op";
    $("selbar").classList.toggle("opening",opening);
    $("opActions").hidden=!opening;
    $("opFlip").hidden=$("opHinge").hidden=!opening||sb.o.t!=="door";
    if($("opList")){
      const html=P().ops.filter(o=>!focused()||touches(focused(),opBox(o))).map((o,i)=>`<button type="button" data-opening="${esc(o.id)}">${i+1}. ${o.t==="door"?"문":o.t==="win"?"창":"개방 통로"} ${o.len}cm</button>`).join("");
      if($("opList").innerHTML!==html)$("opList").innerHTML=html;
    }
    $("selbar").hidden = !sb;
    if (!sb) return;
    const o = sb.o;
    $("selName").textContent = sb.k === "room" ? o.n : sb.k === "op" ? (o.t === "open" ? "개방 통로" : o.t === "door" ? "문" : "창") : o.n;
    $("selSize").textContent =
      sb.k === "room"
        ? `${Math.round(o.w)} × ${Math.round(o.h)} cm · ${f1(m2(o.w, o.h))}㎡ · ${fl(o.fl).n}`
        : sb.k === "op"
          ? `길이 ${o.len} cm`
          : `${o.w} × ${o.d} cm${sb.k==="item"?" · "+ownership[disposition(P(),o)]:""}${o.price ? " · " + won(o.price) : ""}`;
    $("sRot").hidden = sb.k === "room";
    $("sRot").setAttribute("aria-label", sb.k === "op" ? "문 여는 방향 바꾸기" : "90도 돌리기");
    $("sDup").hidden = sb.k === "op";
    const locked=sb.k==="item"&&!!o.locked;
    $("lock33").hidden=sb.k!=="item";
    $("lock33").setAttribute("aria-label",locked?"잠금 풀기":"잠그기");
    $("lock33").querySelector("path").setAttribute("d",locked?"M8 11V7a4 4 0 0 1 8 0v4":"M8 11V7a4 4 0 0 1 7.5-2");
    $("lock33").setAttribute("aria-pressed",locked);
    ["sRot","sEdit","sDel"].forEach(k=>$(k).disabled=locked);
    if(locked)$("selName").textContent+=" · 잠김";
  }
  function fit() {
    if(focused())return fitRoom(focused());
    const p = P(),
      b = bounds(p),
      r = cv.getBoundingClientRect(),
      ar = (r.width || 360) / (r.height || 400),
      pad = Math.max(b.w, b.h) * 0.16 + 60;
    let w = b.w + pad * 2,
      h = b.h + pad * 2;
    if (w / h > ar) h = w / ar;
    else w = h * ar;
    vb = { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2 - h * 0.05, w, h };
    fitW = w;
    draw();
  }
  function zoomAt(f, cx, cy) {
    const nw = clamp(vb.w / f, fitW / (focusId ? 60 : 8), fitW * 4),
      k = nw / vb.w;
    vb = { x: cx - (cx - vb.x) * k, y: cy - (cy - vb.y) * k, w: nw, h: vb.h * k };
    draw();
  }

  /* ---------- 손가락 조작 ---------- */
  const pts = new Map();
  let drag = null;
  function toCm(e) {
    const r = cv.getBoundingClientRect(),
      s = Math.max(vb.w / r.width, vb.h / r.height),
      ox = (r.width * s - vb.w) / 2,
      oy = (r.height * s - vb.h) / 2;
    return { x: vb.x - ox + (e.clientX - r.left) * s, y: vb.y - oy + (e.clientY - r.top) * s, s };
  }
  cv.addEventListener("pointerdown", (e) => {
    cv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = P(),
      c = toCm(e);
    if (pts.size === 2) {
      if(drag?.t==="move" && drag.moved){
        undo.push(drag.before);
        redo=[];
        delete p.sample;
        persist();
      }
      const [a, b] = [...pts.values()];
      drag = { t: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y), vb: { ...vb } };
      temp = mode === "draw" ? null : temp;
      return;
    }
    if (mode === "cal") {
      temp.pts.push({ x: c.x, y: c.y });
      draw();
      if (temp.pts.length === 2) calAsk();
      return;
    }
    if (mode === "draw") {
      drag = { t: "rect", x0: snap(c.x, 10), y0: snap(c.y, 10) };
      temp = { t: "rect", x: drag.x0, y: drag.y0, w: 0, h: 0 };
      return;
    }
    const g=e.target.closest("[data-id]");
    let id=g?.dataset.id, k=g?.dataset.k;
    // 화면 거리로 가장 가까운 개구부를 찾는다. 가구 탭에서는 가구 중심부를 보호한다.
    let nearest=22*c.s;
    if(tab!=="open" && (k==="item"||k==="lt"))nearest=Math.min(nearest,8);
    for(const o of p.ops){
      if(focused()&&!touches(focused(),opBox(o)))continue;
      const h=o.o==="h", u=h?c.x-o.x:c.y-o.y, v=h?c.y-o.y:c.x-o.x;
      const distance=Math.hypot(u-clamp(u,0,o.len),v);
      if(distance<=nearest || (nearest>0 && (tab==="open"||k==="room") && doorHit33(o,{...c,w:1,h:1}))){
        nearest=distance<=nearest?distance:0;
        id=o.id; k="op";
      }
    }
    if(k==="op"){sel=id;group=null;}
    const movable = id && (id === sel || group?.has(id)) && (k !== "room" || tab === "room") && !(k === "item" && p.items.find(x=>x.id===id)?.locked);
    if (movable) {
      const o = k === "room" ? p.rooms.find((x) => x.id === id) : k === "item" ? p.items.find((x) => x.id === id) : k === "lt" ? p.lts.find((x) => x.id === id) : p.ops.find((x) => x.id === id);
      drag = { t: "move", others:members().filter(i=>i!==o).map(i=>[i,i.x,i.y]), id, k, c0: c, o0: { x: o.x, y: o.y, o:o.o, len:o.len }, moved: false, before: JSON.stringify(p) };
    } else drag = { t: "pan", focus:k==="room"?e.target.dataset.focus:null, c0: { x: e.clientX, y: e.clientY }, vb0: { ...vb }, id, k, moved: false };
  });
  cv.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!drag) return;
    const p = P();
    if (drag.t === "pinch" && pts.size === 2) {
      const [a, b] = [...pts.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y),
        f = d / drag.d,
        r = cv.getBoundingClientRect();
      const cxp = (a.x + b.x) / 2,
        cyp = (a.y + b.y) / 2;
      vb = { ...drag.vb };
      const c = toCm({ clientX: cxp, clientY: cyp });
      const nw = clamp(drag.vb.w / f, fitW / (focusId ? 60 : 8), fitW * 4),
        k = nw / drag.vb.w;
      vb = { x: c.x - (c.x - drag.vb.x) * k, y: c.y - (c.y - drag.vb.y) * k, w: nw, h: drag.vb.h * k };
      void r;
      draw();
      return;
    }
    if (drag.t === "rect") {
      const c = toCm(e),
        x1 = snap(c.x, 10),
        y1 = snap(c.y, 10);
      temp = { t: "rect", x: Math.min(drag.x0, x1), y: Math.min(drag.y0, y1), w: Math.abs(x1 - drag.x0), h: Math.abs(y1 - drag.y0) };
      draw();
      return;
    }
    if (drag.t === "pan") {
      const r = cv.getBoundingClientRect(),
        s = Math.max(vb.w / r.width, vb.h / r.height),
        dx = e.clientX - drag.c0.x,
        dy = e.clientY - drag.c0.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      if (drag.moved) {
        vb = { ...vb, x: drag.vb0.x - dx * s, y: drag.vb0.y - dy * s };
        draw();
      }
      return;
    }
    if (drag.t === "move") {
      const c = toCm(e),
        dx = c.x - drag.c0.x,
        dy = c.y - drag.c0.y;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < c.s * 6) return;
      drag.moved = true;
      const o = drag.k === "room" ? p.rooms.find((x) => x.id === drag.id) : drag.k === "item" ? p.items.find((x) => x.id === drag.id) : drag.k === "lt" ? p.lts.find((x) => x.id === drag.id) : p.ops.find((x) => x.id === drag.id);
      if (!o) return;
      o.x = snap(drag.o0.x + dx, drag.k === "room" ? 10 : 5);
      o.y = snap(drag.o0.y + dy, drag.k === "room" ? 10 : 5);
      if(drag.k==="op"){
        o.o=drag.o0.o;
        o.len=drag.o0.len;
        snapOp(p,o,focused()?[focused()]:p.rooms);
      }
      for(const [i,x,y] of drag.others){
        i.x=x+o.x-drag.o0.x;
        i.y=y+o.y-drag.o0.y;
      }
      drag.finger = c;
      if (moveFrame === null) moveFrame = requestAnimationFrame(() => {
        moveFrame = null;
        draw();
      });
    }
  });
  function up(e) {
    pts.delete(e.pointerId);
    if (!drag) return;
    const p = P(),
      d = drag;
    if (d.t === "pinch") {
      if (pts.size < 2) drag = null;
      return;
    }
    drag = null;
    if (d.t === "rect") {
      const t = temp;
      temp = null;
      if (t && t.w >= 60 && t.h >= 60) addRoomDlg(t);
      else draw();
      return;
    }
    if(e.type==="pointercancel"&&!d.moved)return;
    if(!d.moved && d.focus)return enterRoom(d.focus);
    if(!d.moved && group && d.k==="item"){
      if(p.items.find(i=>i.id===d.id)?.locked)return toast("잠긴 가구는 선택에서 제외돼요");
      if(group.has(d.id))group.delete(d.id);
      else group.add(d.id);
      sel=group.values().next().value||null;
      return draw();
    }
    if (d.t === "pan") {
      if (!d.moved) {
        sel = d.id || null;
        if (d.k === "room" && tab !== "room" && tab !== "mat") sel = null;
        if (sel && d.k && tabFor(d.k) !== tab && !(d.k === "room" && tab === "mat")) setTab(tabFor(d.k), true);
        draw();
        if (tab === "mat") rTray();
      }
      return;
    }
    if(d.k==="op" && !d.moved){
      if(tab!=="open")setTab("open",true);
      return draw();
    }
    if (d.t === "move" && d.moved) {
      delete p.sample;
      syncRooms(p,JSON.parse(d.before));
      undo.push(d.before);
      redo = [];
      persist();
      draw();
    }
  }
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  cv.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const c = toCm(e);
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, c.x, c.y);
    },
    { passive: false },
  );
  const tabFor = (k) => (k === "room" ? "room" : k === "op" ? "open" : k === "lt" ? "light" : "furn");
  /* 문·창은 가장 가까운 벽에 붙인다 */
  function snapOp(p, o, rooms=p.rooms) {
    if (!o) return;
    let best = null;
    rooms.forEach((r) => {
      [
        ["h", r.y, r.x, r.x + r.w],
        ["h", r.y + r.h, r.x, r.x + r.w],
        ["v", r.x, r.y, r.y + r.h],
        ["v", r.x + r.w, r.y, r.y + r.h],
      ].forEach(([or, at, a, b]) => {
        const cx = o.o === "h" ? o.x + o.len / 2 : o.x,
          cy = o.o === "h" ? o.y : o.y + o.len / 2;
        const along = or === "h" ? cx : cy,
          perp = or === "h" ? cy : cx;
        const dist = Math.abs(perp - at) + Math.max(0, a - along, along - b);
        if (!best || dist < best.d || (dist===best.d && or===o.o && best.or!==o.o)) best = { d: dist, or, at, a, b };
      });
    });
    if (!best) return;
    const h=best.or==="h", axis=h?"x":"y";
    const mid=o[axis]+(o.o===best.or?o.len/2:0);
    o.o=best.or;
    o.len=Math.min(o.len,best.b-best.a);
    o[h?"y":"x"]=best.at;
    o[axis]=clamp(best.d===0?mid-o.len/2:snap(mid-o.len/2,5),best.a,best.b-o.len);
    return {...best,axis};
  }
  const center = () => ({ x: snap(vb.x + vb.w / 2, 5), y: snap(vb.y + vb.h / 2, 5) });

  /* ---------- 아래 도구 ---------- */
  function setTab(t, keep) {
    tab = t;
    if (!keep && mode) endMode();
    document.querySelectorAll(".tools [data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
    setPanel(true);
    rTray();
  }
  const miniSvg = (k, w, h) => {
    const s = Math.max(w, h),
      W = 64,
      H = 44,
      k2 = Math.min((W - 6) / w, (H - 6) / h);
    void s;
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g transform="translate(${(W - w * k2) / 2} ${(H - h * k2) / 2}) scale(${k2})">${furnSvg(k, w, h)}</g></svg>`;
  };
  let furnQuery = "";
  const furnText = value => value.toLowerCase().replace(/\s/g, "").replace(/쇼파/g, "소파");
  function recentKeys(p) {
    const keys = new Set();
    for (let i = p.items.length - 1; i >= 0; i--) keys.add(p.items[i].k);
    return [...keys];
  }
  const categories = [...new Set(FURN.map(f=>f.cat))];
  const extras = {
    "침실":["desk","dchair","side","rug","floorLamp"],
    "거실":["cab","plant","shelf"],
    "서재/아이방":["single","lowShelf","drawers","rug"],
    "가전/생활":["fridge","kimchi","floorLamp"],
    "주방":["cab","stool"], "취미":["audioCab","desk"]
  };
  const catalog = () => FURN.concat(D.custom || []);
  const types = [
    ["테이블",/ctable|^side$/],["의자",/chair|lounge|stool|bench/i],
    ["소파",/sofa|module|chaise/],["침대",/bed|single|bunk/i],
    ["책상",/desk/i],["식탁",/dine|roundDining/],["냉장고",/fridge|kimchi/],
    ["수납",/shelf|cab|drawers|ward|hanger/i],["세탁",/washer|dryer|styler/],
    ["운동",/bike|treadmill/]
  ];
  const kind = f => f.mine ? (cat==="내 가구" ? f.cat : "직접 등록") : types.find(([,re])=>re.test(f.k))?.[0] || f.n;
  let detail = "전체";
  const ownership = {keep:"기존 가구", buy:"신규 구매", dispose:"처분"};
  const linkedBuy = (p,i) => buys41(p).find(x=>x.item41===i.id);
  const disposition = (p,i) => linkedBuy(p,i) ? "buy" : i.use==="dispose" ? "dispose" : "keep";
  const productUrl = v => /^https?:\/\//i.test(v || "") ? v : "";
  const photoSrc = v => /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(v || "") ? v : "";
  function productFields(i, use){
    const url=productUrl(i.url), photo=photoSrc(i.photo);
    return `<div class="row"><label class="f">구분<select name="useItem">${Object.entries(ownership).map(([k,v])=>`<option value="${k}" ${k===use?"selected":""}>${v}</option>`).join("")}</select></label>
      <label class="f">가격(원)<input name="price" inputmode="numeric" value="${money41(i.price)||""}" placeholder="1290000"></label></div>
      <label class="f">상품 링크<input type="url" name="urlItem" pattern="https?://.+" placeholder="https://" value="${esc(url)}"></label>
      ${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">상품 페이지 열기</a>`:""}
      <div class="row"><img class="productPic" id="productPreview" alt="상품 사진" ${photo?`src="${photo}"`:"hidden"}>
      <label class="f">상품 사진<input type="file" accept="image/jpeg,image/png,image/webp" name="photoItem"></label>
      <button type="button" class="sec" id="clearPhoto">삭제</button></div>
      <p class="note">신규 구매만 구매 목록과 예정액에 반영돼요. 결제 기록은 지출에 남아요.</p>`;
  }
  $("dlgB").addEventListener("change",async e=>{
    const input=e.target;
    if(input.name!=="photoItem" || !input.files.length)return;
    const file=input.files[0], preview=$("productPreview");
    input.setCustomValidity("사진을 처리하고 있어요.");
    try{
      const img=await loadImg(file), c=document.createElement("canvas");
      if(input.files[0]!==file)return;
      const scale=Math.min(1,320/Math.max(img.width,img.height));
      c.width=Math.max(1,img.width*scale);
      c.height=Math.max(1,img.height*scale);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      preview.src=c.toDataURL("image/jpeg",.75);
      preview.hidden=false;
      input.setCustomValidity("");
    }catch{
      if(input.files[0]===file)input.setCustomValidity("사진을 다시 선택하거나 삭제해 주세요.");
    }
  });
  $("dlgB").addEventListener("click",e=>{
    if(e.target.id!=="clearPhoto")return;
    const input=$("dlgF").elements.photoItem;
    input.value="";
    input.setCustomValidity("");
    $("productPreview").hidden=true;
  });
  function productData(f){
    const preview=$("productPreview");
    return {use:f.useItem.value,price:money41(f.price.value),url:productUrl(f.urlItem.value.trim()),photo:preview.hidden?"":preview.src};
  }
  function placeFurniture(f){
    const id=uid();
    const item={id,k:f.k,n:f.n,...center(),w:f.w,d:f.d,r:0,memo:"",
      price:f.price||0,url:f.url||"",photo:f.photo||"",use:f.use};
    commit(p=>{
      p.items.push(item);
      if(item.use==="buy")syncFurniture(p,item);
    });
    sel=id;
    draw();
  }
  function unlinkFurniture(p,id){
    p.buys41=buys41(p).filter(x=>x.item41!==id);
  }
  function syncFurniture(p,i){
    const x=linkedBuy(p,i);
    if(i.use!=="buy")return unlinkFurniture(p,i.id);
    if(!x)p.buys41=[...buys41(p),buyFromItem41(p,i)];
    else if(!paid41(p,x))Object.assign(x,{title:i.n,amount:i.price});
  }
  function syncRooms(p,before){
    for(const x of buys41(p)){
      const i=p.items.find(i=>i.id===x.item41);
      const old=before.items.find(i=>i.id===x.item41);
      if(!i||!old||paid41(p,x))continue;
      const room=roomAt(p,i.x,i.y)?.id||"";
      if(room!==(roomAt(before,old.x,old.y)?.id||""))x.room=room;
    }
  }
  function registerItem(){
    dlg("내 가구 등록", `<label class="f">이름<input name="titleItem" required maxlength="32"></label>
      <label class="f">가로(cm)<input name="widthItem" type="number" min="1" max="3000" step="0.1" required></label>
      <label class="f">깊이(cm)<input name="depthItem" type="number" min="1" max="3000" step="0.1" required></label>
      <label class="f">대분류<select name="categoryItem">${categories.map(c=>`<option>${c}</option>`).join("")}</select></label>${productFields({},"buy")}<button class="pri" value="ok">등록하고 배치</button>`, fields=>{
      const n=fields.titleItem.value.trim();
      if(!n){toast("이름을 입력해 주세요");return false;}
      const item={k:"own"+uid(),n,w:+fields.widthItem.value,d:+fields.depthItem.value,cat:fields.categoryItem.value,mine:true,...productData(fields)};
      (D.custom ||= []).push(item);
      placeFurniture(item);
      detail="전체";
      rTray();
    });
  }
  function basicFurniture() {
    const list = $("furnList") || $("tray");
    list.innerHTML = '<div class="grid">' + FURN.map(f =>
      `<button type="button" class="it" data-add="${esc(f.k)}"><b>${esc(f.n)}</b><span>${f.w}×${f.d}</span></button>`).join("") + "</div>";
  }
  function renderFurniture() {
    try {
      furnitureCards();
      showIssue("가구");
    } catch (error) {
      showIssue("가구","가구 표시 오류 · 기본 목록을 표시해요.",error);
      basicFurniture();
    }
  }
  function furnitureCards() {
    const query = furnText(furnQuery);
    const pool = catalog().filter(f=>cat==="전체" || (cat==="내 가구" ? f.mine : f.cat===cat || extras[cat]?.includes(f.k)));
    const list = query ? catalog().filter(f=>furnText(f.n).includes(query)) :
      pool.filter(f=>detail==="전체" || kind(f)===detail);
    const chips = ["전체", ...new Set(pool.map(kind))];
    $("details").innerHTML = query ? "" : (cat==="내 가구" ? '<button data-register>＋ 내 가구 등록</button>' : "") +
      (chips.length>2 ? chips.map(c=>`<button data-detail="${esc(c)}" aria-pressed="${detail===c}">${esc(c)}</button>`).join("") : "");
    const keys = recentKeys(P());
    recentSignature = keys.join(",");
    const recent = query ? [] : keys.map(k=>list.find(f=>f.k===k)).filter(Boolean).slice(0,5);
    const card = f => `<button type="button" class="it" data-add="${esc(f.k)}">${photoSrc(f.photo)?`<img class="productPic" src="${f.photo}" alt="">`:miniSvg(f.k, f.w, f.d)}<b>${esc(f.n)}</b><span>${f.w}×${f.d}</span></button>`;
    $("tray").querySelectorAll("[data-cat]").forEach(b =>
      b.setAttribute("aria-pressed", b.dataset.cat === (query ? "전체" : cat)));
    $("furnList").innerHTML = (recent.length ? `<b class="recent-title">최근 사용</b><div class="recent-furn">${recent.map(card).join("")}</div>` : "") +
      (list.length ? `<div class="grid">${list.map(card).join("")}</div>` : '<p class="note">검색 결과가 없어요.</p>');
  }
  function rTray() {
    try {
      renderTray();
      showIssue("패널");
    } catch (error) {
      showIssue("패널","패널 표시 오류 · 기본 가구 목록을 표시해요.",error);
      basicFurniture();
    }
  }
  function renderTray() {
    const p = P(),
      t = $("tray");
    if (tab === "furn") {
      const cats = ["전체", ...categories, "내 가구"];
      t.scrollTop=0;
      t.innerHTML = `<input class="furn-search" type="search" aria-label="전체 가구 검색" placeholder="전체 가구 검색" value="${esc(furnQuery)}">
        <div class="cats">${cats.map(c => `<button type="button" data-cat="${c}" aria-pressed="${c === cat}">${c}</button>`).join("")}</div>
        <div class="cats" id="details"></div><div id="furnList"></div><p class="note">가로×깊이(cm) · 배치 후 연필 버튼으로 크기를 바꿀 수 있어요.</p>`;
      t.querySelector(".furn-search").oninput = e => {
        furnQuery = e.target.value;
        renderFurniture();
      };
      renderFurniture();
      const active=t.querySelector('[data-cat][aria-pressed=true]');
      if(active)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-12;
    } else if (tab === "light") {
      t.innerHTML = `<div class="grid">${LIGHTS.map((f) => `<button type="button" class="it" data-addl="${f.k}">${miniSvg(f.k, Math.max(f.w, 30), Math.max(f.d, 30))}<b>${f.n}</b><span>${f.k === "down" ? "천장 매입" : f.w + "×" + f.d}</span></button>`).join("")}</div><p class="note">조명·에어컨·콘센트·스위치는 상담 자료에 개수로 정리돼요. 전기 설비는 위치 참고용이에요.</p>`;
    } else if (tab === "open") {
      t.innerHTML = `<div class="grid">${OPS.map((f, i) => `<button type="button" class="it" data-addo="${i}"><svg viewBox="0 0 64 44" aria-hidden="true">${f.t === "open" ? '<path d="M6 22H58" stroke="#698879" stroke-width="3" stroke-dasharray="6 4"/>' : f.t === "door" ? '<path d="M14 36H50" stroke="#1C1C1A" stroke-width="5"/><path d="M18 36V10" stroke="#1C1C1A" stroke-width="2.5"/><path d="M44 36A26 26 0 0 0 18 10" fill="none" stroke="#696966" stroke-width="1.5"/>' : `<path d="M${f.len > 200 ? 6 : 14} 22H${f.len > 200 ? 58 : 50}" stroke="#1C1C1A" stroke-width="9"/><rect x="${f.len > 200 ? 8 : 16}" y="19" width="${f.len > 200 ? 48 : 32}" height="6" fill="#E6E5E1" stroke="#696966"/>`}</svg><b>${f.n}</b><span>${f.len} cm</span></button>`).join("")}</div><p class="note">개방 통로는 두 방이 맞닿은 벽에 놓으세요. 놓은 뒤 벽 근처로 끌어다 놓으면 벽에 딱 붙어요. 설치한 항목을 누르면 편집할 수 있어요.</p><div class="cats" id="opList"></div>`;
      drawSel(selBox(p));
    } else if (tab === "room") {
      t.innerHTML =
        `<div class="row"><button type="button" class="${mode === "draw" ? "pri" : "sec"}" data-draw>${mode === "draw" ? "그리는 중 · 끝내기" : "손가락으로 방 그리기"}</button><button type="button" class="sec" data-addroom>크기로 방 추가</button></div>` +
        `<p class="note">${mode === "draw" ? "도면 위를 대각선으로 끌면 방이 생겨요. 10cm 단위로 맞춰져요." : "방을 눌러 고르면 끌어 옮길 수 있고, 연필 버튼으로 이름과 크기를 바꿔요."}</p>` +
        `<div class="hr"></div><div class="row sp"><b>평면도 사진</b><button type="button" class="sec" data-pickimg>${p.bg ? "사진 바꾸기" : "사진 불러오기"}</button></div>` +
        (p.bg
          ? `<div class="row mt8"><button type="button" class="sec" data-cal>길이 맞추기</button><button type="button" class="sec" data-flip aria-pressed="${!!p.bg.flip}">좌우 반전</button><button type="button" class="sec" data-bgop>${(p.bg.op || 0.55) > 0.4 ? "사진 흐리게" : "사진 진하게"}</button><button type="button" class="sec dz" data-bgdel>사진 지우기</button></div><p class="note">사진은 이 휴대폰에만 보관되고, 상담 자료에는 내가 그린 방과 가구만 들어가요.</p>`
          : `<p class="note">분양 자료나 부동산 앱에서 받은 내 평면도 사진을 밑그림으로 깔고 따라 그릴 수 있어요. 사용 권한이 있는 이미지만 써 주세요.</p>`);
    } else if (tab === "mat") {
      const r = p.rooms.find((x) => x.id === sel);
      t.innerHTML = r
        ? `<p class="note"><b>${esc(r.n)}</b>의 바닥과 벽지를 골라 주세요.</p><div class="grid">${FLOORS.map((f) => `<button type="button" class="it" data-fl="${f.id}" aria-pressed="${r.fl === f.id}"><svg viewBox="0 0 64 44" aria-hidden="true">${patDefs()}<rect width="64" height="44" rx="6" fill="url(#pf-${f.id})"/></svg><b>${f.n}</b></button>`).join("")}</div><p class="note mt12"><b>벽지</b></p><div class="grid">${WALLS.map((w) => `<button type="button" class="it" data-wl="${w.id}" aria-pressed="${r.wl === w.id}"><svg class="sw"><rect width="100%" height="100%" fill="${w.c}"/></svg><b>${w.n}</b></button>`).join("")}</div><div class="row mt10"><button type="button" class="sec" data-matall>모든 방에 같은 바닥</button></div>`
        : `<p class="note">도면에서 방을 눌러 고르면 그 방의 바닥재와 벽지를 바꿀 수 있어요.</p>${p.rooms.length ? `<div class="cats">${p.rooms.map((x) => `<button type="button" data-pickroom="${x.id}">${esc(x.n)}</button>`).join("")}</div>` : ""}`;
    }
  }
  document.querySelector(".tools").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (b) {
      if (b.dataset.tab !== "mat" && b.dataset.tab !== "room") {
        const p = P();
        if (p.rooms.some((r) => r.id === sel)) sel = null;
      }
      setTab(b.dataset.tab);
      draw();
    }
  });
  $("tray").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset,
      p = P();
    if ("register" in d) return registerItem();
    if (d.detail) {
      detail=d.detail;
      const left=$("details").scrollLeft;
      renderFurniture();
      $("details").scrollLeft=left;
    } else if (d.cat) {
      detail="전체";
      furnQuery = "";
      cat = d.cat;
      rTray();
    } else if (d.add) {
      placeFurniture(fd(d.add));
    } else if (d.addl) {
      const f = fd(d.addl),
        c = center(),
        id = uid();
      commit((p) => p.lts.push({ id, k: f.k, n: f.n, x: c.x, y: c.y, w: f.w, d: f.d, r: 0 }));
      sel = id;
      draw();
    } else if(d.opening){
      sel=d.opening;
      draw();
    } else if (d.addo) {
      if(!p.rooms.length)return toast("먼저 방을 추가해 주세요");
      const f = OPS[+d.addo],
        c = center(),
        id = uid();
      commit((p) => {
        const o = { id, t: f.t, x: c.x - f.len / 2, y: c.y, len: f.len, o: "h", fl: 0 };
        snapOp(p,o,focused()?[focused()]:p.rooms);
        p.ops.push(o);
      });
      sel = id;
      draw();
    } else if ("draw" in d) {
      if (mode === "draw") endMode();
      else startMode("draw", "도면 위를 대각선으로 끌어 방을 그려요");
      rTray();
    } else if ("addroom" in d) addRoomDlg(null);
    else if ("pickimg" in d) $("fImg").click();
    else if ("cal" in d) startCal();
    else if ("flip" in d) commit((p) => (p.bg.flip = !p.bg.flip));
    else if ("bgop" in d) commit((p) => (p.bg.op = (p.bg.op || 0.55) > 0.4 ? 0.3 : 0.7));
    else if ("bgdel" in d) {
      const id = p.bg.id;
      commit((p) => (p.bg = null));
      imgDel(id);
      rTray();
    } else if (d.fl || d.wl) {
      commit((p) => {
        const r = p.rooms.find((x) => x.id === sel);
        if (r) d.fl ? (r.fl = d.fl) : (r.wl = d.wl);
      });
      rTray();
    } else if ("matall" in d) {
      const r = p.rooms.find((x) => x.id === sel);
      if (r) commit((p) => p.rooms.forEach((x) => (x.fl = r.fl)));
      toast("모든 방의 바닥을 " + fl(r.fl).n + "(으)로 바꿨어요.");
    } else if (d.pickroom) {
      sel = d.pickroom;
      draw();
      rTray();
    }
  });
  function startMode(m, h) {
    mode = m;
    $("hint").textContent = h;
    $("hint").hidden = false;
  }
  function endMode() {
    mode = "";
    temp = null;
    $("hint").hidden = true;
    draw();
  }

  /* ---------- 선택한 것 다루기 ---------- */
  $("opDelete").onclick=()=>$("sDel").click();
  $("opFlip").onclick=()=>$("sRot").click();
  $("opHinge").onclick=()=>{
    const o=P().ops.find(q=>q.id===sel);
    if(o?.t==="door")commit(()=>{o.hinge=!o.hinge;});
  };
  $("opSize").onclick=()=>editOpening(false);
  $("opMove").onclick=()=>editOpening(true);
  function editOpening(move){
    const p=P(), o=p.ops.find(q=>q.id===sel);
    if(!o)return;
    const draft={...o}, wall=snapOp(p,draft,focused()?[focused()]:p.rooms);
    if(!wall)return toast("먼저 방을 추가해 주세요");
    const {axis,a,b}=wall, offset=draft[axis]-a;
    const size=`<label class="f">길이(cm)<input name="len" inputmode="decimal" value="${draft.len}"></label>`;
    const position=`<label class="f">벽 ${axis==="x"?"왼쪽":"위쪽"} 끝에서 거리(cm)<input name="offset" inputmode="decimal" value="${offset}"></label>`;
    dlg(move?"위치 이동":"크기 조절", (move?position+size:size+position)+
      `<p class="note">벽 길이 ${b-a} cm 안에 맞춰 저장해요. 다른 벽으로 옮기려면 도면에서 끌어 주세요.</p><button class="pri" value="ok">저장</button>`,f=>commit(()=>{
        draft.len=clamp(num(f.len.value,draft.len),Math.min(30,b-a),Math.min(600,b-a));
        draft[axis]=a+clamp(num(f.offset.value,offset),0,b-a-draft.len);
        Object.assign(o,draft);
      }));
  }
  $("sRot").onclick = () => {
    if($("sRot").disabled)return;
    const p = P(),
      sb = selBox(p);
    if (!sb) return;
    commit(() => {
      if (sb.k === "op") sb.o.fl = sb.o.fl ? 0 : 1;
      else sb.o.r = ((sb.o.r || 0) + 90) % 360;
    });
  };
  $("sDup").onclick = () => {
    const p = P(),
      sb = selBox(p);
    if (!sb) return;
    const id = uid();
    commit((p) => {
      const c = { ...JSON.parse(JSON.stringify(sb.o)), id, x: sb.o.x + 30, y: sb.o.y + 30 };
      delete c.locked;
      (sb.k === "room" ? p.rooms : sb.k === "lt" ? p.lts : p.items).push(c);
      if(sb.k==="item"&&disposition(p,sb.o)==="buy"){c.use="buy";syncFurniture(p,c);}
    });
    sel = id;
    draw();
  };
  $("sDel").onclick = () => {
    if($("sDel").disabled)return;
    const p = P(),
      sb = selBox(p);
    if (!sb) return;
    commit((p) => {
      if(sb.k==="item")unlinkFurniture(p,sb.o.id);
      ["rooms", "items", "lts", "ops"].forEach((k) => (p[k] = p[k].filter((x) => x.id !== sb.o.id)));
    });
    sel = null;
    draw();
    toast("지웠어요.", "되돌리기", () => swap(undo, redo));
  };
  $("sEdit").onclick = () => {
    if($("sEdit").disabled)return;
    const p = P(),
      sb = selBox(p);
    if (!sb) return;
    const o = sb.o, bl = sb.k === "item" ? buys41(p).find((b) => b.item41 === o.id) : null;
    if (sb.k === "room")
      dlg(
        "방 정보",
        `<label class="f">이름<input name="n" maxlength="20" value="${esc(o.n)}"></label><div class="row"><label class="f">가로(cm)<input name="w" inputmode="decimal" value="${esc(o.w)}"></label><label class="f">세로(cm)<input name="h" inputmode="numeric" value="${Math.round(o.h)}"></label></div><button class="pri" value="ok">저장</button>`,
        (f) =>
          commit(() => {
            o.n = f.n.value.trim() || o.n;
            o.w = clamp(num(f.w.value, o.w), 30, 3000);
            o.h = clamp(num(f.h.value, o.h), 30, 3000);
          }),
      );
    else if (sb.k === "op")
      editOpening(false);
    else
      dlg(
        sb.k === "lt" ? "조명·에어컨 정보" : "가구 정보",
        `<label class="f">이름<input name="n" maxlength="24" value="${esc(o.n)}"></label><div class="row"><label class="f">가로(cm)<input name="w" inputmode="decimal" value="${esc(o.w)}"></label><label class="f">세로(cm)<input name="d" inputmode="decimal" value="${esc(o.d)}"></label></div>` +
          (sb.k==="item"||["socket","switch"].includes(o.k)
            ? `<label class="f">${sb.k==="item"?"높이":"바닥부터 중심 높이"}(cm) · 비우면 기본값<input type="number" min="1" max="3000" step="any" name="actualHeight" inputmode="decimal" value="${measuredHeight(o)||""}" placeholder="${sb.k==="item"?itemHeight(o):o.k==="socket"?30:110}"></label>` : "") +
          (sb.k === "item"
            ? `<label class="f">색·자재 메모<input name="memo" maxlength="30" value="${esc(o.memo || "")}" placeholder="그레이 패브릭"></label>${productFields(o,bl?"buy":o.use||"buy")}`
            : "") +
          `<button class="pri" value="ok">저장</button>` +
          (sb.k === "item" && !p.sample
            ? (bl ? `<div class="li"><span>구매 목록에 있어요 <small>· ${esc(states41[bl.status] || "구매 예정")}</small></span><button type="button" class="sec" data-m41="buyedit" data-id41="${esc(bl.id)}">열기</button></div>` : "")
            : ""),
        (f) =>
          commit((q) => {
            o.n = f.n.value.trim() || o.n;
            o.w = clamp(num(f.w.value, o.w), 1, 3000);
            o.d = clamp(num(f.d.value, o.d), 1, 3000);
            if(f.actualHeight){
              delete o.height;
              delete o.heightCm;
              if(f.actualHeight.value)o.h=Number(f.actualHeight.value);
              else delete o.h;
            }
            if (f.memo) o.memo = f.memo.value.trim();
            if(f.price){
              Object.assign(o,productData(f));
              syncFurniture(q,o);
            }
          }),
      );
  };

  /* ---------- 대화창 ---------- */
  let dlgCb = null;
  function dlg(title, body, cb) {
    $("dlgT").textContent = title;
    $("dlgB").innerHTML = body;
    dlgCb = cb;
    if (!$("dlg").open) $("dlg").showModal();
    const f = $("dlgB").querySelector("input:not([type=file]):not([type=date]):not([type=time])");
    if (f && matchMedia("(pointer:fine)").matches)
      try {
        f.focus();
      } catch (_) {}
  }
  $("dlgF").addEventListener("submit", (e) => {
    const v = e.submitter && e.submitter.value;
    if (v === "ok" && dlgCb) {
      const r = dlgCb($("dlgF").elements);
      if (r === false) {
        e.preventDefault();
        return;
      }
    }
  });
  $("dlg").addEventListener("click", (e) => {
    if (e.target.closest("[data-x]")) $("dlg").close();
    if (e.target === $("dlg")) $("dlg").close();
  });
  $("dlg").addEventListener("close", () => {
    dlgCb = null;
    if ($("toast").parentNode !== document.body) document.body.appendChild($("toast"));
  });

  function addRoomDlg(t) {
    dlg(
      "방 추가",
      `<label class="f">이름<input name="n" maxlength="20" value="${t ? "" : "거실"}" placeholder="거실"></label><div class="row"><label class="f">가로(cm)<input name="w" inputmode="numeric" value="${t ? Math.round(t.w) : 400}"></label><label class="f">세로(cm)<input name="h" inputmode="numeric" value="${t ? Math.round(t.h) : 350}"></label></div><button class="pri" value="ok">추가</button>`,
      (f) => {
        const p = P(),
          b = bounds(p, true),
          w = clamp(num(f.w.value, 400), 30, 3000),
          h = clamp(num(f.h.value, 350), 30, 3000),
          id = uid();
        commit((p) =>
          p.rooms.push({ id, n: f.n.value.trim() || "방 " + (p.rooms.length + 1), x: t ? t.x : b.none ? 0 : b.x + b.w, y: t ? t.y : b.none ? 0 : b.y, w, h, fl: "oakN", wl: "wW" }),
        );
        sel = id;
        if (!t) fit();
        else draw();
        rTray();
      },
    );
  }

  /* ---------- 평면도 사진 ---------- */
  $("fImg").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const p = P(), old = p.bg && p.bg.id;
      const bg = await storePhoto(f);
      if (P() !== p) return imgDel(bg.id);
      bgSrc = "";
      commit((p) => (p.bg = bg));
      if (old) imgDel(old);
      bgSrc = await bgUrl(P());
      fit();
      rTray();
      startCal();
    } catch (_) {
      toast("사진을 열지 못했어요. 다른 사진으로 해 주세요.");
    }
  });
  async function decodePhoto(f) {
    try { return await createImageBitmap(f); }
    catch { return loadImg(f); }
  }
  async function storePhoto(f, region) {
    const bmp = await decodePhoto(f),
      [x,y,width,height] = region
        ? region.map((v,i)=>v*(i%2 ? bmp.height : bmp.width))
        : [0,0,bmp.width,bmp.height],
      M = 1800,
      k = Math.min(1, M / Math.max(width,height)),
      w = Math.max(1,Math.round(width*k)),
      h = Math.max(1,Math.round(height*k));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0,0,w,h);
    try { ctx.drawImage(bmp,x,y,width,height,0,0,w,h); }
    finally { bmp.close?.(); }
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    if (!blob) throw new Error();
    const id = "bg_" + uid();
    await imgPut(id, blob);
    return { id, w, h, sc: 1000/w, x: 0, y: 0, flip: false, op: 0.55, show: true };
  }
  function loadImg(f) {
    return new Promise((ok, no) => {
      const u = URL.createObjectURL(f),
        i = new Image();
      i.onload = () => {
        ok(i);
        setTimeout(() => URL.revokeObjectURL(u), 1000);
      };
      i.onerror = (e) => { URL.revokeObjectURL(u); no(e); };
      i.src = u;
    });
  }
  function startCal() {
    temp = { t: "cal", pts: [] };
    startMode("cal", "치수가 적힌 벽의 양 끝을 차례로 눌러 주세요");
    draw();
  }
  function calAsk() {
    const [a, b] = temp.pts,
      L = Math.hypot(b.x - a.x, b.y - a.y);
    dlg(
      "길이 맞추기",
      `<p class="note">방금 누른 두 점 사이의 실제 길이를 알려 주세요. 도면에 5,600처럼 적혀 있다면 mm 단위예요.</p><label class="f">실제 길이(mm)<input name="mm" inputmode="numeric" placeholder="5600"></label><button class="pri" value="ok">맞추기</button>`,
      (f) => {
        const mm = num(f.mm.value.replace(/[^0-9]/g, ""), 0);
        if (mm < 100 || L < 1) {
          toast("길이를 mm로 넣어 주세요. 예: 5600");
          return false;
        }
        const k = mm / 10 / L;
        commit((p) => {
          p.bg.sc *= k;
          p.bg.x = (p.bg.x - a.x) * k + a.x;
          p.bg.y = (p.bg.y - a.y) * k + a.y;
        });
        endMode();
        fit();
        toast("크기를 맞췄어요. 이제 방을 따라 그려 보세요.");
        setTab("room");
        startMode("draw", "사진 위 방 모서리를 대각선으로 끌어 그려요");
        rTray();
      },
    );
    $("dlg").addEventListener(
      "close",
      () => {
        if (mode === "cal") endMode();
      },
      { once: true },
    );
  }
  $("bBg").onclick = () => commit((p) => (p.bg.show = p.bg.show === false));

  /* ---------- 평면도 여러 개 ---------- */
  $("bProj").onclick = () => {
    const c = P();
    dlg(
      "내 평면도",
      `<div class="plist">${D.projects.map((p) => `<button type="button" class="pi" data-pid="${p.id}" aria-current="${p.id === c.id}"><b>${esc(p.name)}</b><span>${area(p) ? f1(area(p)) + "㎡" : "빈 도면"}</span></button>`).join("")}</div><button type="button" class="sec" data-newp>+ 새 평면도</button>`,
      null,
    );
  };
  $("dlgB").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.pid) {
      showEditor();
      D.current = d.pid;
      undo = [];
      redo = [];
      sel = null;
      persist();
      $("dlg").close();
      openP();
    } else if ("newp" in d) newDlg();
    else if (d.plan) planDialog($("dlgF").elements.pn.value.trim());
    else if (d.tpl) {
      const f = $("dlgF").elements,
        name = (f.pn && f.pn.value.trim()) || "우리 집";
      const p = { ...blankP(name), ...(d.tpl === "blank" ? {} : TPL[d.tpl].make()) };
      showEditor();
      dropSample();
      D.projects.push(p);
      D.current = p.id;
      undo = [];
      redo = [];
      sel = null;
      persist();
      $("dlg").close();
      openP();
      if (d.tpl === "blank") {
        setTab("room");
        startMode("draw", "도면 위를 대각선으로 끌어 첫 방을 그려요");
        rTray();
      }
    } else if (d.photo) {
      const f = $("dlgF").elements,
        p = blankP((f.pn && f.pn.value.trim()) || "우리 집");
      showEditor();
      dropSample();
      D.projects.push(p);
      D.current = p.id;
      undo = [];
      redo = [];
      persist();
      $("dlg").close();
      openP();
      setTab("room");
      $("fImg").click();
    } else if (d.act) menuAct(d.act);
    else if (d.evdel || d.exdel || d.lgdel) {
      const k = d.evdel ? "events" : d.exdel ? "exps" : "logs",
        id = d.evdel || d.exdel || d.lgdel;
      const view = k === "events" ? "ev" : k === "exps" ? "ex" : "lg";
      commit((p) => (p[k] = p[k].filter((x) => x.id !== id)));
      menuAct(view);
      toast("지웠어요.", "되돌리기", () => { swap(undo, redo); if ($("dlg").open) menuAct(view); });
    }
  });
  // 사진의 미세한 색 변화와 긴 수평·수직 벽선의 비율을 함께 본다.
  function furnishedView({data,width:w,height:h}) {
    let samples=0, texture=0, straight=0;
    const dark=i=>data[i]+2*data[i+1]+data[i+2]<420;
    for (let y=4;y<h-4;y++) for (let x=4;x<w-4;x++) {
      const i=4*(y*w+x);
      if (dark(i)) {
        for (const d of [4,w*4]) {
          if (dark(i-4*d) && dark(i+4*d) && (!dark(i- (d===4?w*4:4)) ||
              !dark(i+ (d===4?w*4:4)))) straight++;
        }
      }
      if (Math.min(data[i],data[i+1],data[i+2])>244) continue;
      samples++;
      const delta=d=>Math.abs(data[i]-data[i+d])+Math.abs(data[i+1]-data[i+d+1])+Math.abs(data[i+2]-data[i+d+2]);
      const a=delta(4),b=delta(w*4);
      if (a>=6 && b>=6 && Math.max(a,b)<180) texture++;
    }
    return samples>w*h*.15 && texture>samples*.27 && straight<samples*.018;
  }

  // 타일 줄눈은 양방향으로 반복되고 체크는 밝은 칸과 어두운 칸이 교차한다.
  function floorTexture(a,w,light) {
    const {x,y,right,bottom}=a;
    const cols=new Uint16Array(right-x),rows=new Uint16Array(bottom-y);
    let checks=0;
    for (const i of a.ids) {
      const u=i%w,v=Math.floor(i/w);

      if (u>x && Math.abs(light[i]-light[i-1])>=9) cols[u-x]++;
      if (v>y && Math.abs(light[i]-light[i-w])>=9) rows[v-y]++;
      // 체크는 대각선 두 칸이 밝고 맞은편 두 칸이 어두워야 한다.
      if(a.family===4 && light[i]>=249) {
        for(let d=4;d<=12 && u>=x+d && v>=y+d;d+=2) {
          if(light[i-d*w-d]>=249 && light[i-d]<241 && light[i-d*w]<241 &&
              light[i-d]>210 && light[i-d*w]>210) { checks++; break; }
        }
      }
    }
    function repeated(lines,len) {
      let runs=0,last=-4;
      lines.forEach((n,i)=>{
        if (n<len*.42 || i<2 || i>=lines.length-2) return;
        if (i-last>2) runs++;
        last=i;
      });
      return runs>=2;
    }
    if(a.family===4 && a.external && checks>a.pixels*.025) return "현관";
    if (repeated(cols,rows.length) && repeated(rows,cols.length)) {
      if (a.family===1) return "발코니";
    }
    return "";
  }

  // 단면 길이의 급변(안쪽 모서리)과 짧은 연결부를 우선한다.
  function proposeCut(a,{width:w,height:h,data},axis) {
    let best;
    for(const key of axis?[axis]:["y","x"]) {
      const bins=new Int32Array(key==="x"?w:h);
      for(const i of a.ids) bins[key==="x"?i%w:Math.floor(i/w)]++;
      let sum=0;
      for(let p=1;p<bins.length;p++) {
        sum+=bins[p-1];
        const ratio=Math.min(sum,a.ids.length-sum)/a.ids.length;
        if(ratio<.12 || !bins[p]) continue;
        const neck=Math.min(bins[p],bins[p-1]);
        const score=Math.sqrt(ratio)*(1+Math.abs(bins[p]-bins[p-1])/bins[p])/Math.max(1,neck);
        if(!best || score>best.score) best={key,p,score};
      }
    }
    if(!best) return null;
    // 싱크대 후보인 밝은 무채색 조리대의 중심. 단서가 없으면 좁은 쪽.
    let sum=0,n=0;
    for(const i of a.ids) {
      const j=i*4;
      if(data[j+2]>223 && Math.abs(data[j]-data[j+2])<14) {
        sum+=best.key==="x"?i%w:Math.floor(i/w);
        n++;
      }
    }
    best.sink=n>a.ids.length*.01?sum/n:null;
    return best;
  }

  function partitionRoom(a,w,cut) {
    const horizontal=cut.key==="y", p=cut.p;
    const low=[],high=[];
    const across=new Uint8Array(horizontal?w:h);
    for(const i of a.ids) {
      const x=i%w,y=Math.floor(i/w),v=horizontal?y:x,u=horizontal?x:y;
      (v<p?low:high).push(i);
      if(v===p || v===p-1) {
        across[u]|=v===p?1:2;
      }
    }
    let start=0,end=-1;
    for(let j=0;j<across.length;) {
      if(across[j]!==3) { j++; continue; }
      const left=j;
      while(across[j]===3) j++;
      if(j-left>end-start) { start=left; end=j; }
    }
    if(Math.min(low.length,high.length)<16 || end<0) return null;
    const first=(cut.sink===null?low.length<=high.length:cut.sink<p)!==!!cut.flip;
    return {ids:Int32Array.from(first?low:high),rest:Int32Array.from(first?high:low),
      start,end,horizontal,p};
  }

  function floorBoxes({data,width:w,height:h},tap=null) {
    const size=w*h, unit=Math.min(w,h), light=new Uint8Array(size);
    const wall=new Uint8Array(size), queue=new Int32Array(size);
    for(let i=0;i<size;i++) light[i]=(data[i*4]+2*data[i*4+1]+data[i*4+2])>>2;

    const ink=light.map((v,i)=>v<115 && Math.abs(data[4*i]-data[4*i+2])<48);
    const frames=new Uint8Array(size);
    // 같은 방향으로 이어진 두꺼운 실선만 문틀 후보로 쓴다.
    const thick=Math.max(2,Math.round(unit*.0045));
    // 양쪽 문설주를 각각 경첩으로 가정해 90도 호의 잉크를 표본 검사한다.
    function swing(origin,d,stride,gap) {
      if(gap<unit*.025 || gap>unit*.14) return false;
      for(const hinge of [0,gap]) for(const side of [-1,1]) {
        let hits=0;
        for(let k=1;k<=9;k++) {
          const angle=k*Math.PI/20;
          const along=hinge+Math.round((hinge?-1:1)*gap*Math.cos(angle));
          const across=Math.round(side*gap*Math.sin(angle));
          const i=origin+along*d+across*stride;
          for(let t=-thick;t<=thick;t++) {
            if(light[i+t*stride]<184) { hits++; break; }
          }
        }
        if(hits>=6) return true;
      }
      return false;
    }

    for(const d of [1,w]) {
      const stride=d===1?w:1, len=d===1?w:h;
      for(let line=0;line<=size/len-thick;line++) {
        const base=line*stride;
        let start=0,end=-1;
        for(let p=0;p<=len;p++) {
          let k=0;
          while(p<len && k<thick && ink[base+p*d+k*stride]) k++;
          if(k===thick) continue;
          if(p-start>=Math.max(9,unit*.016) || end>=0 && start-end<unit*.09 && p-start>=2*thick) {
            let from=start;
            if(end>=0) {
              const gap=start-end;
              let frame=0,rails=0;
              for(let j=end;j<start;j++) {
                const i=base+j*d;
                if(Math.min(light[i],light[i+stride],light[i+(thick-1)*stride])<195) frame++;
                if(light[i+thick*stride]<225 && light[i]<225) rails++;
              }
              const door=swing(base+end*d,d,stride,gap);
              const window=gap<=unit*.35 && frame>gap*.72 && rails>gap*.5;
              if(window || door) for(let j=end;j<start;j++)
                for(let t=0;t<thick;t++) frames[base+j*d+t*stride]=1;
              if(door || window || gap<=unit*.115) from=end;
            }
            for(let j=from;j<p;j++) for(let t=0;t<thick;t++) wall[base+j*d+t*stride]=1;
            end=p;
          }
          start=p+1;
        }
      }
    }
    // 평행한 창틀 사이의 얇은 띠를 한 경계로 묶는다.
    for(const d of [1,w]) for(let i=0;i<size;i++) if(frames[i] && !wall[i+d]) {
      for(let k=2;k<=thick*2;k++) {
        if(d===1 && i%w+k>=w) break;
        if(!frames[i+k*d]) continue;
        for(let j=1;j<k;j++) wall[i+j*d]=frames[i+j*d]=1;
        break;
      }
    }
    const scraps=[],rooms=[];
    let count=0;
    function visit(i) {
      if(!wall[i]) { wall[i]=2; queue[count++]=i; }
    }
    function flood() {
      for(let j=0;j<count;j++) {
        const i=queue[j];
        if(i%w) visit(i-1);
        if(i%w<w-1) visit(i+1);
        if(i>=w) visit(i-w);
        if(i<size-w) visit(i+w);
      }
    }
    for(let x=0;x<w;x++) { visit(x); visit(size-w+x); }
    for(let y=0;y<h;y++) { visit(y*w); visit(y*w+w-1); }
    flood();
    const exterior=wall.slice();
    for(let seed=0;seed<size;seed++) {
      if(wall[seed]) continue;
      count=0;
      visit(seed); flood();
      if(count<unit*unit*.004) {
        scraps.push(queue.slice(0,count));
        continue;
      }
      let x=w,y=h,right=0,bottom=0;
      const ids=queue.slice(0,count);
      for(const i of ids) {
        const u=i%w,v=Math.floor(i/w);
        x=Math.min(x,u); y=Math.min(y,v);
        right=Math.max(right,u+1); bottom=Math.max(bottom,v+1);
      }
      rooms.push({ids,x,y,right,bottom,pixels:count});
    }
    for(const a of rooms) {
      let blue=0,yellow=0,wood=0,gray=0;
      for(const i of a.ids) {
        const r=data[i*4],g=data[i*4+1],b=data[i*4+2];
        if(b-r>=12 && g>r && b>=g-6) blue++;
        else if(g-b>=6 && r-b>=10) {
          if(r-g>=Math.max(14,(g-b)*.48)) wood++;
          else yellow++;
        } else if(Math.max(r,g,b)-Math.min(r,g,b)<10 && light[i]>=155 && light[i]<242) gray++;
      }
      const n=a.pixels;
      a.family=blue>n*.18?3:wood>n*.45?2:yellow>n*.35?1:gray>n*.15?4:0;
      a.external=a.ids.some(i=>[1,-1,w,-w].some(d=>exterior[i+d]===1 &&
        exterior[i+d*thick*3]===2));
      a.suggestion=floorTexture(a,w,light)||["미확정","침실","거실·주방","욕실","미확정"][a.family];
    }
    rooms.sort((a,b)=>b.pixels-a.pixels);
    function adjacent(a,b) {
      const dx=Math.max(a.x-b.right,b.x-a.right),dy=Math.max(a.y-b.bottom,b.y-a.bottom);
      return Math.max(dx,dy)<=thick*3 && Math.min(dx,dy)<-unit*.035;
    }
    const master=rooms.find(a=>a.suggestion==="침실" &&
      rooms.some(b=>b.family===3 && adjacent(a,b)));
    if(master) master.suggestion="안방";
    for(const a of rooms) {
      const near=name=>rooms.some(b=>b.suggestion===name && adjacent(a,b));
      if(a.family===4 && a.suggestion==="미확정" && a.pixels<unit*unit*.025 &&
          near("발코니") && a.external) a.suggestion="대피공간 후보";
      if(["미확정","침실"].includes(a.suggestion) && master && a.pixels<master.pixels*.4 &&
          adjacent(a,master) && near("욕실")) a.suggestion="드레스룸";
      if(a.family===4 && a.suggestion==="미확정" && a.pixels<unit*unit*.02) {
        // 흰 바탕 위 두 대각선 모두를 확인한다.
        const topLeft=a.ids[0]%w;
        const diagonal=reverse=>{
          let hits=0;
          for(let j=1;j<20;j++) {
            const t=j/20;
            const left=reverse?a.x:topLeft;
            const x=Math.floor(left+(a.right-left)*t);
            const y=Math.floor(a.y+(a.bottom-a.y)*(reverse?1-t:t));
            const i=y*w+x;
            if([0,1,-1,w,-w,2,-2,2*w,-2*w].some(d=>light[i+d]<210)) hits++;
          }
          return hits>=14;
        };
        if(a.ids.filter(i=>light[i]>242).length>a.pixels*.55 &&
            diagonal(false) && diagonal(true)) a.suggestion="수납";
      }
      a.review=a.suggestion==="미확정" && a.pixels>=unit*unit*.012;
    }
    // 문틈을 메우며 생긴 가상 경계만 복원한다. 실제 벽과 외부는 통과하지 않는다.
    const owner=new Uint16Array(size);
    const targets=[null,...rooms];
    for(const a of rooms) if(["드레스룸","거실·주방","주방"].includes(a.suggestion))
      { const index=targets.indexOf(a); for(const i of a.ids) owner[i]=index; }
    for(const part of rooms.slice()) {
      if(part.suggestion!=="미확정" || part.pixels>unit*unit*.04 ||
          part.ids.filter(i=>light[i]>242).length<part.pixels*.6) continue;
      const dx=part.right-part.x,dy=part.bottom-part.y;
      const seams=new Map();
      for(const i of part.ids) for(const d of [1,-1,w,-w]) {
        let j=i+d;
        while(exterior[j]===1 && !frames[j] && light[j]>=150 && Math.abs((j-i)/d)<=thick*3) j+=d;
        const target=targets[owner[j]];
        if(!target || j===i+d) continue;
        if(target.suggestion==="드레스룸" ? Math.abs(d)!==1 || part.pixels>target.pixels :
            Math.max(dx,dy)<2*Math.min(dx,dy) && part.pixels>dx*dy*.55) continue;
        if(!seams.has(target)) seams.set(target,new Set());
        for(let k=i+d;k!==j;k+=d) seams.get(target).add(k);
      }
      if(seams.size!==1) continue;
      const [[target,gap]]=seams;
      if(gap.size<Math.min(dx,dy)*thick*.6) continue;
      target.ids=Int32Array.from([...target.ids,...part.ids,...gap]);
      target.pixels=target.ids.length;
      target.x=Math.min(target.x,part.x); target.y=Math.min(target.y,part.y);
      target.right=Math.max(target.right,part.right); target.bottom=Math.max(target.bottom,part.bottom);
      rooms.splice(rooms.indexOf(part),1);
    }
    // 작은 조각은 가상 경계의 밝은 틈을 통해서만 연결한다.
    owner.fill(0);
    rooms.forEach((a,j)=>{for(const i of a.ids) owner[i]=j+1;});
    for(const ids of scraps) {
      const contacts=new Map();
      for(const i of ids) for(const d of [1,-1,w,-w]) {
        let j=i+d;
        while(exterior[j]===1 && !frames[j] && light[j]>=150 && Math.abs((j-i)/d)<=3*thick) j+=d;
        if(!owner[j] || j===i+d) continue;
        const target=rooms[owner[j]-1];
        if(!contacts.has(target)) contacts.set(target,{length:0,gap:new Set()});
        const contact=contacts.get(target);
        contact.length++;
        for(let k=i+d;k!==j;k+=d) contact.gap.add(k);
      }
      const winner=[...contacts].sort((a,b)=>b[1].length-a[1].length)[0];
      if(!winner) continue;
      const [a,{gap}]=winner;
      a.ids=Int32Array.from([...a.ids,...ids,...gap]);
      a.pixels=a.ids.length;
      for(const i of [...ids,...gap]) owner[i]=rooms.indexOf(a)+1;
    }
    return tap===null?rooms:rooms.find(a=>a.ids.includes(tap))||null;
  }

  function defaultPlanUse(name) {
    return !!name && !["수납","창고","창고/붙박이장","대피공간 후보","미확정","기타"].includes(name);
  }

  function planQuestions(boxes) {
    return boxes.filter(a=>a.review).slice(0,3);
  }

  function roomShape(a,w,h) {
    const mask=new Uint8Array(w*h), heights=new Int32Array(w+1);
    const outline=new Path2D(), fill=new Path2D();
    let x=w,y=h,right=0,bottom=0,best=0;
    for (const i of a.ids) {
      mask[i]=1;
      const u=i%w,v=Math.floor(i/w);
      x=Math.min(x,u); right=Math.max(right,u+1);
      y=Math.min(y,v); bottom=Math.max(bottom,v+1);
    }
    const lines=new Map();
    function edge(u,v,r,b) {
      const vertical=u===r, key=vertical?~u:v, pos=vertical?v:u;
      if(!lines.has(key)) lines.set(key,[]);
      const runs=lines.get(key);
      if(runs.at(-1)?.[1]===pos) runs.at(-1)[1]++;
      else runs.push([pos,pos+1]);
    }
    for (let v=y;v<bottom;v++) {
      const stack=[];
      let start;
      for (let u=x;u<=right;u++) {
        const i=v*w+u;
        if (u<right && mask[i]) {
          heights[u]++;
          if (start===undefined) { start=u; edge(u,v,u,v+1); }
          if (!mask[i-w]) edge(u,v,u+1,v);
          if (!mask[i+w]) edge(u,v+1,u+1,v+1);
        } else {
          heights[u]=0;
          if (start!==undefined) {
            fill.rect(start,v,u-start,1);
            edge(u,v,u,v+1);
            start=undefined;
          }
        }
        while (stack.length && heights[stack.at(-1)]>heights[u]) {
          const height=heights[stack.pop()], left=stack.length ? stack.at(-1)+1 : x;
          const area=height*(u-left);
          if (area>best) {
            best=area;
            a.rect={x:left,y:v+1-height,right:u,bottom:v+1};
          }
        }
        stack.push(u);
      }
    }
    for(const [key,runs] of lines) for(const [lo,hi] of runs) {
      // 한두 픽셀씩 어긋난 단차는 이어지는 긴 벽선에 맞춘다.
      let snapped=key,length=hi-lo;
      for(const delta of [-1,1,-2,2]) {
        const next=key+delta;
        if((next<0)!==(key<0)) continue;
        for(const [l,r] of lines.get(next)||[]) {
          if((r===lo || l===hi) && r-l>length && r-l>=10) {
            snapped=next;
            length=r-l;
          }
        }
      }
      if(key<0) { outline.moveTo(~snapped,lo); outline.lineTo(~snapped,hi); }
      else { outline.moveTo(lo,snapped); outline.lineTo(hi,snapped); }
    }
    Object.assign(a,{x,y,right,bottom,fill,outline,pixels:a.ids.length});
  }

  function planRooms(selected, left, top, scale) {
    const rooms = selected.map(({rect:a,type}) => ({
      x:(a.x-left)*scale, right:(a.right-left)*scale,
      y:(a.y-top)*scale, bottom:(a.bottom-top)*scale, name:type.value
    }));
    // 긴 벽 하나에 여러 방이 닿으면 연결된 변 전체를 같은 중심선에 맞춘다.
    const edges = [];
    for (const [lo,hi,start,end] of [["x","right","y","bottom"],["y","bottom","x","right"]]) {
      const pairs = rooms.map(r => [lo,hi].map(key => {
        const edge = {r,key,value:r[key]};
        edge.group = [edge];
        edges.push(edge);
        return edge;
      }));
      for (const [,a] of pairs) for (const [b] of pairs) {
        const gap = b.value-a.value;
        if (gap < 0 || gap > 25+1e-8 || a.group === b.group ||
            Math.min(a.r[end],b.r[end]) <= Math.max(a.r[start],b.r[start])) continue;
        const group = a.group.concat(b.group);
        for (const edge of group) edge.group = group;
      }
    }
    for (const edge of edges) {
      const values = edge.group.map(e=>e.value);
      edge.r[edge.key] = Math.round((Math.min(...values)+Math.max(...values))/20)*10;
    }
    return rooms;
  }

  // 색이 밀집한 가장 큰 띠를 찾되 작은 틈(벽, 치수선)은 이어서 본다.
  function estimatePlanCrop({data,width:w,height:h}) {
    // 긴 흰 띠로 구획을 나눈 뒤, 진한 선과 바닥색이 많은 구획을 고른다.
    function band(horizontal, from, to) {
      const n = horizontal ? h : w, span = to-from;
      const gap = Math.max(3,Math.ceil(Math.min(w,h)*.016));
      let start = 0, last = -gap-1, score = 0, best = 0, bounds;
      const walls = new Uint16Array(n);
      for (let i=0;i<n;i++) {
        let ink = 0, floor = 0;
        for (let j=from;j<to;j++) {
          const k = 4*(horizontal ? i*w+j : j*w+i);
          const r=data[k], g=data[k+1], b=data[k+2], sum=r+g+b;
          if (Math.min(r,g,b)<238) ink++;
          if (sum<390) walls[i]++;
          else if (Math.max(r,g,b)-Math.min(r,g,b)>=12 && sum<735) floor++;
        }
        if (ink<span*.012) continue;
        if (i-last>gap) { start=i; score=0; }
        last=i;
        score+=walls[i]*2+floor;
        if (score>best) { best=score; bounds=[start,i+1]; }
      }
      if (!bounds) return null;
      let [lo,hi]=bounds;
      while (lo<hi && walls[lo]<span*.07) lo++;
      while (hi>lo && walls[hi-1]<span*.07) hi--;
      return hi>lo ? [lo,hi] : null;
    }
    const rows=band(true,0,w);
    const cols=rows && band(false,...rows);
    if (!cols) return null;
    const [x,r]=cols, [y,b]=rows, area=(r-x)*(b-y)/(w*h);
    if (area<.15 || area>.85 || r-x>=w*.98 || b-y>=h*.98) return null;
    const pad=Math.ceil(Math.max(r-x,b-y)*.025);
    return [Math.max(0,x-pad),Math.min(w,r+pad),Math.max(0,y-pad),Math.min(h,b+pad)];
  }

  const vendorPath = new URL("vendor/", document.baseURI).href;
  async function dimensionWorker() {
    if (!window.Tesseract) await new Promise((resolve,reject)=>{
      const script = document.createElement("script");
      script.src = vendorPath+"tesseract.min.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    return window.Tesseract.createWorker("eng",1,{
      workerPath:new URL("ocr-worker.js",document.baseURI).href, workerBlobURL:false,
      cacheMethod:"none", gzip:true,
      errorHandler:err=>console.warn("치수 인식 실패",err)
    });
  }

  function dimensionBand(image,region,side) {
    const [x,y,w,h] = region.map((v,i)=>Math.round(v*(i%2 ? image.height : image.width)));
    const vertical = side>=2;
    const length = vertical?h:w;
    const radius = Math.ceil(Math.max(w,h)*.065);
    const edge = [y,y+h,x,x+w][side];
    const start = Math.max(0,edge-radius);
    const end = Math.min(vertical?image.width:image.height,edge+radius);
    const canvas = document.createElement("canvas");
    canvas.width = vertical ? end-start : length;
    canvas.height = vertical ? length : end-start;
    const g = canvas.getContext("2d");
    g.fillStyle = "white";
    g.fillRect(0,0,canvas.width,canvas.height);
    g.drawImage(image, vertical ? -start : -x, vertical ? -y : -start);
    const rgba = g.getImageData(0,0,canvas.width,canvas.height).data;
    const pixels = new Uint8Array(length*(end-start));
    const counts = [];
    for (let row=0;row<end-start;row++) {
      let ink=0;
      for (let col=0;col<length;col++) {
        const px = vertical ? row : col;
        const py = vertical ? h-1-col : row;
        const i = (py*canvas.width+px)*4;
        const gray = (rgba[i]+2*rgba[i+1]+rgba[i+2])>>2;
        pixels[row*length+col]=gray;
        if (gray<155) ink++;
      }
      counts.push(ink);
    }
    // 벽선과 눈금을 제외하고 경계에서 가장 가까운 숫자 행을 찾는다.
    let lo=0, hi=counts.length, best=Infinity;
    for (let i=0;i<counts.length;) {
      if (counts[i]<length*.025) { i++; continue; }
      const first=i;
      while (counts[i]>=length*.025) i++;
      const distance=Math.abs((first+i)/2+start-edge);
      if (i-first>=5 && i-first<=radius*.55 && distance<best) {
        best=distance;
        lo=Math.max(0,first-4);
        hi=Math.min(counts.length,i+4);
      }
    }
    return {pixels,length,lo,hi};
  }

  function enlargeBand({pixels,length,lo,hi},scale) {
    const width=length*scale, height=(hi-lo)*scale;
    const data=new Uint8Array(width*height);
    for (let y=0;y<height;y++) {
      const sy=Math.max(0,lo+(y+.5)/scale-.5);
      const row=Math.max(0,Math.floor(sy))*length;
      const next=Math.min(row+length,pixels.length-length);
      const dy=sy-Math.floor(sy);
      for (let x=0;x<width;x++) {
        const sx=Math.max(0,(x+.5)/scale-.5);
        const j=Math.floor(sx), k=Math.min(j+1,length-1), dx=sx-j;
        const top=pixels[row+j]*(1-dx)+pixels[row+k]*dx;
        const bottom=pixels[next+j]*(1-dx)+pixels[next+k]*dx;
        data[y*width+x]=top*(1-dy)+bottom*dy;
      }
    }
    return {data,width,height};
  }

  function dimensionStrip(image,region,side) {
    const band = dimensionBand(image,region,side);
    const scale = Math.max(1,Math.min(4,Math.floor(8000/band.length)));
    const {data,width,height} = enlargeBand(band,scale);
    const strip = document.createElement("canvas");
    strip.width = width;
    strip.height = height;
    const g = strip.getContext("2d");
    const pixels = g.createImageData(width,height);
    for (let i=0;i<data.length;i++) {
      pixels.data[4*i]=pixels.data[4*i+1]=pixels.data[4*i+2]=data[i];
      pixels.data[4*i+3]=255;
    }
    g.putImageData(pixels,0,0);
    const binary = document.createElement("canvas");
    binary.width = width;
    binary.height = height;
    for (let i=0;i<data.length;i++) {
      pixels.data[4*i]=pixels.data[4*i+1]=pixels.data[4*i+2]=data[i]<165 ? 0 : 255;
    }
    binary.getContext("2d").putImageData(pixels,0,0);
    return {strip,binary};
  }

  function planDialog(name) {
    const names = ["주방/식당","거실","거실·주방","안방","침실","주방","욕실","발코니","현관","드레스룸","다용도실","수납","창고","창고/붙박이장","복도","식당","대피공간 후보","미확정","기타"];
    let boxes = [], original, selected = [], left, right, top;
    dlg("평면도 캡처로 방 자동 입력",
      `<p class="note"><a href="https://m.land.naver.com" target="_blank" rel="noopener noreferrer">네이버 부동산에서 평면도 찾기 (새 탭)</a><br>검색 → 캡처 → 돌아와 첨부</p>
      <p class="note">사진은 이 기기에서만 분석하고 밑그림으로 선택하면 기기에 저장해요.</p>
      <input id="planFile" type="file" accept="image/*,.heic,.heif" aria-label="평면도 캡처">
      <div id="planCrop" hidden>
        <p class="note" id="cropHint" aria-live="polite"></p>
        <div id="cropStage"><canvas id="cropView" aria-label="분석할 평면도 영역"></canvas></div>
        <button type="button" class="sec" id="cropAuto">자동 맞춤</button>
        <button type="button" class="sec" id="cropAll">전체 선택</button>
        <button type="button" class="pri" id="cropApply">이 영역 분석</button>
      </div>
      <button type="button" class="sec" id="cropEdit" hidden>영역 다시 조정</button>
      <p id="planStatus" class="note" role="status"></p>
      <button type="button" id="planTrace" class="sec" hidden>이 사진으로 따라 그리기</button>
      <div id="areaTools" hidden>
        <button type="button" class="sec" id="areaStart">+ 영역 추가</button>
        <div id="areaModes" hidden>
          <button type="button" class="sec" id="areaTap">바닥 탭</button>
          <button type="button" class="sec" id="areaRect">사각형 그리기</button>
          <p class="note" role="status" id="areaHint"></p>
        </div>
      </div>
      <canvas id="planPreview" hidden aria-label="공간별 바닥 영역"></canvas>
      <div id="areaActions" hidden>
        <button type="button" class="sec" id="cutAxis" hidden>방향 전환</button>
        <button type="button" class="sec" id="cutFlip" hidden>이름 바꾸기</button>
        <button type="button" class="pri" id="areaConfirm">적용</button>
        <button type="button" class="sec" id="areaCancel">취소</button>
      </div>
      <div id="planChips"></div><p id="planLegend" class="note" hidden></p><div id="planRows"></div>
      <button type="button" class="sec" id="scanDimensions" hidden>치수 자동 인식</button>
      <div id="scanStatus" class="note" role="status"></div>
      <div id="dimensionReview"></div>
      <label class="f">선택 영역 가로 치수(mm)<input id="planWidth" type="text" inputmode="numeric" aria-describedby="widthTotal" placeholder="예: 2870+2520+4320+3470"></label>
      <div class="row"><button type="button" class="sec" id="addWidth">+ 구간 더하기</button>
      <button type="button" class="sec" id="resetWidth">치수 초기화</button></div>
      <output id="widthTotal" for="planWidth" role="status"></output>
      <p class="note">선택한 방의 왼쪽 끝부터 오른쪽 끝까지 입력하세요. 치수를 +로 연결하거나 숫자를 하나씩 입력하고 ‘구간 더하기’를 누르세요. 방은 색칠한 영역 안의 가장 큰 직사각형으로 만들어요. L자는 나누기로 두 방으로 만들 수 있어요.</p>
      <label class="chk"><input id="planBg" type="checkbox" checked>잘린 이미지를 밑그림으로 저장</label>
      <button id="planSave" class="pri" value="ok" disabled>새 평면도 만들기</button>`, () => {
        if (mode || !selected.length) return false;
        const total = updateWidth(true);
        if (!total) {
          width.focus();
          return false;
        }
        const scale = total / 10 / (right-left);
        const p = blankP(name);
        for (const a of planRooms(selected,left,top,scale)) {
          const {x,y} = a, w = a.right-x, h = a.bottom-y;
          if (Math.min(w,h)<30 || Math.max(w,h)>3000) {
            toast("각 방의 가로와 세로가 30~3000cm가 되도록 치수나 선택을 확인해 주세요.");
            return false;
          }
          p.rooms.push(R(a.name,x,y,w,h));
        }
        createPlan(p,scale);
        return false;
      });
    const file = $("planFile"), canvas = $("planPreview"), rows = $("planRows");
    const status = $("planStatus"), save = $("planSave"), ctx = canvas.getContext("2d");
    const trace = $("planTrace"), width = $("planWidth");
    const add = $("addWidth"), reset = $("resetWidth"), result = $("widthTotal");
    let accumulated = 0;
    function updateWidth(saving = false) {
      const input = width.value.trim();
      const parts = input ? input.split("+").map(part=>part.trim()) : [];
      const invalid = parts.some(part=>!/^\d+$/.test(part) || Number(part) === 0);
      const total = accumulated + parts.reduce((sum,part)=>sum + Number(part),0);
      const error = invalid ? "양의 정수를 +로 연결해 주세요."
        : total > 300000 || (saving && total < 300) ? "합계는 300~300,000mm로 입력해 주세요." : "";
      width.setAttribute("aria-invalid", String(!!error));
      const prefix = accumulated && input ? `누적 ${accumulated.toLocaleString("ko-KR")}mm · ` : "";
      result.textContent = prefix + (error || `합계 = ${total.toLocaleString("ko-KR")}mm`);
      for (const a of boxes) {
        const scale=!error && total>=300 && selected.length ? total/1000/(right-left) : 0;
        if (a.row) a.row.querySelector("small").textContent=scale ? `약 ${(a.pixels*scale*scale).toFixed(1)}㎡` : "";
      }
      return error ? null : total;
    }
    function resetWidth() {
      accumulated = 0;
      width.value = "";
      updateWidth();
    }
    width.oninput = () => cut?preview():updateWidth();
    add.onclick = () => {
      const total = updateWidth();
      if (total && width.value.trim()) {
        accumulated = total;
        width.value = "";
        updateWidth();
      }
      width.focus();
    };
    reset.onclick = () => {
      resetWidth();
      width.focus();
    };
    updateWidth();
    let source;
    trace.onclick = () => createPlan(blankP(name));
    async function createPlan(p,scale) {
      if (file.disabled || !source) return;
      const tracing = scale === undefined;
      if (tracing || $("planBg").checked) {
        const controls = [file,edit,save,trace,$("areaStart"),width,add,reset,$("planBg"),...rows.querySelectorAll("input,select,button")];
        controls.forEach(el=>el.disabled=true);
        status.textContent = "밑그림 저장 중…";
        try {
          p.bg = await storePhoto(source, region);
        } catch {
          controls.forEach(el=>el.disabled=false);
          save.disabled = !selected.length;
          status.textContent = "밑그림을 저장하지 못했어요. 사진이나 저장 공간을 확인해 주세요.";
          return;
        }
        if (!file.isConnected || !$("dlg").open) return imgDel(p.bg.id);
        if (!tracing) {
          p.bg.sc = scale*original.width/p.bg.w;
          p.bg.x = -left*scale;
          p.bg.y = -top*scale;
        }
      }
      showEditor();
      dropSample();
      D.projects.push(p);
      D.current = p.id;
      undo = []; redo = []; sel = null;
      persist();
      $("dlg").close();
      await openP();
      if (P() !== p) return;
      setTab("room");
      if (tracing) startCal();
    }
    let focusBox=null;
    const chips=$("planChips");
    let operation, owners, colorIndex=0;
    let cut;
    function updateCut(next) {
      if(next) {
        const parts=partitionRoom(focusBox,canvas.width,next);
        if(parts) { cut=next; draft=parts; }
      }
      preview();
    }
    $("cutAxis").onclick=()=>updateCut(proposeCut(focusBox,original,cut.key==="x"?"y":"x"));
    $("cutFlip").onclick=()=>updateCut({...cut,flip:!cut.flip});
    function restorePair(pair) {
      boxes=boxes.filter(b=>b.pair!==pair);
      focusBox=pair.original;
      boxes.splice(pair.index,0,focusBox);
      renderRows();
    }
    function renderRows() {
      rows.replaceChildren();
      owners=new Uint16Array(canvas.width*canvas.height);
      boxes.forEach((a,i)=>{
        const n=i+1;
        a.color ??= `hsl(${(165+colorIndex++*137.508)%360},75%,35%)`;
        roomShape(a,canvas.width,canvas.height);
        for (const id of a.ids) owners[id]=n;
        const row=document.createElement("section");
        row.className="row";
        row.innerHTML=`<button type="button" class="spaceChip" aria-label="공간 ${n} 선택"><canvas width="64" height="64"></canvas></button>
          <label class="f"><select aria-label="공간 ${n} 이름"><option>공간 ${n}</option>${names.map(name=>`<option>${name}</option>`).join("")}</select></label>
          <small></small><label class="chk"><input type="checkbox" aria-label="공간 ${n} 사용">사용</label>`;
        const c=row.querySelector("canvas").getContext("2d");
        c.fillStyle=a.color;
        c.beginPath(); c.arc(32,32,31,0,Math.PI*2); c.fill();
        c.fillStyle="white"; c.font="bold 30px sans-serif"; c.textAlign="center";
        c.fillText(n,32,43);
        const type=row.querySelector("select"), check=row.querySelector("input");
        type.selectedIndex=a.type?.selectedIndex ?? (names.indexOf(a.suggestion)+1);
        check.checked=a.check?.checked ?? (a.manual || defaultPlanUse(a.suggestion));
        Object.assign(a,{row,type,check,n});
        row.onclick=()=>inspect(a);
        row.onchange=e=>{
          if (e.target===type) check.checked=type.selectedIndex>0 && (type.value==="창고" || defaultPlanUse(type.value));
          resetWidth();
          inspect(a);
        };
        rows.append(row);
      });
      inspect(focusBox);
    }
    function inspect(a,scroll=false) {
      focusBox=a;
      chips.replaceChildren();
      if (a) {
        chips.innerHTML=`<details ${a.type.value==="거실·주방"?"open":""}><summary>${a.n}번 공간 수정</summary>
          <button type="button" class="sec">둘로 나누기</button>
          <button type="button" class="sec">다시 그리기</button>
          ${boxes.length>1 ? '<div class="row"><select aria-label="합칠 공간"></select><button type="button" class="sec">합치기</button></div>' : ""}</details>`;
        const [split,redraw,merge]=chips.querySelectorAll("button");
        split.onclick=()=>{
          const next=proposeCut(a,original);
          if(!next) return;
          setMode("cut","split");
          updateCut(next);
        };
        if(a.pair) {
          const back=document.createElement("button");
          back.type="button";
          back.className="sec";
          back.textContent="분할 실행 취소";
          back.onclick=()=>restorePair(a.pair);
          chips.prepend(back);
          chips.querySelector("details").open=true;
        }
        redraw.onclick=()=>{ setMode("rect","redraw"); preview(); };
        if (merge) {
          const others=boxes.filter(b=>b!==a).sort((b,c)=>a.pair?Number(c.pair===a.pair)-Number(b.pair===a.pair):0), target=chips.querySelector("select");
          for (const b of others) target.add(new Option(b.n+" · "+b.type.value));
          merge.onclick=()=>{
            const b=others[target.selectedIndex];
            $("planLegend").hidden=true;
            if(a.pair && a.pair===b.pair) return restorePair(a.pair);
            for(const item of boxes) if(item.pair && (item.pair===a.pair || item.pair===b.pair)) {
              const old=item.pair;
              for(const sibling of boxes) if(sibling.pair===old) delete sibling.pair;
            }
            const ids=new Int32Array(a.ids.length+b.ids.length);
            ids.set(a.ids); ids.set(b.ids,a.ids.length);
            a.ids=ids;
            boxes=boxes.filter(item=>item!==b);
            a.check.checked=true;
            resetWidth();
            renderRows();
          };
        }
        if (scroll) a.row.scrollIntoView({block:"nearest"});
      }
      preview();
    }
    canvas.onclick=e=>{
      if (mode) return;
      const {x,y}=point(e);
      inspect(boxes[owners[y*canvas.width+x]-1] || null,true);
    };
    const hint = $("areaHint"), confirmArea = $("areaConfirm");
    let mode, draft, anchor;
    function setMode(next,action=null) {
      cut=null;
      $("cutAxis").hidden=action!=="split";
      $("cutFlip").hidden=action!=="split" || focusBox.type.value!=="거실·주방";
      operation=action;
      if (action) $("planLegend").hidden=true;
      $("areaTap").hidden=$("areaRect").hidden=!!action;
      mode = next;
      draft = anchor = null;
      $("areaStart").hidden = !!mode;
      $("areaModes").hidden = $("areaActions").hidden = !mode;
      canvas.classList.toggle("addingArea",!!mode);
      hint.textContent = action==="split" ? "손잡이를 이동하세요." : mode==="tap" ? "추가할 바닥을 탭하세요. 색이 새거나 너무 작으면 사각형을 그려 주세요." :
        "한쪽 모서리에서 반대쪽까지 드래그하세요. 다시 그릴 수도 있어요.";
    }
    $("areaStart").onclick = $("areaTap").onclick = ()=>{ setMode("tap"); preview(); };
    $("areaRect").onclick = ()=>{ setMode("rect"); preview(); };
    $("areaCancel").onclick = ()=>{ setMode(null); preview(); };
    function point(e) {
      const r = canvas.getBoundingClientRect();
      return {
        x:Math.max(0,Math.min(canvas.width,Math.floor((e.clientX-r.left)*canvas.width/r.width))),
        y:Math.max(0,Math.min(canvas.height,Math.floor((e.clientY-r.top)*canvas.height/r.height)))
      };
    }
    canvas.onpointerdown = e=>{
      if (!mode || !e.isPrimary || e.button!==0) return;
      canvas.setPointerCapture(e.pointerId);
      anchor = {...point(e),id:e.pointerId};
      if(cut) anchor.offset=cut.p-anchor[cut.key];
      else draft = null;
      preview();
    };
    canvas.onpointermove = canvas.onpointerup = e=>{
      if (anchor?.id!==e.pointerId) return;
      const {x,y} = point(e);
      const done = e.type==="pointerup";
      if(cut) {
        const p=(cut.key==="x"?x:y)+anchor.offset;
        if(done) anchor=null;
        updateCut({...cut,p});
        return;
      }
      if (mode==="tap") {
        if (!done) return;
        const w = canvas.width, h = canvas.height;
        draft = floorBoxes(original,Math.min(y,h-1)*w+Math.min(x,w-1));
        if (draft) roomShape(draft,w,h);
        hint.textContent = !draft || draft.small ? "바닥이 너무 작거나 감지되지 않았어요. 다시 탭하거나 사각형을 그려 주세요." :
          draft.review ? "다른 방까지 번졌다면 사각형 그리기를 선택하세요." :
          "주황색 바닥이 맞으면 적용하세요.";
      } else {
        const w = Math.abs(x-anchor.x), h = Math.abs(y-anchor.y);
        draft = {x:Math.min(x,anchor.x),y:Math.min(y,anchor.y),right:Math.max(x,anchor.x),
          bottom:Math.max(y,anchor.y),pixels:w*h,area:w*h,small:Math.min(w,h)<4};
        hint.textContent = draft.small ? "조금 더 크게 그려 주세요." : "영역이 맞으면 적용하세요.";
      }
      if (done) anchor = null;
      preview();
    };
    canvas.onlostpointercapture = e=>{
      if (anchor?.id===e.pointerId) { anchor=null; if(!cut) draft=null; preview(); }
    };
    confirmArea.onclick = ()=>{
      if (!draft || draft.small || anchor) return;
      const a=focusBox, w=canvas.width;
      if(cut) {
        const index=boxes.indexOf(a), kitchen=a.type.value==="거실·주방";
        if(a.pair) {
          const old=a.pair;
          for(const sibling of boxes) if(sibling.pair===old) delete sibling.pair;
        }
        const pair={original:a,index};
        focusBox={ids:draft.rest,pair,color:a.color,manual:true,suggestion:kitchen?"거실":a.type.value};
        boxes.splice(index,1,focusBox,{ids:draft.ids,pair,color:"#bc5200",manual:true,
          suggestion:kitchen?"주방/식당":"미확정"});
        setMode(null);
        renderRows();
        return;
      }
      if (!draft.ids) {
        const span=draft.right-draft.x;
        draft.ids=Int32Array.from({length:draft.pixels},(_,i)=>
          (draft.y+Math.floor(i/span))*w+draft.x+i%span);
      }
      const ids=draft.ids.filter(i=>!owners[i] || (operation==="redraw" && owners[i]===a.n));
      if(ids.length<16) {
        hint.textContent="다른 공간과 겹치지 않게 면적을 다시 잡아 주세요.";
        return;
      }
      if(operation==="redraw") {
        const old=a.pair;
        if(old) for(const sibling of boxes) if(sibling.pair===old) delete sibling.pair;
        a.ids=ids;
        a.check.checked=true;
      } else {
        focusBox={ids,suggestion:draft.suggestion,manual:true};
        boxes.push(focusBox);
      }
      resetWidth();
      setMode(null);
      renderRows();
    };
    function preview() {
      selected=boxes.filter(a=>a.check.checked);
      rows.hidden=!!mode;
      chips.hidden=!!mode;
      save.disabled=!!mode || !selected.length;
      confirmArea.disabled=!draft || draft.small || !!anchor;
      status.textContent=boxes.length ? `공간 ${boxes.length}개 중 ${selected.length}개 사용` :
        "방을 찾지 못했어요. 바닥색이 뚜렷한 도면을 올려 주세요.";
      trace.hidden=!!mode || boxes.length>1;
      if (selected.length) {
        left=Math.min(...selected.map(a=>a.x));
        right=Math.max(...selected.map(a=>a.right));
        top=Math.min(...selected.map(a=>a.y));
      }
      const total=updateWidth();
      ctx.putImageData(original,0,0);
      const unit=Math.max(.5,canvas.width/400);
      for (const a of boxes) {
        const active=a===focusBox, muted=!!focusBox && !active;
        a.row.classList.toggle("viewing",active);
        a.row.classList.toggle("mutedRoom",muted);
        ctx.save();
        if(active && cut) { ctx.restore(); continue; }
        const alpha=muted ? .22 : active || a.check.checked ? 1 : .38;
        ctx.globalAlpha=alpha*(active ? .58 : .35);
        ctx.fillStyle=ctx.strokeStyle=a.color;
        ctx.fill(a.fill);
        ctx.globalAlpha=alpha;
        ctx.lineWidth=(active?3:2)*unit;
        ctx.lineCap="round";
        ctx.save();
        ctx.clip(a.fill);
        ctx.stroke(a.outline);
        ctx.restore();
        const r=a.rect, u=(r.x+r.right)/2,v=(r.y+r.bottom)/2;
        const font=Math.min(13*unit,(r.bottom-r.y)*.75,(r.right-r.x)*.7);
        ctx.font=`bold ${font}px sans-serif`;
        const label=a.n+" "+a.type.value;
        ctx.textAlign="center"; ctx.textBaseline="middle";
        const text=ctx.measureText(label).width+6*unit<=r.right-r.x ? label : String(a.n);
        ctx.strokeStyle="white"; ctx.lineWidth=3*unit;
        ctx.strokeText(text,u,v);
        ctx.fillStyle="#14212c";
        ctx.fillText(text,u,v);
        ctx.restore();
      }
      if(cut && draft) {
        const {horizontal,p,ids,rest}=draft, w=canvas.width,h=canvas.height;
        const first=(horizontal?Math.floor(ids[0]/w):ids[0]%w)<p;
        const kitchen=focusBox.type.value==="거실·주방";
        const scale=selected.length && total>=300?total/1000/(right-left):0;
        const area=n=>scale?`약 ${(n*scale*scale).toFixed(1)}㎡`:`${(100*n/focusBox.pixels).toFixed(1)}% (${n}px²)`;
        hint.textContent=`손잡이를 드래그하세요 · 주황 ${kitchen?"주방/식당":"A"} ${area(ids.length)} · 청록 ${kitchen?"거실":"B"} ${area(rest.length)}`;
        ctx.save();
        ctx.clip(focusBox.fill);
        ctx.fillStyle=first?"#00897899":"#ed770099";
        ctx.fillRect(horizontal?0:p,horizontal?p:0,w,h);
        ctx.fillStyle=first?"#ed770099":"#00897899";
        ctx.fillRect(0,0,horizontal?w:p,horizontal?p:h);
        ctx.beginPath();
        ctx.moveTo(horizontal?draft.start:p,horizontal?p:draft.start);
        ctx.lineTo(horizontal?draft.end:p,horizontal?p:draft.end);
        ctx.setLineDash([6*unit,4*unit]);
        ctx.strokeStyle="#16283d"; ctx.lineWidth=2*unit; ctx.stroke();
        ctx.restore();
        const mid=(draft.start+draft.end)/2;
        ctx.save();
        ctx.beginPath(); ctx.arc(horizontal?mid:p,horizontal?p:mid,10*unit,0,2*Math.PI);
        ctx.fillStyle="#16283d"; ctx.fill();
        ctx.strokeStyle="white"; ctx.lineWidth=2*unit; ctx.stroke();
        ctx.restore();
      } else if (draft) {
        ctx.fillStyle="#ff8a0066";
        if (draft.ids) ctx.fill(draft.fill);
        else ctx.fillRect(draft.x,draft.y,draft.right-draft.x,draft.bottom-draft.y);
      }
    }
    const crop = $("planCrop"), edit = $("cropEdit"), view = $("cropView");
    const stage = $("cropStage");
    const full = document.createElement("canvas"), photo = full.getContext("2d");
    const pen = view.getContext("2d");
    let edges, estimate, drag, region;
    const scan = $("scanDimensions"), review = $("dimensionReview"), progress = $("scanStatus");
    let scanId = 0;
    function resetScan() {
      scanId++;
      scan.hidden = true;
      scan.disabled = false;
      progress.textContent = "";
      review.replaceChildren();
    }
    scan.onclick = async ()=>{
      const id = ++scanId;
      const active = ()=>scan.isConnected && id===scanId && $("dlg").open;
      scan.disabled = true;
      review.innerHTML = '<p class="note">원본 띠를 옆으로 밀어 숫자를 대조하세요. 주황색 !는 신뢰도가 낮은 값입니다. 선택한 방의 전체 폭와 일치하는 가로 합계만 확인해 주세요. 적용하면 기존 입력을 대체합니다.</p>';
      progress.textContent = "기기에서 인식 도구를 준비하고 있어요…";
      let worker, image;
      const totals = [];
      try {
        worker = await dimensionWorker();
        if (!active()) return;
        await worker.setParameters({tessedit_char_whitelist:"0123456789 ",tessedit_pageseg_mode:"7"});
        if (!active()) return;
        image = await decodePhoto(source);
        for (const [side,label] of ["위","아래","왼쪽","오른쪽"].entries()) {
          if (!active()) return;
          progress.textContent = label+" 치수 인식 중…";
          const {strip,binary} = dimensionStrip(image,region,side);
          const {data} = await worker.recognize(binary,{},{tsv:true});
          if (!active()) return;
          const section = document.createElement("section");
          section.innerHTML = `<strong></strong><div class="dimensionStrip"></div><div class="segments"></div>
            <button type="button" class="sec">${label} 구간 추가</button>
            ${side<2?'<button type="button" class="sec applyWidth">'+label+' 합계 확인·적용</button>':""}
            <p class="difference" role="status"></p>`;
          review.append(section);
          section.querySelector(".dimensionStrip").append(strip);
          const chips = section.querySelector(".segments");
          const apply = section.querySelector(".applyWidth");
          function values() {
            return Array.from(chips.querySelectorAll("input"),el=>el.value);
          }
          function refresh() {
            const parts = values();
            const valid = parts.every(v=>/^\d+$/.test(v) && +v>0);
            const total = totals[side] = valid ? parts.reduce((sum,v)=>sum+Number(v),0) : 0;
            section.querySelector("strong").textContent = label+" · "+(!parts.length?"구간 없음":valid?total.toLocaleString("ko-KR")+"mm":"양의 정수를 입력하세요");
            if (apply) apply.disabled = total<300 || total>300000;
            const pair = side-side%2;
            const warning = review.querySelectorAll(".difference")[pair+1];
            if (!warning) return;
            const a = totals[pair], b = totals[pair+1];
            const diff = Math.abs(a-b), ratio = diff/Math.max(a,b);
            warning.classList.toggle("largeDifference",!!a && !!b && ratio>0.005);
            warning.textContent = a && b ? `${pair?"좌우":"위아래"} 차이 ${diff}mm (${(ratio*100).toFixed(2)}%)`+
              (ratio>0.005?" · 0.5% 초과, 누락이나 오인식을 확인하세요.":"") : "양쪽 구간을 입력하면 합계를 비교합니다.";
          }
          function insert(value,low) {
            const chip = document.createElement("span");
            chip.classList.toggle("uncertain",low);
            chip.innerHTML = `<input inputmode="numeric" aria-label="${label} 구간 mm${low?", 신뢰도 낮음":""}"><button type="button" aria-label="${label} 구간 삭제">×</button>`;
            const field = chip.querySelector("input");
            field.value = value;
            field.oninput = refresh;
            field.onfocus = ()=>field.select();
            chip.querySelector("button").onclick = ()=>{chip.remove(); refresh();};
            chips.append(chip);
            return field;
          }
          const words = data.tsv.split("\n").map(line=>line.trim().split("\t"))
            .filter(cols=>cols[0]==="5" && /^\d+$/.test(cols[11]))
            .sort((a,b)=>a[6]-b[6]);
          for (const word of words) insert(word[11],+word[10]<75 || word[11].length<3);
          section.querySelector("button.sec").onclick = ()=>{insert("",false).focus(); refresh();};
          if (apply) apply.onclick = ()=>{
            if (file.disabled) return;
            accumulated = 0;
            width.value = values().join("+");
            updateWidth();
            result.scrollIntoView({block:"nearest"});
          };
          refresh();
        }
        progress.textContent = "인식이 끝났어요. 숫자를 확인하고 필요한 구간을 수정하세요.";
      } catch {
        if (active()) progress.textContent = "인식을 마치지 못했어요. 다시 시도하거나 가로 치수를 직접 입력하세요.";
      } finally {
        image?.close?.();
        worker?.terminate();
        if (id===scanId) scan.disabled = false;
      }
    };
    function clearResults() {
      resetScan();
      setMode(null);
      $("areaTools").hidden = true;
      boxes = []; selected = []; focusBox = null; chips.replaceChildren(); $("planLegend").hidden = true;
      trace.hidden = edit.hidden = save.disabled = canvas.hidden = true;
      resetWidth();
      rows.replaceChildren();
      status.textContent = "";
    }
    function drawCrop() {
      const [x,r,y,b] = edges;
      pen.drawImage(full,0,0);
      pen.fillStyle = "rgba(0,0,0,.55)";
      pen.fillRect(0,0,view.width,view.height);
      pen.drawImage(full,x,y,r-x,b-y,x,y,r-x,b-y);
      pen.strokeStyle = "#1764ed";
      pen.lineWidth = Math.max(2,Math.max(view.width,view.height)/100);
      pen.strokeRect(x,y,r-x,b-y);
      pen.fillStyle = "white";
      for (const cx of [x,(x+r)/2,r]) {
        for (const cy of [y,(y+b)/2,b]) {
          if (cx!==x && cx!==r && cy!==y && cy!==b) continue;
          pen.beginPath();
          pen.arc(cx,cy,pen.lineWidth*1.8,0,2*Math.PI);
          pen.fill();
          pen.stroke();
        }
      }
    }
    function setCrop(values) {
      drag = null;
      edges = values || [Math.floor(full.width*.1),Math.ceil(full.width*.9),Math.floor(full.height*.2),Math.ceil(full.height*.8)];
      $("cropHint").textContent = (values ? "" : "도면을 찾기 어려워 중앙을 선택했어요. 직접 맞춰 주세요. ") +
        "모서리나 변을 끌어 크기를 바꾸고 안쪽을 끌어 이동하세요.";
      crop.hidden = false;
      drawCrop();
    }
    // 화면 기준 양쪽 22px까지 잡을 수 있도록 캔버스 바깥 여백도 포함한다.
    stage.onpointerdown = e=>{
      if (drag || e.button!==0) return;
      const rect=view.getBoundingClientRect();
      const sx=full.width/rect.width, sy=full.height/rect.height;
      const x=(e.clientX-rect.left)*sx, y=(e.clientY-rect.top)*sy;
      const [l,r,t,b]=edges;
      if (x<l-22*sx || x>r+22*sx || y<t-22*sy || y>b+22*sy) return;
      function side(pos,a,b,unit) {
        const near = pos-a < b-pos ? 0 : 1;
        return Math.abs(pos-(near ? b : a))<=22*unit ? near : -1;
      }
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx,sy,start:edges.slice(),
        horizontal:side(x,l,r,sx),vertical:side(y,t,b,sy)};
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointermove = e=>{
      if (drag?.id!==e.pointerId) return;
      const {start,horizontal,vertical}=drag;
      function adjust(i,side,delta,max,unit) {
        const a=start[i], b=start[i+1], d=Math.round(delta*unit);
        const min=Math.min(b-a,Math.ceil(44*unit));
        if (side===0) edges[i]=Math.max(0,Math.min(b-min,a+d));
        else if (side===1) edges[i+1]=Math.min(max,Math.max(a+min,b+d));
        else if (horizontal<0 && vertical<0) {
          const shift=Math.max(-a,Math.min(max-b,d));
          edges[i]=a+shift;
          edges[i+1]=b+shift;
        }
      }
      adjust(0,horizontal,e.clientX-drag.x,full.width,drag.sx);
      adjust(2,vertical,e.clientY-drag.y,full.height,drag.sy);
      drawCrop();
    };
    stage.onlostpointercapture = e=>{ if (drag?.id===e.pointerId) drag=null; };
    $("cropAuto").onclick = ()=>setCrop(estimate?.slice());
    $("cropAll").onclick = ()=>setCrop([0,full.width,0,full.height]);
    edit.onclick = ()=>{
      clearResults();
      crop.hidden = false;
    };
    $("cropApply").onclick = ()=>{
      const [x,r,y,b] = edges;
      region = [x/full.width,y/full.height,(r-x)/full.width,(b-y)/full.height];
      canvas.width = r-x;
      canvas.height = b-y;
      original = photo.getImageData(x,y,r-x,b-y);
      crop.hidden = true;
      edit.hidden = false;
      if (furnishedView(original)) {
        status.textContent="3D 가구배치 이미지로 보여요. 가구가 없는 2D 평면도를 첨부해 주세요.";
        return;
      }
      scan.hidden = false;
      boxes = floorBoxes(original);
      $("areaTools").hidden = false;
      focusBox = null; rows.replaceChildren();
      canvas.hidden = false;
      colorIndex=0;
      renderRows();
      const legend=$("planLegend");
      const uncertain=planQuestions(boxes);
      legend.hidden=!uncertain.length;
      legend.textContent="이름을 선택하면 해당 공간을 사용해요. 건너뛰면 목록에만 남아요.";
      for(const a of uncertain) {
        const group=document.createElement("span");
        group.className="planChoices";
        group.textContent=a.n+"번";
        for(const name of ["드레스룸","창고","다용도실","사용 안 함"]) {
          const button=document.createElement("button");
          button.type="button";
          button.className="sec";
          button.textContent=name;
          button.onclick=()=>{
            for(const b of group.querySelectorAll("button")) b.setAttribute("aria-pressed",String(b===button));
            a.check.checked=name!=="사용 안 함";
            a.type.value=a.check.checked?name:"미확정";
            resetWidth();
            inspect(a);
          };
          group.append(button);
        }
        legend.append(group);
      }
      const skip=document.createElement("button");
      skip.type="button";
      skip.className="sec";
      skip.textContent="건너뛰기";
      skip.onclick=()=>legend.hidden=true;
      legend.append(skip);
    };
    file.onchange = async () => {
      const image = file.files[0];
      if (!image) return;
      clearResults();
      crop.hidden = true;
      source = null;
      status.textContent = "사진을 여는 중…";
      let bitmap;
      try {
        bitmap = await decodePhoto(image);
        if (!file.isConnected || !$("dlg").open || file.files[0] !== image) return;
        const ratio = Math.min(1,960/Math.max(bitmap.width,bitmap.height));
        full.width = view.width = Math.max(1,Math.round(bitmap.width*ratio));
        full.height = view.height = Math.max(1,Math.round(bitmap.height*ratio));
        photo.fillStyle = "white";
        photo.fillRect(0,0,full.width,full.height);
        photo.drawImage(bitmap,0,0,full.width,full.height);
        source = image;
        estimate = estimatePlanCrop(photo.getImageData(0,0,full.width,full.height));
        setCrop(estimate?.slice());
        status.textContent = "";
      } catch {
        if (file.files[0] === image) status.textContent = "이미지를 읽지 못했어요. PNG, JPEG, WebP 파일을 선택해 주세요.";
      } finally { bitmap?.close?.(); }
    };
    $("dlgF").scrollTop = 0;
  }

  function newDlg(first) {
    dlg(
      first ? "하루 공간에 오신 걸 환영해요" : "새 평면도",
      (first ? `<p class="note">평면도에 가구와 바닥·벽지를 배치해 보고, 매장 상담에 쓸 도면으로 뽑을 수 있어요. 기록은 이 휴대폰에만 저장돼요.</p>` : "") +
        `<label class="f">이름<input name="pn" maxlength="20" value="${D.projects.some((x) => !x.sample) ? "이사 갈 집" : "우리 집"}"></label>` +
        `<div class="ops"><button type="button" class="op big" data-photo="1"><b>평면도 사진으로 따라 그리기</b><span>내 평면도 사진을 깔고 길이를 맞춘 뒤 그려요</span></button><button type="button" class="op big" data-plan="1"><b>평면도 캡처로 방 자동 입력</b><span>바닥색으로 찾은 방을 확인하고 새 도면을 만들어요</span></button>${Object.entries(TPL)
          .map(([k, t]) => `<button type="button" class="op" data-tpl="${k}">${preview31(t.make())}<b>${t.n.split(" (")[0]}</b><span>${t.n.includes("(") ? t.n.split("(")[1].replace(")", "") : ""}</span></button>`)
          .join("")}<button type="button" class="op" data-tpl="blank">${preview31({rooms:[],ops:[]})}<b>빈 도면</b><span>방을 직접 그려요</span></button></div>`,
      null,
    );
  }
  async function openP() {
    if(focusId) leaveRoom();
    const p = P();
    bgSrc = p && p.bg ? await bgUrl(p) : "";
    fit();
    rTray();
  }

  /* ---------- 관리 메뉴 ---------- */
  function preview31(p) {
    if (!p.rooms.length) return `<svg class="preview31" viewBox="0 0 160 100" aria-hidden="true"><rect x="30" y="15" width="100" height="70" rx="4" fill="none" stroke="#FF5A36" stroke-dasharray="5 4"/><path d="M80 39v22M69 50h22" stroke="#FF5A36" stroke-width="2"/></svg>`;
    const x=Math.min(...p.rooms.map(r=>r.x)), y=Math.min(...p.rooms.map(r=>r.y)), w=Math.max(...p.rooms.map(r=>r.x+r.w))-x, h=Math.max(...p.rooms.map(r=>r.y+r.h))-y;
    return `<svg class="preview31" viewBox="${x-30} ${y-30} ${w+60} ${h+60}" aria-hidden="true">${p.rooms.map(r=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${fl(r.fl).c}" stroke="#1C1C1A" stroke-width="7"/>`).join("")}${(p.ops||[]).filter(o=>o.t==="win").map(o=>`<path d="M${o.x} ${o.y}l${o.o==="h"?o.len:0} ${o.o==="v"?o.len:0}" stroke="#696966" stroke-width="10"/>`).join("")}</svg>`;
  }
  function setPanel(open) {
    const was = $("editor31").classList.contains("panelClosed");
    $("tray").hidden=!open;
    $("editor31").classList.toggle("panelClosed", !open);
    if (was === open && !focusId) fit();
    $("panelToggle").setAttribute("aria-expanded",String(open));
    $("panelLabel").textContent=open?"접기 ▾":"펼치기 ▴";
  }
  $("panelToggle").onclick=()=>setPanel($("tray").hidden);
  function showEditor() {
    $("projectHome").hidden=true; $("editor31").hidden=false;
    $("bMenu").hidden=false; $("bSheet").hidden=false;
  }
  function projectHome() {
    if(focusId) leaveRoom();
    if (mode) endMode();
    const c=P();
    $("editor31").hidden=true; $("bMenu").hidden=true; $("bSheet").hidden=true;
    const home=$("projectHome"); home.hidden=false;
    const ex=!!c.sample, spent=c.exps.reduce((a,e)=>a+num(e.amount),0);
    home.innerHTML=`<div class="homeIntro"><span class="eyebrow31">MY SPACE</span><h2>나의 하루가 머무는 공간</h2><p>우리 집의 설계부터 입주까지</p></div>`+
      (ex
        ? `<div class="homeHero">${preview31(c)}<div><span class="eyebrow31">예시 평면도</span><h3>내 집 평면도를 만들어 보세요</h3><p>사진으로 따라 그리거나 기본 구조에서 시작할 수 있어요. 예시는 둘러보기용이에요.</p><button type="button" class="pri" data-newhome>새 평면도 시작 →</button><button type="button" class="sec homeSub" data-resume>예시 둘러보기</button></div></div>`
        : `<div class="homeHero">${preview31(c)}<div><span class="eyebrow31">마지막 작업</span><h3>${esc(c.name)}</h3><p>${f1(area(c))}㎡ · 약 ${f1(area(c)/3.305785)}평 (도면 합산)</p><button type="button" class="pri" data-resume>마지막 편집 이어가기 →</button></div></div>`)+
      `<div class="row sp"><h3>내 평면도</h3><button type="button" class="sec" data-newhome>+ 새 평면도</button></div><div class="homeList">${D.projects.map(p=>`<button type="button" class="homeProject" data-homepid="${esc(p.id)}">${preview31(p)}<b>${esc(p.name)}</b><small>${p.sample?"예시 · 둘러보기용":f1(area(p))+"㎡"+(p.id===c.id?" · 최근 작업":"")}</small></button>`).join("")}</div><a class="sec homeLink" href="../">오늘 하루 열기 →</a><p class="note">기록은 이 기기의 브라우저에 저장돼요. 평면도 관리에서 백업할 수 있어요.</p>`;
    if (!ex) { const section=document.createElement("section"); section.className="manage41"; section.innerHTML=dashboard41(c)+moveButton51(); home.querySelector(".homeHero").after(section); }
    home.focus({preventScroll:true});
  }
  $("projectHome").addEventListener("click",e=>{
    const b=e.target.closest("button"); if(!b)return;
    if(b.dataset.move51){move51(b.dataset.move51);return;}
    if(b.dataset.m41){manage41(b.dataset.m41);return;}
    if(b.hasAttribute("data-newhome")){newDlg(hasSample());return;}
    if(b.hasAttribute("data-resume")||b.dataset.homepid){
      const id=b.dataset.homepid||P().id;
      if(!D.projects.some(p=>p.id===id))return;
      if(id!==P().id){D.current=id;undo=[];redo=[];sel=null;persist();}
      showEditor();openP();
    }
  });
  $("bHome").onclick = projectHome;
  $("bMenu").onclick = () => menuAct("main");
  function menuAct(a) {
    const p = P();
    if (a === "m41") { manage41("main"); return; }
    if (a === "geo531") { precision531(); return; }
    if (a === "main")
      dlg(
        "평면도 관리",
        `<div class="row add41"><label class="f">평면도 이름<input name="pn" maxlength="20" value="${esc(p.name)}"></label><button class="pri" value="ok">저장</button></div>` +
          `<div class="hr"></div><div class="ops"><button type="button" class="op big" data-act="m41"><b>인테리어 프로젝트 관리</b><span>이사일·예산 · 체크리스트 · 구매 배송</span></button><button type="button" class="op" data-act="ev"><b>일정</b><span>배송·시공·상담 ${p.events.length + deliveries41(p).length}건</span></button><button type="button" class="op" data-act="ex"><b>지출</b><span>${won(p.exps.reduce((a, e) => a + num(e.amount), 0))}</span></button><button type="button" class="op" data-act="lg"><b>오늘 배치 기록</b><span>오늘 하루에도 보여요</span></button><button type="button" class="op" data-act="geo531"><b>정밀 설계</b><span>비정형 방 초안</span></button><button type="button" class="op" data-act="bak"><b>백업</b><span>받기·불러오기</span></button></div>` +
          `<div class="hr"></div><p class="note">하루 앱</p><div class="row wrapLinks"><a class="sec" href="../">오늘 하루</a><a class="sec" href="../couple/">우리 하루</a><a class="sec" href="../money/">하루 머니</a><a class="sec" href="../move/">하루 이사</a><a class="sec" href="../meal/">하루 식사</a></div><div class="hr"></div><button type="button" class="sec dz" data-act="delp">이 평면도 지우기</button><p class="note">하루 공간 · 기록은 이 휴대폰에만 저장돼요. <a href="./privacy.html">개인정보 처리방침</a></p>`,
        (f) =>
          commit((p) => {
            p.name = f.pn.value.trim() || p.name;
          }),
      );
    else if (a === "ev")
      dlg(
        "일정",
        `<div class="lst">${[...p.events.map((e) => ({ e, k: e.date + (e.time || "") })), ...deliveries41(p).map((x) => ({ x, k: x.delivery + "99" }))]
          .sort((a, b) => a.k.localeCompare(b.k))
          .map(({ e, x }) => e ? `<div class="li"><span><b>${esc(e.date.slice(5).replace("-", "/"))}</b> ${esc(e.title)} <small>${esc(e.time || "")}</small></span><button type="button" class="ib del" data-evdel="${e.id}" aria-label="${esc(e.title)} 지우기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>` : `<div class="li"><span><b>${esc(md41(x.delivery))}</b> ${esc(x.title)} 배송 <small>구매 목록</small></span><button type="button" class="sec" data-m41="buy">보기</button></div>`)
          .join("") || '<p class="note">배송, 시공, 매장 상담, 이사 날짜를 적어 두면 오늘 하루 일정에도 보여요.</p>'}</div><div class="row"><label class="f">날짜<input name="dt" type="date" value="${today()}"></label><label class="f">시간(선택)<input name="tm" type="time"></label></div><label class="f">내용<input name="ti" maxlength="40" placeholder="침대 배송"></label><div class="row sp"><button type="button" class="sec" data-act="main">뒤로</button><button class="pri" value="ok">추가</button></div>`,
        (f) => {
          if (!f.ti.value.trim() || !f.dt.value) {
            toast("날짜와 내용을 적어 주세요.");
            return false;
          }
          commit((p) => p.events.push({ id: uid(), date: f.dt.value, time: f.tm.value || "", title: f.ti.value.trim() }));
          setTimeout(() => menuAct("ev"));
        },
      );
    else if (a === "ex") {
      const tot = p.exps.reduce((a, e) => a + num(e.amount), 0);
      dlg(
        "지출",
        `<p class="note">합계 <b>${won(tot)}</b>${p.budget ? ` · 예산 ${won(p.budget)}의 ${Math.round((tot / p.budget) * 100)}%` : ""}</p><div class="lst">${p.exps
          .slice()
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((e) => `<div class="li"><span><b>${esc(e.date.slice(5).replace("-", "/"))}</b> ${esc(e.title)} <small>${won(e.amount)} · ${esc(spaceName41(p,e.room41))}${e.buy41 ? " · 구매" : ""}</small></span><button type="button" class="ib del" data-exdel="${e.id}" aria-label="${esc(e.title)} 지우기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`)
          .join("")}</div><div class="row"><label class="f">날짜<input name="dt" type="date" value="${today()}"></label><label class="f">금액(원)<input name="am" inputmode="numeric" placeholder="189000"></label></div><label class="f">내용<input name="ti" maxlength="40" placeholder="거실 커튼"></label><label class="f">공간<select name="room41">${options41(p,"")}</select></label><div class="row sp"><button type="button" class="sec" data-act="main">뒤로</button><button class="pri" value="ok">추가</button></div>`,
        (f) => {
          const am = Math.round(num(f.am.value.replace(/[^0-9]/g, ""), 0));
          if (!am || !f.ti.value.trim() || !f.dt.value) {
            toast("날짜, 금액, 내용을 적어 주세요.");
            return false;
          }
          commit((p) => p.exps.push({ id: uid(), date: f.dt.value, amount: am, title: f.ti.value.trim(), room41:f.room41.value }));
          setTimeout(() => menuAct("ex"));
        },
      );
    } else if (a === "lg") {
      const rs = {};
      p.items.forEach((i) => {
        const r = roomAt(p, i.x, i.y);
        if (r) (rs[r.n] = rs[r.n] || []).push(i.n);
      });
      const auto = Object.entries(rs)
        .slice(0, 2)
        .map(([r, L]) => `${r}에 ${L[0]}${L.length > 1 ? " 외 " + (L.length - 1) + "개" : ""}`)
        .join(", ");
      dlg(
        "오늘 배치 기록",
        `<div class="lst">${p.logs
          .slice(-5)
          .reverse()
          .map((e) => `<div class="li"><span><b>${esc(e.date.slice(5).replace("-", "/"))}</b> ${esc(e.note)}</span><button type="button" class="ib del" data-lgdel="${e.id}" aria-label="기록 지우기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`)
          .join("")}</div><label class="f">오늘 바꾼 것<textarea name="nt" maxlength="120">${esc(auto ? auto + " 배치했다." : "")}</textarea></label><div class="row sp"><button type="button" class="sec" data-act="main">뒤로</button><button class="pri" value="ok">기록하기</button></div>`,
        (f) => {
          const t = f.nt.value.trim();
          if (!t) return false;
          commit((p) => p.logs.push({ id: uid(), date: today(), note: t.slice(0, 120) }));
          toast("기록했어요. 오늘 하루에서도 볼 수 있어요.");
        },
      );
    } else if (a === "bak")
      dlg(
        "백업",
        `<p class="note">휴대폰을 바꾸거나 브라우저 기록을 지우면 평면도가 사라질 수 있어요. 가끔 백업 파일을 받아 두세요. 백업에는 모든 평면도와 밑그림 사진이 들어가요.</p><div class="row"><button type="button" class="pri" data-act="bakdl">백업 받기</button><button type="button" class="sec" data-act="bakup">백업 불러오기</button></div><div class="row sp"><button type="button" class="sec" data-act="main">뒤로</button></div>`,
        null,
      );
    else if (a === "bakdl") backup();
    else if (a === "bakup") $("fBak").click();
    else if (a === "delp")
      dlg("평면도 지우기", `<p class="note"><b>${esc(p.name)}</b>을(를) 지울까요? 백업이 없으면 되돌릴 수 없어요.</p><div class="row sp"><button type="button" class="sec" data-act="main">취소</button><button class="pri dangerFill" value="ok">지우기</button></div>`, () => {
        if (p.bg) imgDel(p.bg.id);
        D.projects = D.projects.filter((x) => x.id !== p.id);
        if (!D.projects.length) D.projects.push(blankP("우리 집"));
        D.current = D.projects[0].id;
        undo = [];
        redo = [];
        persist();
        setTimeout(openP);
      });
  }
  async function backup() {
    const imgs = {};
    for (const p of D.projects)
      if (p.bg) {
        const b = await imgGet(p.bg.id).catch(() => null);
        if (b) imgs[p.bg.id] = await new Promise((ok) => {
          const r = new FileReader();
          r.onload = () => ok(r.result);
          r.readAsDataURL(b);
        });
      }
    const blob = new Blob([JSON.stringify({ app: "haruSpace", v: 1, at: new Date().toISOString(), data: D, images: imgs })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "하루 공간_백업_" + today() + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast("백업 파일을 받았어요.");
  }
  let imp43 = null;
  async function importBackup43(o, list) {
    const need = new Set(list.map((p) => p.bg && p.bg.id).filter(Boolean));
    const imageIds = new Map();
    for (const [id, du] of Object.entries(o.images || {})) {
      if (!need.has(id)) continue;
      if (!/^bg_[a-z0-9]+$/.test(id) || !/^data:image\/(jpeg|png|webp);base64,/.test(du)) continue;
      const [h, b64] = du.split(","),
        bin = atob(b64),
        u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const newId = "bg_" + uid();
      await imgPut(newId, new Blob([u8], { type: h.slice(5, h.indexOf(";")) }));
      imageIds.set(id, newId);
    }
    const copies = list.map((p) => ({ ...blankP(), ...p, sample: undefined, id: uid(), origin43: p.origin43 || p.id, name: p.name + " (복원)", bg: p.bg && imageIds.has(p.bg.id) ? { ...p.bg, id: imageIds.get(p.bg.id) } : null,
      events: p.events.map((e) => ({ ...e, id: uid() })), exps: p.exps.map((e) => ({ ...e, origin43: e.origin43 || e.id, id: uid() })), logs: p.logs.map((e) => ({ ...e, origin43: e.origin43 || e.id, id: uid() })) }));
    copies.forEach((p) => delete p.sample);
    const custom = [...(D.custom||[])];
    for(const i of o.data.custom||[]){
      if(i?.mine && /^own[a-z0-9]+$/.test(i.k) && typeof i.n==="string" && categories.includes(i.cat) &&
         Number.isFinite(i.w)&&Number.isFinite(i.d)&&!custom.some(f=>f.k===i.k))custom.push(i);
    }
    const candidate = { ...D, custom, current: copies[0].id, projects: [...D.projects.filter((x) => !x.sample), ...copies] };
    writeDesigns(candidate);
    D = candidate;
    sample = null;
    undo = [];
    redo = [];
    persist();
    if ($("dlg").open) $("dlg").close();
    if ($("projectHome").hidden) openP(); else projectHome();
    toast("평면도 " + copies.length + "개를 불러왔어요.");
  }
  $("dlgB").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-imp43]");
    if (!b || !imp43) return;
    const list = imp43.lists[b.dataset.imp43], o = imp43.o;
    if (!list || !list.length) return;
    imp43 = null;
    $("dlgB").querySelectorAll("button").forEach((x) => (x.disabled = true));
    try { await importBackup43(o, list); } catch (_) { toast("백업을 불러오지 못했어요. 저장 공간을 확인해 주세요."); if ($("dlg").open) $("dlg").close(); }
  });
  $("fBak").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const raw = JSON.parse(await f.text());
      const o = raw.space43 || raw;
      if (!o || o.app !== "haruSpace" || o.v !== 1 || !o.data || !Array.isArray(o.data.projects) || !o.data.projects.length) throw 0;
      const keys = ["rooms", "ops", "items", "lts", "events", "exps", "logs"];
      if (!o.data.projects.every(p => p && typeof p.id === "string" && typeof p.name === "string" && keys.every(k => Array.isArray(p[k]) && p[k].every(x => x && typeof x === "object" && typeof x.id === "string")))) throw 0;
      if (!o.data.projects.every(p=>valid41(p)&&(!p.alternative||(valid41(p.alternative)&&["items","lts","exps"].every(k=>Array.isArray(p.alternative[k])&&p.alternative[k].every(i=>i&&typeof i.id==="string"))))&&valid51(p)&&valid531(p))) throw 0;
      const real = o.data.projects.filter(p => !p.sample);
      const incoming = real.filter(p=>!D.projects.some(q=>!q.sample&&(q.id===p.id||(q.origin43||q.id)===(p.origin43||p.id))));
      if (!real.length) { toast("불러올 평면도가 없는 백업이에요."); return; }
      const dup = real.filter((p) => !incoming.includes(p)),
        names = (L) => L.map((p) => esc(p.name)).join(", ");
      imp43 = { o, lists: { new: incoming, all: real } };
      dlg(
        "백업 불러오기",
        `<p class="note">지금 평면도는 그대로 두고, 백업의 평면도를 더해요.</p>` +
          (incoming.length ? `<p class="note">새 평면도 ${incoming.length}개 · <b>${names(incoming)}</b></p>` : "") +
          (dup.length ? `<p class="note">이미 있는 평면도 ${dup.length}개 · <b>${names(dup)}</b><br>예전 상태로 되돌리고 싶다면 복사본으로 추가하세요. 지금 평면도는 지워지지 않고, 이름에 '(복원)'이 붙은 복사본이 하나 더 생겨요.</p>` : "") +
          (incoming.length ? `<button type="button" class="pri" data-imp43="new">${dup.length ? "새 평면도만 추가 (" + incoming.length + "개)" : "추가하기 (" + incoming.length + "개)"}</button>` : "") +
          (dup.length ? `<button type="button" class="${incoming.length ? "sec" : "pri"}" data-imp43="all">${incoming.length ? "이미 있는 것도 복사본으로 추가 (" + real.length + "개)" : "복사본으로 추가 (" + dup.length + "개)"}</button>` : "") +
          `<button type="button" class="sec imp43x" data-x>취소</button>`,
        null,
      );
    } catch (_) {
      toast("하루 공간 백업 파일이 아니에요.");
    }
  });

  /* ---------- 상담 자료 ---------- */
  $("bSheet").onclick = () => sheet();
  function sheet() {
    const p = P();
    if (!p.rooms.length) {
      toast("방을 하나 이상 그리면 상담 자료를 만들 수 있어요.");
      return;
    }
    const b = bounds(p, true),
      pad = Math.max(b.w, b.h) * 0.09,
      fs = Math.max(b.w, b.h) / 38;
    const vb2 = `${b.x - pad - fs * 2.5} ${b.y - pad - fs * 2.5} ${b.w + pad * 2 + fs * 2.5} ${b.h + pad * 2 + fs * 2.5}`;
    const rows = p.items.map((i, n) => {
      const r = roomAt(p, i.x, i.y);
      return `<tr><th scope="row">${n + 1}</th><td>${esc(i.n)}</td><td>${esc(i.w)}×${esc(i.d)}</td><td>${ownership[disposition(p,i)]} ${esc(i.memo || "")}</td><td>${esc(r ? r.n : "")}</td><td class="n">${i.price ? won(i.price) : ""}</td></tr>`;
    });
    const lc = {};
    p.lts.forEach((l) => {
      const k = l.n + "|" + (l.k === "socket" || l.k === "switch" ? "벽" : "천장");
      lc[k] = (lc[k] || 0) + 1;
    });
    Object.entries(lc).forEach(([k, c]) => {
      const [n, where] = k.split("|");
      rows.push(`<tr><th scope="row">·</th><td>${esc(n)}</td><td>${c}개</td><td>${where}</td><td>전체</td><td class="n"></td></tr>`);
    });
    const fa = {};
    p.rooms.forEach((r) => (fa[fl(r.fl).n] = (fa[fl(r.fl).n] || 0) + m2(r.w, r.h)));
    const wa = {};
    p.rooms.forEach((r) => {
      const ops = p.ops.filter((o) => {
        const bx = opBox(o);
        return bx.x + bx.w >= r.x - 2 && bx.x <= r.x + r.w + 2 && bx.y + bx.h >= r.y - 2 && bx.y <= r.y + r.h + 2;
      });
      const cut = ops.reduce((a, o) => a + (o.t === "open" ? (o.len / 100) * 2.3 : o.t === "door" ? (o.len / 100) * 2.1 : (o.len / 100) * 1.2), 0) / 2;
      wa[wl(r.wl).n] = (wa[wl(r.wl).n] || 0) + Math.max(0, (2 * (r.w + r.h)) / 100 * 2.3 - cut);
    });
    const est = p.items.filter(i=>disposition(p,i)==="buy").reduce((a,i)=>a+num(i.price),0),
      spent = p.exps.reduce((a, e) => a + num(e.amount), 0);
    const H = `<div class="shbar"><button type="button" class="sec" data-shx>닫기</button><h2>상담 자료</h2><button type="button" class="pri" data-shp>PDF로 저장</button></div>
<div class="paper" id="paper">
<section class="pl"><div class="row sp"><h1>${esc(p.name)} · 인테리어 상담용 도면</h1><span class="small">단위 cm · 면적 ㎡</span></div>
<svg viewBox="${vb2}" role="img" aria-label="${esc(p.name)} 평면도" class="paperPlan">${planBody(p, { fs, print: true, nums: true })}</svg>
<div class="row small legendRow"><span>■ 파란 띠: 창문</span><span>호: 문 여는 방향</span><span>● 매입등</span><span>⊠ 시스템 에어컨</span>${p.lts.some((l) => l.k === "socket") ? `<span class="legendIcon"><svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">${furnSvg("socket", 18, 12)}</svg>콘센트</span>` : ""}${p.lts.some((l) => l.k === "switch") ? `<span class="legendIcon"><svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true">${furnSvg("switch", 18, 12)}</svg>스위치</span>` : ""}<span>숫자: 품목 번호</span></div></section>
<aside class="pr"><div class="tb"><img src="./icon-192.png" alt=""><div class="grow"><p><b>하루 공간</b></p><p class="small">작성 ${today().replace(/-/g, ".")}</p></div><p class="small rightText">주소는<br>넣지 않았어요</p></div>
<table class="t"><thead><tr><th scope="col" class="col7">#</th><th scope="col" class="col25">품목</th><th scope="col" class="col18">크기</th><th scope="col" class="col20">색·자재</th><th scope="col" class="col13">위치</th><th scope="col" class="col17">가격</th></tr></thead><tbody>${rows.join("") || '<tr><th scope="row">·</th><td>배치한 가구 없음</td><td></td><td></td><td></td><td></td></tr>'}</tbody></table>
<table class="t"><thead><tr><th scope="col" class="col40">마감재</th><th scope="col" class="col30">종류</th><th scope="col" class="col30">수량(참고)</th></tr></thead><tbody>${Object.entries(fa).map(([n, a]) => `<tr><td>바닥</td><td>${esc(n)}</td><td class="n">약 ${f1(a * 1.05)}㎡</td></tr>`).join("")}${Object.entries(wa).map(([n, a]) => `<tr><td>벽지</td><td>${esc(n)}</td><td class="n">약 ${f1(a)}㎡</td></tr>`).join("")}</tbody></table>
<div class="kp"><div><p>전용 면적</p><b>${f1(area(p))}㎡ · ${f1(area(p) / 3.3058)}평</b></div><div><p>${est ? "가구 예상 금액" : "쓴 돈"}</p><b>${won(est || spent)}</b></div></div>
<p class="small">면적과 수량은 그린 도면으로 계산한 참고값이에요(바닥 손실 5%, 천장고 2.3m 기준). 정확한 수량은 실측으로 확인하세요.</p>
<div class="memo"><b class="memoTitle">상담 메모</b><i></i><i></i><i></i></div></aside></div>`;
    $("sheet").innerHTML = H;
    $("sheet").hidden = false;
  }
  $("sheet").addEventListener("click", (e) => {
    if (e.target.closest("[data-shx]")) {
      $("sheet").hidden = true;
      $("sheet").innerHTML = "";
    } else if (e.target.closest("[data-shp]")) {
      toast("인쇄 화면에서 ‘PDF로 저장’을 고르세요.");
      setTimeout(() => print(), 300);
    }
  });

  /* ---------- 알림 ---------- */
  let tt;
  function toast(m, act, fn) {
    const t = $("toast"), host = $("dlg").open ? $("dlg") : document.body;
    if (t.parentNode !== host) host.appendChild(t);
    t.innerHTML = esc(m) + (act ? `<button type="button">${esc(act)}</button>` : "");
    if (act) t.querySelector("button").onclick = () => {
      t.classList.remove("on");
      fn();
    };
    t.classList.add("on");
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove("on"), act ? 5000 : 2600);
  }

  /* ---------- 기타 버튼 ---------- */
  $("bUndo").onclick = () => swap(undo, redo);
  $("bRedo").onclick = () => swap(redo, undo);
  $("bZi").onclick = () => zoomAt(1.3, vb.x + vb.w / 2, vb.y + vb.h / 2);
  $("bZo").onclick = () => zoomAt(1 / 1.3, vb.x + vb.w / 2, vb.y + vb.h / 2);
  $("bFit").onclick = fit;
  let lastW = 0;
  new ResizeObserver(() => {
    const r = cv.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    if (focused()) fitRoom(focused());
    else if (lastW < 10) fit();
    else {
      const cx = vb.x + vb.w / 2,
        cy = vb.y + vb.h / 2,
        h = vb.w * (r.height / r.width);
      vb = { x: cx - vb.w / 2, y: cy - h / 2, w: vb.w, h };
      draw();
    }
    lastW = r.width;
  }).observe(cv);
  addEventListener("keydown", (e) => {
    if (!$("projectHome").hidden || $("dlg").open || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if ((e.key === "Delete" || e.key === "Backspace") && sel) $("sDel").click();
    if (e.key === "Escape") {
      sel = null;
      if (mode) endMode();
      draw();
    }
  });


  const defaults41=["실측 및 평면도 확인","인테리어 예산 확정","시공 업체 상담","가구 및 가전 선택","배송 일정 확인","입주 청소 예약","이사 예약","최종 점검"];
  const tasks41=p=>Array.isArray(p.tasks41)?p.tasks41:[];
  function buys41(p){return Array.isArray(p.buys41)?p.buys41:[];}
  const budgets41=p=>p.budgets41&&typeof p.budgets41==='object'&&!Array.isArray(p.budgets41)?p.budgets41:{};
  const valid41=p=>(p.tasks41===undefined||Array.isArray(p.tasks41)&&p.tasks41.every(t=>t&&typeof t.id==='string'&&typeof t.title==='string'&&typeof t.done==='boolean'))&&(p.buys41===undefined||Array.isArray(p.buys41)&&p.buys41.every(t=>t&&typeof t.id==='string'&&typeof t.title==='string'&&Number.isFinite(t.amount)&&t.amount>=0))&&(p.budgets41===undefined||p.budgets41&&typeof p.budgets41==='object'&&!Array.isArray(p.budgets41)&&Object.values(p.budgets41).every(n=>Number.isFinite(n)&&n>=0));
  function day41(date,base=today()) { if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return '미정'; const d=Math.round((Date.parse(date)-Date.parse(base))/86400000); return !Number.isFinite(d)?'미정':d===0?'D-day':d>0?'D-'+d:'D+'+(-d); }
  function progress41(p){const t=tasks41(p),n=t.filter(x=>x.done).length;return {n,total:t.length,pct:t.length?Math.round(n/t.length*100):0};}
  function spaceName41(p,id){return !id?'미분류':p.rooms.find(r=>r.id===id)?.n||'삭제된 공간';}
  function options41(p,id){return '<option value="">미분류</option>'+p.rooms.map(r=>`<option value="${esc(r.id)}" ${r.id===id?'selected':''}>${esc(r.n)}</option>`).join('')+(id&&!p.rooms.some(r=>r.id===id)?`<option selected value="${esc(id)}">삭제된 공간</option>`:'');}
  const states41={planned:'구매 예정',ordered:'주문 완료',shipping:'배송 중',delivered:'배송 완료',cancelled:'취소'};
  /* v0.4.2: 구매 항목 ↔ 지출(buy41) · 배송일 → 일정 */
  const paid41=(p,x)=>p.exps.find(e=>e.buy41===x.id);
  function deliveries41(p){return buys41(p).filter(x=>x&&x.status!=='cancelled'&&/^\d{4}-\d{2}-\d{2}$/.test(x.delivery||''));}
  const pending41=(p,room)=>buys41(p).filter(x=>x.status!=='cancelled'&&!paid41(p,x)&&(room===undefined||(x.room||'')===room)).reduce((a,x)=>a+num(x.amount),0);
  const spent41=(p,room)=>p.exps.filter(e=>room===undefined||(e.room41||'')===room).reduce((a,e)=>a+num(e.amount),0);
  const man41=n=>n>=10000&&n%1000===0?(n/10000).toLocaleString('ko-KR')+'만원':won(n);
  const md41=d=>d?d.slice(5).replace('-','/'):'';
  function dashboard41(p,inDlg){
    const g=progress41(p),b=buys41(p),sp=spent41(p),pe=pending41(p),ev=p.events.length+deliveries41(p).length,pct=p.budget?Math.round((sp+pe)/p.budget*100):0;
    return `<div class="hero41"><small>이사 준비 · ${esc(p.move||'날짜 미정')}</small><h2>${day41(p.move)}</h2>`+
      `<div class="stat41"><span>준비 ${g.total?g.pct+'%':'-'}</span><progress max="100" value="${g.pct}" aria-label="준비 진행률"></progress></div>`+
      `<div class="stat41"><span>예상 사용률 ${p.budget?pct+'%':'-'}</span><progress max="100" value="${Math.min(100,pct)}" aria-label="예상 예산 사용률"></progress></div>`+
      `<small>지출 ${won(sp)}${p.budget?' / 예산 '+won(p.budget):' · 예산 미설정'}${pe?' · 결제 예정 '+won(pe):''}</small><small>일정 ${ev}건 · 배치 기록 ${p.logs.length}건</small></div>`+
      `<div class="ops">${inDlg?'':`<button type="button" class="op" data-m41="main"><b>이사일·예산</b><span>${p.move?esc(md41(p.move))+' 이사':'이사일 미정'} · ${p.budget?man41(p.budget):'예산 미설정'}</span></button>`}<button type="button" class="op" data-m41="tasks"><b>준비 체크리스트</b><span>${g.n}/${g.total} 완료</span></button><button type="button" class="op" data-m41="budget"><b>공간별 예산·지출</b><span>예산 배분 및 실제 지출</span></button><button type="button" class="op${inDlg?' big':''}" data-m41="buy"><b>구매·배송 관리</b><span>${b.filter(x=>x.status==='delivered').length}/${b.length} 배송 완료</span></button></div>`;
  }
  const btn41=(action,label,id='')=>`<button type="button" class="sec" data-m41="${action}" data-id41="${esc(id)}">${label}</button>`;
  const x41=(action,id,title)=>`<button type="button" class="ib del" data-m41="${action}" data-id41="${esc(id)}" aria-label="${esc(title)} 지우기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  const money41=v=>Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.round(num(String(v).replace(/[^0-9.]/g,''),0))));
  function change41(fn){commit(fn);if(!$('projectHome').hidden)projectHome();}
  function del41(fn,view,msg){change41(fn);manage41(view);toast(msg||'지웠어요.','되돌리기',()=>{swap(undo,redo);if(!$('projectHome').hidden)projectHome();if($('dlg').open)manage41(view);});}
  function buyFromItem41(q,i){i.use="buy";return {id:uid(),title:String(i.n).slice(0,80),room:roomAt(q,i.x,i.y)?.id||'',shop:'',amount:money41(i.price),delivery:'',status:'planned',item41:i.id};}
  function manage41(a,id=''){
    const p=P(); if(p.sample){toast('먼저 내 평면도를 만들어 주세요.');return;}
    const back=btn41('main','프로젝트 관리');
    if(a==='main'){dlg('프로젝트 관리',`<div class="row"><label class="f">이사 예정일<input type="date" name="mv" value="${esc(p.move)}"></label><label class="f">전체 예산(원)<input inputmode="numeric" name="bd" value="${p.budget||''}" placeholder="20000000"></label></div><button class="pri" value="ok">저장</button>${dashboard41(p,true)}${moveButton51()}`,f=>change41(q=>{q.move=/^\d{4}-\d{2}-\d{2}$/.test(f.mv.value)?f.mv.value:'';q.budget=money41(f.bd.value);}));return;}
    if(a==='tasks'){const t=tasks41(p),g=progress41(p),missing=defaults41.some(d=>!t.some(x=>x.title===d));dlg('준비 체크리스트',`<p class="note">${g.n}/${g.total} 완료 · 항목을 누르면 완료 표시가 바뀌어요</p><div class="lst">${t.map(x=>`<div class="li"><button type="button" class="chk41" data-m41="toggle" data-id41="${esc(x.id)}" aria-pressed="${x.done}"><i aria-hidden="true"></i><span>${esc(x.title)}</span></button>${x41('taskdel',x.id,x.title)}</div>`).join('')||'<p class="note">아직 항목이 없어요. 기본 준비 항목으로 시작해 보세요.</p>'}</div>${missing?btn41('defaults','기본 준비 항목 추가'):''}<div class="row add41"><label class="f">새 항목<input name="ti" maxlength="80" placeholder="커튼 실측"></label><button class="pri" value="ok">추가</button></div>${back}`,f=>{if(!f.ti.value.trim()){toast('항목 이름을 적어 주세요.');return false;}change41(q=>q.tasks41=[...tasks41(q),{id:uid(),title:f.ti.value.trim(),done:false}]);setTimeout(()=>manage41('tasks'),50);});return;}
    if(a==='toggle'||a==='defaults'){change41(q=>{q.tasks41=tasks41(q).map(t=>a==='toggle'&&t.id===id?{...t,done:!t.done}:t);if(a==='defaults')for(const title of defaults41)if(!q.tasks41.some(t=>t.title===title))q.tasks41.push({id:uid(),title,done:false});});manage41('tasks');return;}
    if(a==='taskdel'){del41(q=>q.tasks41=tasks41(q).filter(t=>t.id!==id),'tasks');return;}
    if(a==='budget'){const ids=[...new Set(['',...p.rooms.map(r=>r.id),...Object.keys(budgets41(p)),...p.exps.map(e=>e.room41||''),...buys41(p).map(x=>x.room||'')])];const allocated=Object.values(budgets41(p)).reduce((a,n)=>a+num(n),0);dlg('공간별 예산·지출',`<p class="note">전체 ${won(p.budget)} · 배분 ${won(allocated)} · ${p.budget?'미배분 '+won(p.budget-allocated):'전체 예산 미설정'}<br>지출은 실제 결제, 예정은 아직 결제 전인 구매 항목이에요.</p>${ids.map((k,i)=>{const sp=spent41(p,k),pe=pending41(p,k),bd=num(budgets41(p)[k]),over=bd&&sp+pe>bd;return `<label class="f${over?' over41':''}">${esc(spaceName41(p,k))} · 지출 ${won(sp)}${pe?' · 예정 '+won(pe):''}${over?' · 예산 초과':''}<input inputmode="numeric" name="b${i}" value="${bd||''}" placeholder="0"></label>`;}).join('')}<button class="pri" value="ok">예산 저장</button>${btn41('expenses','지출 추가·분류')}${back}`,f=>{change41(q=>q.budgets41=Object.fromEntries(ids.map((k,i)=>[k,money41(f['b'+i].value)])));setTimeout(()=>manage41('budget'),50);});return;}
    if(a==='expenses'){dlg('기존 지출 공간 분류',(p.exps.map((e,i)=>`<label class="f">${esc(e.title)} · ${won(e.amount)}<select name="e${i}">${options41(p,e.room41||'')}</select></label>`).join('')||'<p class="note">아직 지출이 없어요.</p>')+`<button class="pri" value="ok">분류 저장</button><button type="button" class="sec" data-act="ex">새 지출 추가</button>${btn41('budget','예산으로')}`,f=>{change41(q=>q.exps.forEach((e,i)=>{if(f['e'+i])e.room41=f['e'+i].value;}));setTimeout(()=>manage41('budget'),50);});return;}
    if(a==='buy'){const b=buys41(p).slice().sort((x,y)=>(x.delivery||'9999').localeCompare(y.delivery||'9999')),fresh=p.items.filter(i=>!i.use&&!linkedBuy(p,i)).length,paidSum=b.reduce((s,x)=>s+(paid41(p,x)?num(paid41(p,x).amount):0),0);
      dlg('구매·배송 관리',`<p class="note">결제 완료 ${won(paidSum)} · 결제 예정 ${won(pending41(p))}<br>배송일을 적으면 일정과 오늘 하루에 자동으로 보여요.</p><div class="lst">${b.map(x=>{const pd=paid41(p,x),onPlan=x.item41&&p.items.find(i=>i.id===x.item41);return `<div class="li"><button type="button" class="row41" data-m41="buyedit" data-id41="${esc(x.id)}">${photoSrc(onPlan?.photo)?`<img class="productPic" src="${onPlan.photo}" alt="">`:""}<b>${esc(x.title)}</b><small>${esc(states41[x.status]||'구매 예정')} · ${won(x.amount)} · ${x.delivery?esc(md41(x.delivery))+' 배송':'배송일 미정'} · ${esc(spaceName41(p,x.room))}${onPlan?' · 도면':''}</small></button>${pd?'<em class="tag41">지출 기록됨</em>':x.status==='cancelled'?'':btn41('pay','지출로',x.id)}${x41('buydel',x.id,x.title)}</div>`;}).join('')||'<p class="note">아직 구매 항목이 없어요. 도면에 놓은 가구를 가져오거나 직접 추가해 보세요.</p>'}</div><div class="row">${btn41('buyedit','+ 구매 항목')}${fresh?btn41('fromplan',`도면 가구 가져오기 (${fresh})`):''}</div>${back}`,null);return;}
    if(a==='pay'){const x=buys41(p).find(y=>y.id===id);if(!x)return;if(!x.amount){toast('금액을 먼저 적어 주세요.');manage41('buyedit',id);return;}change41(q=>{if(!q.exps.some(e=>e.buy41===id))q.exps.push({id:uid(),date:today(),amount:money41(x.amount),title:String(x.title).slice(0,40),room41:x.room||'',buy41:id});});manage41('buy');toast('지출에 기록했어요.','되돌리기',()=>{swap(undo,redo);if(!$('projectHome').hidden)projectHome();if($('dlg').open)manage41('buy');});return;}
    if(a==='buydel'){del41(q=>{
      const item=q.items.find(i=>i.id===buys41(q).find(x=>x.id===id)?.item41);
      if(item)item.use="keep";
      q.buys41=buys41(q).filter(x=>x.id!==id);
    },'buy',paid41(p,{id})?'지웠어요. 지출 기록은 남아 있어요.':'지웠어요.');return;}
    if(a==='fromplan'){const L=p.items.filter(i=>!i.use&&!linkedBuy(p,i));dlg('도면 가구 가져오기',`<p class="note">살 가구만 고르세요. 이미 가진 가구는 빼면 돼요.</p><div class="lst">${L.map((i,k)=>`<label class="chk"><input type="checkbox" name="i${k}" value="${esc(i.id)}"><span>${esc(i.n)}<small> · ${esc(spaceName41(p,roomAt(p,i.x,i.y)?.id||''))}${i.price?' · '+won(i.price):''}</small></span></label>`).join('')}</div><button class="pri" value="ok">고른 가구 넣기</button>${btn41('buy','목록')}`,f=>{const pick=L.filter((i,k)=>f['i'+k]&&f['i'+k].checked).map(i=>i.id);if(!pick.length){toast('가구를 하나 이상 골라 주세요.');return false;}change41(q=>{q.buys41=[...buys41(q),...q.items.filter(i=>pick.includes(i.id)).map(i=>buyFromItem41(q,i))];});setTimeout(()=>{manage41('buy');toast(pick.length+'개를 구매 목록에 넣었어요.');},50);});return;}
    if(a==='buyedit'){const x=buys41(p).find(x=>x.id===id)||{},url=productUrl(p.items.find(i=>i.id===x.item41)?.url),pd=x.id&&paid41(p,x);dlg(x.id?'구매 항목':'새 구매 항목',`${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">상품 페이지 열기</a>`:""}<label class="f">품목<input name="ti" maxlength="80" value="${esc(x.title||'')}" placeholder="3인 소파"></label><div class="row"><label class="f">공간<select name="rm">${options41(p,x.room||'')}</select></label><label class="f">구매처<input name="shop" maxlength="80" value="${esc(x.shop||'')}"></label></div><div class="row"><label class="f">금액(원)<input inputmode="numeric" name="am" value="${x.amount||''}" placeholder="1290000"></label><label class="f">배송 예정일<input type="date" name="dt" value="${esc(x.delivery||'')}"></label></div><label class="f">상태<select name="st">${Object.entries(states41).map(([k,v])=>`<option value="${k}" ${(x.status||'planned')===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="chk"><input type="checkbox" name="paid" ${pd?'checked':''}><span>결제했어요<small> · 지출과 예산에 자동으로 기록돼요${pd?' ('+esc(md41(pd.date))+' 기록)':''}</small></span></label><p class="note">배송 예정일은 일정과 오늘 하루에 자동으로 보여요.</p><button class="pri" value="ok">저장</button>${btn41('buy','목록')}`,f=>{const ti=f.ti.value.trim();if(!ti){toast('품목 이름을 적어 주세요.');return false;}const item={...x,id:x.id||uid(),title:ti,room:f.rm.value,shop:f.shop.value.trim(),amount:money41(f.am.value),delivery:/^\d{4}-\d{2}-\d{2}$/.test(f.dt.value)?f.dt.value:'',status:states41[f.st.value]?f.st.value:'planned'};if(f.paid.checked&&!item.amount){toast('결제 금액을 적어 주세요.');return false;}change41(q=>{const furniture=q.items.find(i=>i.id===item.item41);if(furniture)Object.assign(furniture,{n:ti,price:item.amount,use:"buy"});const L=buys41(q),k=L.findIndex(y=>y.id===item.id);q.buys41=k<0?[...L,item]:L.map(y=>y.id===item.id?item:y);const e=q.exps.find(e=>e.buy41===item.id);if(f.paid.checked){if(e)Object.assign(e,{amount:item.amount,title:item.title.slice(0,40),room41:item.room});else q.exps.push({id:uid(),date:today(),amount:item.amount,title:item.title.slice(0,40),room41:item.room,buy41:item.id});}else if(e)q.exps=q.exps.filter(y=>y!==e);});setTimeout(()=>manage41('buy'),50);});}
  }
  $('dlgB').addEventListener('click',e=>{const b=e.target.closest('[data-m41]');if(b)manage41(b.dataset.m41,b.dataset.id41||'');});



  /* v0.5.1: 이삿짐 관리 · 차량 추천 (기기 안에서만 계산, 외부 전송 없음) */

  function change52(fn){const p=P();delete p.sample;fn(p);persist();if(!$('projectHome').hidden)projectHome();}
  const source52a='https://www.hyundai.com/contents/repn-car/catalog/porter2-special-catalog.pdf';
  const source52b='https://www.hyundai.com/ccontents/carmng/CP00000003/mighty-price-230629.pdf';
  const source52c='https://www.ydkorea.co.kr/main/car_size.html';
  const DB52=[['1톤 저상',283,167,127,1000,source52a],['1톤 일반',283,167,158,1000,source52a],['1톤 하이',283,167,180,1000,source52a],['2.5톤급 일반',433,196,185,2400,source52b],['2.5톤급 하이',433,196,200,2100,source52b],['3.5톤급 하이',490,210,210,3400,source52b],['5톤',620,227,230,5000,source52c]].map(([name,l,w,h,kg,url])=>({name,l,w,h,kg,url,reference:url===source52c}));
  const PAD52=5; /* 담요 포장 여유(cm): 부피 여유와 별개로 크기 비교에만 사용 */
  const accuracy52=x=>['unknown','estimate','measured','spec'].includes(x.accuracy52)?x.accuracy52:x.box?'spec':x.estimated?'estimate':'unknown';
  const orient52=x=>['upright','rotate'].includes(x.orientation52)?x.orientation52:x.box?'rotate':'unknown';
  function config52(p){const q=p.settings52||{};return {eff:Number.isFinite(q.eff)?clamp(q.eff,50,90):75,res:Number.isFinite(q.res)?clamp(q.res,0,25):10,mg:margin51(p)};}
  const dims52=x=>{const k=x.packed52?0:PAD52;return [x.w+k,x.d+k,x.h+k];};
  function fit52(x,t){const d=dims52(x);if(orient52(x)==='rotate'){const s=[...d].sort((a,b)=>a-b),u=[t.l,t.w,t.h].sort((a,b)=>a-b);return s.every((v,i)=>v<=u[i]);}return d[2]<=t.h&&((d[0]<=t.l&&d[1]<=t.w)||(d[1]<=t.l&&d[0]<=t.w));}
  const vol52=(x,c)=>x.w*x.d*x.h/1e6*(x.packed52?1:1+c.mg/100);
  const cap52=(t,c)=>t.l*t.w*t.h/1e6*c.eff/100;
  const kgcap52=(t,c)=>t.kg*(1-c.res/100);
  function allocate52(items,ts,c){const bins=ts.map(t=>({t,v:cap52(t,c),k:kgcap52(t,c),used:0,weight:0,counts:{}}));const rows=items.map(x=>({...x,v:vol52(x,c)})).sort((a,b)=>b.v-a.v);for(const x of rows){let left=x.qty;const order=[...bins].sort((a,b)=>fit52(x,b.t)-fit52(x,a.t));for(const b of order){if(orient52(x)==='upright'&&!fit52(x,b.t))continue;const n=Math.min(left,Math.floor((b.v+1e-9)/x.v),x.kg>0?Math.floor((b.k+1e-9)/x.kg):left);if(n<=0)continue;b.v-=n*x.v;b.k-=n*(x.kg||0);b.used+=n*x.v;b.weight+=n*(x.kg||0);b.counts[x.id]=(b.counts[x.id]||0)+n;left-=n;if(!left)break;}if(left)return null;}return bins.every(b=>b.used>0)?bins:null;}
  function verdict52(L,t,c){const tot=L.reduce((a,x)=>a+vol52(x,c)*x.qty,0),kg=L.reduce((a,x)=>a+(x.kg||0)*x.qty,0),why=[];if(tot>cap52(t,c))why.push('부피');if(kg>kgcap52(t,c))why.push('무게');return {ok:!why.length,why,big:L.filter(x=>!fit52(x,t)),pct:Math.round(tot/cap52(t,c)*100)};}
  function results52(p){const L=list51(p).filter(x=>x.status==='take'),c=config52(p),T=DB52,cands=[];
    if(L.length)for(let n=1;n<=3;n++){const walk=(a,start)=>{if(a.length===n){const bins=allocate52(L,a,c);if(bins){const big=[];bins.forEach(b=>Object.keys(b.counts).forEach(id=>{const x=L.find(y=>y.id===id);if(x&&!fit52(x,b.t)&&!big.includes(x))big.push(x);}));cands.push({bins,n,name:a.map(t=>t.name).join(' + '),cap:a.reduce((v,t)=>v+cap52(t,c),0),big});}return;}for(let i=start;i<T.length;i++)walk([...a,T[i]],i);};walk([],0);}
    cands.sort((a,b)=>a.n-b.n||a.cap-b.cap);const best=cands[0]||null;
    const clean=best&&best.big.length?cands.find(z=>!z.big.length&&z.n===best.n)||null:null;
    const bestRaw=best&&best.n===1?best.bins[0].t.l*best.bins[0].t.w*best.bins[0].t.h:Infinity;
    const alts=cands.filter(z=>z!==best&&z.n>1&&z.bins.every(b=>b.t.l*b.t.w*b.t.h<bestRaw)).slice(0,2);
    return {L,c,T,best,clean,alts,est:L.filter(x=>['estimate','unknown'].includes(accuracy52(x))),noKg:L.filter(x=>x.kg==null),total:calc51(L,c.mg)};}
  const names52=L=>L.map(x=>esc(x.title)).join(', ');
  const bins52=(z,L)=>z.bins.map(bn=>`<span>${esc(bn.t.name)}: ${f1(bn.used)}m³ · ${f1(bn.weight)}kg · ${Object.entries(bn.counts).map(([id,n])=>esc(L.find(x=>x.id===id)?.title||'')+' × '+n).join(', ')}</span>`).join('');
  function report52(p){const r=results52(p),b=r.best;return ['','[차량 검토]','추천: '+(b?b.name:r.L.length?'맞는 차량을 못 찾았어요':'가져갈 물품 없음'),...(b&&b.n>1?b.bins.map(x=>`- ${x.t.name}: ${f1(x.used)}m³ / ${f1(x.weight)}kg`):[]),...(b&&b.big.length?[`크기 확인: ${b.big.map(x=>x.title).join(', ')} (분해·눕힘 가능 여부 확인)`+(r.clean?` · 세워서 옮기면 ${r.clean.name}`:'')]:[]),`기준: 적재 효율 ${r.c.eff}% · 무게 여유 ${r.c.res}% · 포장 여유 ${r.c.mg}%`,'출입문, 실제 허용 무게, 쌓는 방법은 업체 확인이 필요해요.'];}
  function recommend52(p){const r=results52(p),b=r.best,t=p.truck51,hasT=t&&[t.cw,t.cd,t.ch,t.ck].every(v=>Number.isFinite(v)&&v>0),mine=hasT&&r.L.length?verdict52(r.L,{l:t.cw,w:t.cd,h:t.ch,kg:t.ck},r.c):null;
    const tag=(ok,big)=>!ok?'<em class="tag41 bad52">부족해요</em>':big?'<em class="tag41 chk52">확인 필요</em>':'<em class="tag41">들어가요</em>';
    dlg('차량 자동 추천',
      `<div class="hero41"><small>상담 전 참고용 추천</small><h2>${esc(b?b.name:r.L.length?'맞는 차량을 못 찾았어요':'가져갈 물품이 없어요')}</h2><small>예상 짐 ${f1(r.total.packed)}m³ · 확인된 무게 ${f1(r.total.weight)}kg</small></div>`+
      (b&&b.n>1?`<div class="op">${bins52(b,r.L)}</div>`:'')+
      (b&&b.big.length?`<p class="note over41">${names52(b.big)}: 세운 채로는 안 들어갈 수 있어요. 분해하거나 눕혀서 옮길 수 있는지 확인해 주세요.${r.clean?` 세워서 옮겨야 한다면 <b>${esc(r.clean.name)}</b> 이상이 필요해요.`:''}</p>`:'')+
      (r.est.length||r.noKg.length?`<p class="note">확인하면 더 정확해져요 · ${[r.est.length?'치수 추정 '+r.est.length+'개':'',r.noKg.length?'무게 미입력 '+r.noKg.length+'개':''].filter(Boolean).join(' · ')}</p>`:'')+
      (mine?`<h3>직접 넣은 차량</h3><div class="li"><span><b>${f1(t.cw)}×${f1(t.cd)}×${f1(t.ch)}cm · ${f1(t.ck)}kg</b><br><small>적재함의 ${mine.pct}% 사용${mine.ok?'':' · '+mine.why.join('·')+' 부족'}${mine.big.length?' · 크기 확인: '+names52(mine.big):''}</small></span>${tag(mine.ok,mine.big.length)}</div>`:'')+
      `<h3>차량별 비교</h3>${r.T.map(tr=>{const v=r.L.length?verdict52(r.L,tr,r.c):null;return `<div class="li"><span><b>${esc(tr.name)}</b><br><small>${tr.l}×${tr.w}×${tr.h}cm · 실을 수 있는 양 ${f1(cap52(tr,r.c))}m³ · ${tr.kg.toLocaleString('ko-KR')}kg${tr.reference?' · 업체 규격':''}${v&&!v.ok?' · '+v.why.join('·')+' 부족':v&&v.big.length?' · 크기 확인: '+names52(v.big):''}</small></span>${v?tag(v.ok,v.big.length):''}</div>`;}).join('')}`+
      (r.alts.length?`<h3>작은 차 여러 대로 나눌 때</h3>${r.alts.map(z=>`<div class="op"><b>${esc(z.name)}</b>${bins52(z,r.L)}${z.big.length?`<span class="over41">크기 확인: ${names52(z.big)}</span>`:''}</div>`).join('')}`:'')+
      `<p class="note">적재 효율 ${r.c.eff}% · 무게 여유 ${r.c.res}% · 포장 여유 ${r.c.mg}% 기준이에요. 출입문, 실제 허용 무게, 쌓는 방법은 업체에 확인해 주세요. 실제로 실을 수 있다는 보장은 아니에요.</p><p class="note">차량 크기 출처 · <a href="${source52a}" target="_blank" rel="noopener">1톤 제조사 제원</a> · <a href="${source52b}" target="_blank" rel="noopener">중형 제조사 제원</a> · <a href="${source52c}" target="_blank" rel="noopener">5톤 업체 규격</a></p><div class="ops51">${b51('calc','직접 차량 입력')}${b51('settings52','계산 설정')}${b51('report','상담 자료')}${b51('list','이삿짐 목록')}</div>`,null);}
  function settings52(p){const c=config52(p);dlg('차량 계산 설정',`<label class="f">적재 효율 (%) · 50~90<input type="number" step="any" inputmode="numeric" name="eff" value="${c.eff}"></label><label class="f">무게 여유 (%) · 0~25<input type="number" step="any" inputmode="numeric" name="res" value="${c.res}"></label><label class="f">포장 여유 (%) · 0~100<input type="number" step="any" inputmode="numeric" name="mg" value="${c.mg}"></label><p class="note">적재 효율은 적재함을 실제로 채울 수 있는 비율이에요. 보통 70~80%로 잡아요.</p><button class="pri" value="ok">저장</button>${b51('recommend','돌아가기')}`,f=>{const eff=num(f.eff.value,NaN),res=num(f.res.value,NaN),mg=num(f.mg.value,NaN);if(!(eff>=50&&eff<=90)){toast('적재 효율은 50~90 사이로 적어 주세요.');return false;}if(!(res>=0&&res<=25)){toast('무게 여유는 0~25 사이로 적어 주세요.');return false;}if(!(mg>=0&&mg<=100)){toast('포장 여유는 0~100 사이로 적어 주세요.');return false;}change52(q=>{q.settings52={eff,res};q.truck51={...(q.truck51||{}),mg};});setTimeout(()=>move51('recommend'),50);});}

  const list51=p=>Array.isArray(p.moving51)?p.moving51:[];
  const statuses51={take:'가져가기',discard:'폐기',sell:'중고판매'};
  const own51=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  /* 가구 종류별 기본 높이(cm, 임시값) */
  const H51={sofa3:85,sofa2:85,chair:80,ctable:45,tv:50,rug:5,bedQ:45,bedK:45,bedS:45,night:55,ward:200,dresser:75,desk:75,dchair:90,shelf:180,dine4:75,dine6:75,fridge:180,island:90,washer:85,cab:90,plant:80,
    module:85,chaise:85,lounge:80,side:50,floorLamp:160,lowShelf:85,modShelf:120,audioCab:75,stool:45,
    single:45,mirror:170,drawers:90,hanger:165,bench:45,bunk:170,kidBed:40,kidDesk:60,toyShelf:80,bigDesk:75,
    dine2:75,roundDining:75,diningChair:85,kimchi:180,coffeeCab:100,dryer:100,styler:185,floorAC:190,
    purifier:75,robotDock:55,massage:120,shoeCab:210,catTower:160,treadmill:135,bike:120};
  function measuredHeight(i){
    return [i.h,i.height,i.heightCm].find(v=>Number.isFinite(v)&&v>0);
  }
  const itemHeight=i=>measuredHeight(i) || (own51(H51,i.k)?H51[i.k]:80);

  // 방 내부에서 각 벽을 바라본 좌우 좌표와 벽까지의 거리
  function wallProjection(b,w,h,side){
    const {x,y,w:a,h:d}=b;
    return [
      [x,a,y], [y,d,w-x-a], [w-x-a,a,h-y-d], [h-y-d,d,x]
    ][side];
  }
  function roomPreview(p,r,side,solids){
    const {w,h}=r, iso=side<0, span=side%2?h:w, ceiling=230;
    const floor=fl(r.fl), wall=wl(r.wl);
    const rows=[];
    function add(i,fixture){
      const b=ibox(i);
      if(i.x<r.x||i.y<r.y||i.x>r.x+w||i.y>r.y+h)return;
      const x=Math.max(0,b.x-r.x), y=Math.max(0,b.y-r.y);
      const box={x,y,w:Math.min(w,b.x+b.w-r.x)-x,h:Math.min(h,b.y+b.h-r.y)-y};
      const [left,width,gap]=wallProjection(box,w,h,iso?0:side);
      const ac=fixture && ['ac1','ac4'].includes(i.k);
      if(fixture&&!ac){
        if(!['socket','switch'].includes(i.k))return;
        const distances=[i.y-r.y,r.x+w-i.x,r.y+h-i.y,i.x-r.x];
        if(distances[side]!==Math.min(...distances))return;
      }
      const z=fixture?(ac?ceiling:measuredHeight(i)||(i.k==='socket'?30:110)):itemHeight(i);
      rows.push({...box,left,width,gap,z,fixture,ac,i,num:rows.length+1});
    }
    p.items.forEach(i=>add(i,false));
    if(!iso)p.lts.forEach(i=>add(i,true));
    const top=Math.max(ceiling,...rows.map(a=>a.z));
    const size=Math.max(iso?(w+h)*.866:span,top)/23;
    const pad=size*1.6;
    const point=(x,y,z)=>[(x-y)*.866,(x+y)/2-z];
    const face=(pts,color)=>`<polygon points="${pts.join(' ')}" fill="${color}" stroke="#1C1C1A" stroke-opacity=".12" stroke-width=".6"/>`;
    const badge=(x,y,n)=>`<circle cx="${x}" cy="${y}" r="${size*.64}" fill="#1C1C1A"/><text x="${x}" y="${y+size*.31}" font-size="${size*.88}" text-anchor="middle" fill="white">${n}</text>`;
    let svg,view;
    if(iso){
      view=[-h*.866-pad,-top-pad,(w+h)*.866+2*pad,top+(w+h)/2+2*pad];
      const oak='#C89F6D', fabric='#8E9A8B', white='#F4F3EF', metal='#2B2B2B';
      const shade=(c,k)=>'#'+c.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*k).toString(16).padStart(2,'0')).join('');
      const plane=(x,y,X,Y,z)=>[point(x,y,z),point(X,y,z),point(X,Y,z),point(x,Y,z)];
      function block(x,y,X,Y,z,Z,c){
        const a=plane(x,y,X,Y,z), b=plane(x,y,X,Y,Z);
        return face([a[3],a[2],b[2],b[3]],shade(c,.85))+
          face([a[1],a[2],b[2],b[1]],shade(c,.7))+face(b,c);
      }
      const base=plane(0,0,w,h,0);
      svg=patDefs().replaceAll('pf-','view22-')+
        `<clipPath id="floor24"><polygon points="${base.join(' ')}"/></clipPath>
        <rect width="${w}" height="${h}" transform="matrix(.866 .5 -.866 .5 0 0)" fill="url(#view22-${floor.id})"/>`;
      // 카메라 반대쪽 두 벽만 세우고, 네 방향 창의 빛은 바닥에 한정한다.
      let sun='';
      for(const horizontal of [true,false]){
        const length=horizontal?w:h, depth=horizontal?h:w;
        const segment=(a,b,z,Z,c=wall.c)=>horizontal?
          block(a,-12,b,0,z,Z,c):block(-12,a,0,b,z,Z,c);
        let end=0;
        const openings=p.ops.filter(o=>o.o===(horizontal?'h':'v'))
          .sort((a,b)=>horizontal?a.x-b.x:a.y-b.y);
        for(const o of openings){
          const distance=horizontal?o.y-r.y:o.x-r.x;
          const start=horizontal?o.x-r.x:o.y-r.y;
          const near=Math.abs(distance-depth)<=6;
          if(!near && Math.abs(distance)>6)continue;
          const a=Math.max(near?0:end,start), b=Math.min(length,start+o.len);
          if(b<=a)continue;
          if(o.t==='win'){
            const ray=(t,d)=>horizontal?point(t+d*.28,near?h-d:d,0):point(near?w-d:d,t+d*.28,0);
            const d=Math.min(depth,180);
            sun+=face([ray(a,d*.3),ray(b,d*.3),ray(b,d),ray(a,d)],'#FFF1DC');
          }
          if(near)continue;
          if(a>end)svg+=segment(end,a,0,ceiling);
          if(o.t==='win'){
            const mid=(a+b)/2;
            svg+=segment(a,b,0,82)+segment(a,b,82,86,white)+segment(mid-1,mid+1,86,210,white);
          }
          if(o.t!=='open')svg+=segment(a,b,210,ceiling);
          end=b;
        }
        if(end<length)svg+=segment(end,length,0,ceiling);
      }
      svg+=`<g clip-path="url(#floor24)" opacity=".72">${sun}</g>`;
      const depth=a=>a.i.k==='rug'?-1:a.x+a.y+(a.w+a.h)/2;
      let badges='';
      for(const a of [...rows].sort((a,b)=>depth(a)-depth(b))){
        const {x,y,w:W,h:H,z,i,num}=a, k=i.k;
        const parts=[];
        // 가구 로컬 좌표(0~1)를 평면도와 같은 반전·회전 순서로 변환한다.
        function local(u,v){
          if(i.mirror)u=1-u;
          for(let t=((i.r||0)%360+360)%360;t>=90;t-=90)[u,v]=[1-v,u];
          return [x+W*u,y+H*v];
        }
        function part(u,v,U,V,l,L,c,finish){
          const [a,b]=local(u,v),[d,e]=local(U,V);
          solids.push({x:a,y:b,X:d,Y:e,z:l*z,Z:L*z,c,num,k,finish});
          parts.push({bottom:l,depth:a+b+d+e,shape:block(Math.min(a,d),Math.min(b,e),Math.max(a,d),Math.max(b,e),l*z,L*z,c)});
        }
        if(['sofa2','sofa3','chair','module','chaise','lounge','massage'].includes(k)){
          const count=k==='sofa3'||k==='chaise'?3:k==='sofa2'?2:1;
          const front=k==='chaise'?.6:1;
          part(0,0,1,front,0,.33,fabric);
          for(let j=0;j<count;j++){
            const l=.1+.8*j/count, right=l+.8/count-.008;
            if(front<1&&!j)part(l,front,right,1,0,.33,fabric);
            part(l,.2,right,j?front:1,.33,.56,fabric);
            part(l,0,right,.2,.33,1,fabric);
            if(!j||j===count-1){
              const u=j?right-.14:l;
              part(u,.2,u+.14,.34,.56,.87,'#D7B18D','cloth');
            }
          }
          for(const u of [0,.9])part(u,0,u+.1,front,.33,.76,fabric);
        }else if(/^(bed|single|kidBed)/.test(k)){
          part(0,0,1,1,0,.35,oak);
          part(.02,.02,.98,.98,.35,.72,white,'cloth');
          part(0,0,1,.02,.35,1,oak);
          part(.01,.32,.99,.44,.9,.98,'#BBC7B9','cloth');
          part(.01,.32,.99,.99,.72,.9,fabric);
          const n=i.w>120?2:1;
          for(let j=0;j<n;j++)part(.06+j/n,.06,(j+1)/n-.06,.26,.72,1,white,'cloth');
        }else if(k==='roundDining'){
          const rim=height=>Array.from({length:32},(_,j)=>{
            const angle=j*Math.PI/16;
            return point(x+W*(1+Math.cos(angle))/2,y+H*(1+Math.sin(angle))/2,height);
          });
          part(.27,.27,.73,.73,0,.05,metal);
          part(.44,.44,.56,.56,.05,.92,metal);
          solids.push({x,y,X:x+W,Y:y+H,z:.92*z,Z:z,c:oak,num,k});
          const edge=rim(.92*z), surface=rim(z);
          parts.push({bottom:.92,shape:face(edge,shade(oak,.7))+face(surface,oak)});
        }else if(/^(dine|desk|kidDesk|bigDesk|ctable|side|bench|stool|dresser|dchair|diningChair)/.test(k)){
          const chair=k==='dchair'||k==='diningChair', top=chair?.54:1;
          for(const u of [.07,.85])for(const v of [.07,.85])part(u,v,u+.08,v+.08,0,top-.09,metal);
          part(0,0,1,1,top-.09,top,chair?fabric:oak);
          if(chair)part(0,0,1,.1,top,1,oak);
        }else if(k==='floorLamp'){
          part(.18,.18,.82,.82,0,.04,metal);
          part(.46,.46,.54,.54,.04,.76,metal);
          part(0,0,1,1,.76,1,white);
        }else if(/Shelf$|^shelf$/.test(k)){
          for(const u of [0,.95])part(u,0,u+.05,1,0,1,oak);
          const levels=Math.max(2,Math.min(7,Math.round(z/36)));
          for(let j=0;j<=levels;j++){
            const base=.97*j/levels;
            part(.05,0,.95,1,base,base+.03,oak);
            if(j<levels&&i.w>=90)part(.48,0,.52,1,base+.03,base+.97/levels,oak);
          }
        }else if(k==='bunk'){
          for(const u of [0,.93])for(const v of [0,.95])part(u,v,u+.07,v+.05,0,1,oak);
          for(const l of [.08,.76]){
            part(0,0,1,1,l,l+.05,oak);
            part(.07,.05,.93,.95,l+.05,l+.13,white);
          }
          part(0,.05,.07,.95,.92,1,oak);
        }else if(k==='plant'){
          part(.22,.22,.78,.78,0,.38,white);
          part(.46,.46,.54,.54,.38,.9,oak);
          part(0,.18,.55,.82,.48,.76,fabric);
          part(.42,0,1,.68,.63,.9,'#56745D');
          part(.23,.38,.69,1,.74,1,fabric);
        }else if(k==='tv'){
          part(0,0,1,1,0,.09,metal);
          part(0,0,1,1,.91,1,oak);
          part(0,0,1,.06,.09,.91,metal);
          part(.32,.06,.68,.94,.47,.53,oak);
          for(const u of [0,.68]){
            part(u,.06,u+.32,.96,.09,.91,oak);
            part(u+.08,.96,u+.24,1,.74,.79,metal);
          }
        }else if(['ward','cab','shoeCab','fridge','kimchi','drawers','night'].includes(k)){
          const appliance=['fridge','kimchi'].includes(k);
          const drawers=['drawers','night'].includes(k);
          const n=drawers?3:2;
          part(0,0,1,.93,0,1,appliance?white:oak);
          for(let j=0;j<n;j++){
            const u=drawers?0:j/n, v=drawers?j/n:0;
            const U=drawers?1:(j+1)/n, V=drawers?(j+1)/n:1;
            part(u+.01,.93,U-.01,.98,v+.01,V-.01,appliance?'#D8DBDC':oak);
            const mid=(u+U)/2;
            if(appliance){
              const handle=j?.54:.46;
              part(handle-.017,.98,handle+.017,1,.34,.74,metal);
            }else part(mid-.07,.98,mid+.07,1,(v+V)/2,(v+V)/2+.025,metal);
          }
        }else if(k==='rug')part(0,0,1,1,0,1,fabric);
        else{
          const wood=/^(tv|ward|night|drawers|cab|audioCab|coffeeCab|shoeCab|island)$/.test(k);
          part(0,0,1,1,0,.96,wood?oak:white);
          part(0,0,1,1,.96,1,wood?oak:metal);
        }
        parts.sort((a,b)=>a.bottom-b.bottom||a.depth-b.depth);
        svg+=`<g opacity=".18" clip-path="url(#floor24)">${face(plane(x+3,y+3,x+W+5,y+H+5,0),metal)}</g>
          <g data-model="${num}" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(i.n)}">${parts.map(p=>p.shape).join('')}</g>`;
        badges+=`<g data-badge="${num}">${badge(...point(x+W/2,y+H/2,z),num)}</g>`;
      }
      svg+=badges;
    }else{
      view=[-pad,-top-pad,span+2*pad,top+2*pad];
      svg=`<rect y="-230" width="${span}" height="230" fill="${wall.c}" stroke="#827364"/><rect width="${span}" height="8" fill="${floor.c}"/>`;
      for(const a of [...rows].sort((a,b)=>Number(a.fixture)-Number(b.fixture)||a.gap-b.gap)){
        const {left,width,z,fixture,ac}=a,c=left+width/2;
        if(fixture){
          svg+=`<rect x="${left}" y="${-z-(ac?0:5)}" width="${width}" height="10" fill="${ac?'#696966':'#FF5A36'}" stroke="white"/>`+
            badge(c,-z+(ac?1:-1)*size*1.25,a.num);
        }else{
          svg+=`<rect x="${left}" y="${-z}" width="${width}" height="${z}" fill="#dfbd94" fill-opacity=".64" stroke="#70573f"/>`+badge(c,-z+Math.min(z/2,size),a.num);
        }
      }
    }
    return `<svg role="${iso?'group':'img'}" aria-label="${iso?'조감도':'벽 입면도'}" viewBox="${view.join(' ')}">${svg}</svg>
      <b>${iso?w+' × '+h+' cm · '+floor.n+' · '+wall.n:'벽 폭 '+span+' cm · 천장 230 cm 가정'}</b>
      <p class="note">${iso?'가구를 누르면 목록 번호가 보여요. 앞쪽 두 벽은 숨겼어요.':'방 전체를 투영해요. 주황은 가장 가까운 벽의 콘센트·스위치, 회색은 천장 에어컨이에요. 겹침은 벽과의 거리도 확인하세요.'}</p>
      <ol>${rows.map(a=>`<li>${esc(a.i.n)} · ${a.ac?'천장':a.fixture?'중심':'높이'} ${f1(a.z)} cm${a.ac||!measuredHeight(a.i)?' (추정)':''}${iso?'':' · 벽에서 '+f1(a.gap)+' cm'}</li>`).join('')}</ol>
      <p class="note">${iso?'창턱 86 cm, 문·창 상단 210 cm, 천장 230 cm로 가정했어요.':'문·창은 생략했어요.'} 추정값은 현장에서 확인해 주세요.</p>`;
  }
  $("preview22").onclick=()=>{
    const p=P();
    if(!p.rooms.length)return toast("방을 먼저 추가해 주세요");
    dlg("조감·입면 · 읽기 전용",`<label class="f">공간<select id="room22">${p.rooms.map((r,j)=>`<option value="${j}" ${r===(focused()||p.rooms.find(q=>q.id===sel))?'selected':''}>${esc(r.n)}</option>`).join('')}</select></label>
      <div id="views22">${['집 구경','조감','위벽','오른벽','아래벽','왼벽'].map((n,j)=>`<button type="button" class="sec" data-side="${j-2}">${n}</button>`).join('')}</div>
      <div id="scene22" aria-live="polite"></div>`,null);
    let side=-1, dispose, tour;
    const dialog=$("dlg");
    const release=()=>{dispose?.(); dispose=null;};
    dialog.addEventListener("close",release,{once:true});
    async function refresh(){
      release();
      for(const b of $("views22").children)b.setAttribute("aria-pressed",Number(b.dataset.side)===side);
      const r=p.rooms[$("room22").value], solids=[];
      if(side===-2){
        const status=document.createElement("p");
        status.textContent="집을 준비하고 있어요…";
        scene.replaceChildren(status);
        const current=()=>dialog.open && status.isConnected;
        const failed=()=>{
          if(!current())return;
          release();
          tour=null;
          status.textContent="집 구경을 열 수 없어요. WebGL 지원과 이동할 빈 공간을 확인해 주세요.";
        };
        try{
          const {mount}=await import("./room3d.js?v=plan31");
          if(!current())return;
          const rooms=p.rooms.map(room=>{
            const parts=[];
            roomPreview(p,room,-1,parts);
            return {...room,parts,floor:fl(room.fl),wall:wl(room.wl).c};
          });
          tour={rooms,select:$("room22"),blocks:p.items.filter(i=>i.k!=="rug").map(ibox)};
          // 이전 버전에서 벽에 붙지 않은 개구부도 원본을 바꾸지 않고 표시한다.
          const openings=p.ops.map(o=>{
            const copy={...o};
            const wall=snapOp(p,copy);
            return wall.d>6?copy:o;
          });
          dispose=mount(scene,r,openings,[],null,null,failed,tour);
          status.hidden=true;
        }catch{failed();}
        return;
      }
      tour=null;
      scene.innerHTML=roomPreview(p,r,side,solids);
      if(side>=0)return;
      const svg=scene.querySelector("svg");
      const current=()=>dialog.open && svg.isConnected;
      try{
        if(!window.WebGLRenderingContext)return;
        const {mount}=await import("./room3d.js?v=plan31");
        if(current())dispose=mount(scene,r,p.ops,solids,fl(r.fl),wl(r.wl).c,release);
      }catch{
        // 로드 실패나 WebGL 초기화 실패 시 기존 SVG를 그대로 사용한다.
        if(current())release();
      }
    }
    const scene=$("scene22");
    scene.onclick=e=>{
      if(e.target.closest(".room3d"))return;
      const model=e.target.closest('[data-model]');
      const selected=model?.getAttribute('aria-pressed')==='false'?model.dataset.model:null;
      for(const g of scene.querySelectorAll('[data-model]'))g.setAttribute('aria-pressed',g.dataset.model===selected);
      for(const g of scene.querySelectorAll('[data-badge]'))g.classList.toggle('visible',g.dataset.badge===selected);
      scene.querySelectorAll('li').forEach((li,j)=>li.classList.toggle('active',j+1===Number(selected)));
    };
    scene.onkeydown=e=>{
      if(e.target.hasAttribute('data-model') && ['Enter',' '].includes(e.key)){
        e.preventDefault();
        scene.onclick(e);
      }
    };
    $("room22").onchange=()=>{
      if(tour?.enter){
        tour.enter(tour.rooms[tour.select.selectedIndex]);
        scene.querySelector("canvas")?.focus({preventScroll:true});
      }
      else refresh();
    };
    $("views22").onclick=e=>{
      if(e.target.dataset.side===undefined)return;
      side=Number(e.target.dataset.side);
      refresh();
    };
    refresh();
  };
  const BOX51={b4:{n:'우체국 4호',w:41,d:31,h:28},b5:{n:'우체국 5호',w:48,d:38,h:34},b6:{n:'우체국 6호',w:52,d:48,h:40}};
  const valid51=p=>(p.moving51===undefined||Array.isArray(p.moving51)&&p.moving51.every(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&own51(statuses51,x.status)&&[x.w,x.d,x.h,x.qty].every(n=>Number.isFinite(n)&&n>0)&&Number.isInteger(x.qty)&&(x.kg===null||x.kg===undefined||Number.isFinite(x.kg)&&x.kg>=0)))&&(p.truck51==null||typeof p.truck51==='object'&&['cw','cd','ch','ck'].every(k=>p.truck51[k]==null||Number.isFinite(p.truck51[k])&&p.truck51[k]>0)&&Number.isFinite(p.truck51.mg)&&p.truck51.mg>=0&&p.truck51.mg<=100);
  const r51=n=>Math.round(n*10)/10;
  const margin51=p=>p.truck51&&Number.isFinite(p.truck51.mg)?p.truck51.mg:25;
  const moveButton51=()=>'<button type="button" class="op move51" data-move51="list"><b>이삿짐 관리 · 차량 추천</b><span>기존 물품 유지 · 하루 이사에서 복사 가능</span></button>';
  const b51=(a,t,id='')=>`<button type="button" class="sec" data-move51="${a}" data-mid51="${esc(id)}">${t}</button>`;
  const x51=(id,title)=>`<button type="button" class="ib del" data-move51="delete" data-mid51="${esc(id)}" aria-label="${esc(title)} 지우기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  function calc51(items,margin=25){const take=items.filter(x=>x.status==='take');const volume=take.reduce((a,x)=>a+x.w*x.d*x.h*x.qty/1e6,0);return {volume,packed:take.reduce((a,x)=>a+x.w*x.d*x.h*x.qty/1e6*(x.packed52?1:1+margin/100),0),weight:take.reduce((a,x)=>a+(x.kg||0)*x.qty,0),unknown:take.some(x=>x.kg==null),count:take.reduce((a,x)=>a+x.qty,0)};}
  function counts51(L){const c={take:0,discard:0,sell:0};L.forEach(x=>{if(own51(c,x.status))c[x.status]+=x.qty;});return c;}
  function save51(q,y){const L=list51(q),k=L.findIndex(z=>z.id===y.id);q.moving51=k<0?[...L,y]:L.map(z=>z.id===y.id?y:z);}
  function undo51(msg,view){toast(msg,'되돌리기',()=>{swap(undo,redo);if(!$('projectHome').hidden)projectHome();if($('dlg').open)move51(view);});}
  function report51(p){
    const L=list51(p),m=margin51(p),c=calc51(L,m),n=counts51(L);
    const line=x=>`- ${x.room||'미분류'} / ${x.title} × ${x.qty} / ${x.w}×${x.d}×${x.h}cm / 개당 ${x.kg??'미정'}kg${x.estimated?' (높이 임시값)':''}`;
    const sec=k=>{const A=L.filter(x=>x.status===k);return A.length?['',`[${statuses51[k]}] ${n[k]}개`,...A.map(line)]:[];};
    return ['이사 상담 자료',p.name,'이사일: '+(p.move||'미정'),...sec('take'),...sec('discard'),...sec('sell'),'',`가져갈 물품 ${c.count}개 · 예상 부피 ${f1(c.volume)}m³ (포장 여유 ${m}% 포함 ${f1(c.packed)}m³)`,`확인된 무게 ${f1(c.weight)}kg${c.unknown?' (무게 미입력 물품 있음)':''}`,...report52(p)].join('\n');
  }
  function move51(a,id=''){
    const p=P(),L=list51(p);if(p.sample){toast('먼저 내 평면도를 만들어 주세요.');return;}
    const back=b51('list','이삿짐 목록');
    if(a==='list'){const m=margin51(p),c=calc51(L,m),n=counts51(L);dlg('이삿짐 관리',`<div class="sum51"><span><b>${n.take}</b>가져가기</span><span><b>${n.discard}</b>폐기</span><span><b>${n.sell}</b>중고판매</span></div><p class="note">가져갈 짐 예상 부피 ${f1(c.volume)}m³ · 포장 여유 ${m}% 포함 ${f1(c.packed)}m³</p><div class="lst">${L.map(x=>`<div class="li"><button type="button" class="row41" data-move51="edit" data-mid51="${esc(x.id)}"><b>${esc(x.title)} × ${x.qty}</b><small>${esc(x.room||'미분류')} · <em class="st51 s-${x.status}">${statuses51[x.status]}</em> · ${x.w}×${x.d}×${x.h}cm · ${accuracy52(x)==='measured'?'실측':accuracy52(x)==='spec'?'제품 제원':accuracy52(x)==='estimate'?'추정':'미확인'}</small></button>${x51(x.id,x.title)}</div>`).join('')||'<p class="note">물품을 추가해 주세요. 도면 가구를 가져오거나 박스를 한 번에 넣을 수 있어요.</p>'}</div><div class="ops51">${b51('edit','+ 물품')}${b51('box','+ 박스')}${b51('plan','도면 가구')}${b51('recommend','차량 자동 추천')}${b51('calc','직접 차량 입력')}${b51('report','상담 자료')}</div>${btn41('main','프로젝트 관리')}`,null);return;}
    if(a==='delete'){const i=L.findIndex(y=>y.id===id),x=L[i];if(!x)return;change52(q=>q.moving51=list51(q).filter(y=>y.id!==id));move51('list');toast('지웠어요.','되돌리기',()=>{if(P().id===p.id&&!list51(P()).some(y=>y.id===x.id)){change52(q=>{const A=[...list51(q)];A.splice(Math.min(i,A.length),0,x);q.moving51=A;});if($('dlg').open)move51('list');}});return;}
    if(a==='plan'){const fresh=p.items.filter(i=>!L.some(x=>x.itemId===i.id));dlg('도면 가구 가져오기',`<p class="note">도면이 새 집 기준이라면, 지금 가진 가구 중 실제로 가져갈 것만 고르세요. 높이가 없으면 품목별 기본값을 사용해요.</p><div class="lst">${fresh.map((i,k)=>`<label class="chk"><input type="checkbox" name="i${k}"><span>${esc(i.n)}<small> · ${Math.round(i.w)}×${Math.round(i.d)}×${itemHeight(i)}cm</small></span></label>`).join('')||'<p class="note">가져올 가구가 없어요.</p>'}</div>${fresh.length?'<button class="pri" value="ok">고른 가구 가져오기</button>':''}${back}`,f=>{const selected=fresh.filter((i,k)=>f['i'+k]&&f['i'+k].checked);if(!selected.length){toast('가구를 하나 이상 골라 주세요.');return false;}change52(q=>q.moving51=[...list51(q),...selected.map(i=>({id:uid(),title:String(i.n).slice(0,80),room:roomAt(q,i.x,i.y)?.n||'',w:Math.max(1,Math.round(i.w)),d:Math.max(1,Math.round(i.d)),h:itemHeight(i),qty:1,kg:null,status:'take',itemId:i.id,source:'plan',estimated:!measuredHeight(i)}))]);setTimeout(()=>{move51('list');toast(selected.length+'개를 가져왔어요.');},50);});return;}
    if(a==='box'){dlg('박스 한 번에 넣기',`<label class="f">박스 크기<select name="bx">${Object.entries(BOX51).map(([k,b])=>`<option value="${k}" ${k==='b5'?'selected':''}>${b.n} · ${b.w}×${b.d}×${b.h}cm</option>`).join('')}</select></label><div class="row"><label class="f">개수<input name="qty" inputmode="numeric" placeholder="30"></label><label class="f">개당 무게(kg, 선택)<input name="kg" inputmode="decimal" placeholder="10"></label></div><label class="f">현재 집 공간(선택)<input name="rm" maxlength="60" placeholder="거실"></label><p class="note">같은 크기·같은 공간의 박스가 이미 있으면 개수에 더해요.</p><button class="pri" value="ok">넣기</button>${back}`,f=>{const k=f.bx.value,b=own51(BOX51,k)?BOX51[k]:null,qty=Math.round(num(f.qty.value.replace(/[^0-9]/g,''),0)),kg=f.kg.value.trim()===''?null:r51(num(f.kg.value,NaN)),rm=f.rm.value.trim().slice(0,60);if(!b||!(qty>0)||qty>10000){toast('박스 개수를 적어 주세요.');return false;}if(kg!==null&&!(kg>=0)){toast('무게는 숫자로 적어 주세요.');return false;}change52(q=>{const ex=list51(q).find(x=>x.box===k&&(x.room||'')===rm&&x.status==='take');if(ex){ex.qty=Math.min(10000,ex.qty+qty);if(kg!==null)ex.kg=kg;}else q.moving51=[...list51(q),{id:uid(),title:'이삿짐 박스 ('+b.n+')',room:rm,w:b.w,d:b.d,h:b.h,qty,kg,status:'take',box:k,source:'box',estimated:false,accuracy52:'spec',orientation52:'rotate'}];});setTimeout(()=>{move51('list');toast('박스 '+qty+'개를 넣었어요.');},50);});return;}
    if(a==='edit'){const x=L.find(y=>y.id===id)||{};const nf=(k,t)=>`<label class="f">${t}<input type="number" name="${k}" step="${k==='qty'?1:'any'}" inputmode="${k==='qty'?'numeric':'decimal'}" value="${x[k]??(k==='qty'?1:'')}"></label>`;dlg(x.id?'이삿짐 물품':'새 물품',`<label class="f">품목<input name="ti" maxlength="80" value="${esc(x.title||'')}" placeholder="세탁기"></label><label class="f">현재 집 공간<input name="rm" maxlength="60" value="${esc(x.room||'')}" placeholder="거실"></label><div class="row">${nf('w','가로(cm)')}${nf('d','깊이(cm)')}</div><div class="row">${nf('h','높이(cm)')}${nf('qty','수량')}</div><label class="f">개당 무게(kg, 모르면 비워 두기)<input type="number" name="kg" step="any" inputmode="decimal" value="${x.kg??''}"></label><label class="f">분류<select name="st">${Object.entries(statuses51).map(([k,v])=>`<option value="${k}" ${(x.status||'take')===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="f">치수 확인 방식<select name="ac">${[['unknown','미확인'],['estimate','추정'],['measured','실측'],['spec','제품 제원']].map(([k,v])=>`<option value="${k}" ${accuracy52(x)===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="f">운반 방향<select name="ori">${[['unknown','미확인 (세운 상태로 계산)'],['upright','세워서'],['rotate','회전 가능']].map(([k,v])=>`<option value="${k}" ${(x.orientation52||'unknown')===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="chk"><input type="checkbox" name="pk" ${x.packed52?'checked':''}>포장 후 치수 입력</label><button class="pri" value="ok">저장</button>${back}`,f=>{const v=k=>r51(num(f[k].value,NaN));const y={...x,id:x.id||uid(),title:f.ti.value.trim().slice(0,80),room:f.rm.value.trim().slice(0,60),w:v('w'),d:v('d'),h:v('h'),qty:Math.round(num(f.qty.value,NaN)),kg:f.kg.value===''?null:v('kg'),status:own51(statuses51,f.st.value)?f.st.value:'take',source:x.source||'manual',estimated:f.ac.value==='estimate',accuracy52:f.ac.value,orientation52:f.ori.value,packed52:f.pk.checked};if(!y.title){toast('품목 이름을 적어 주세요.');return false;}if(!valid51({moving51:[y]})||y.w>2000||y.d>2000||y.h>2000||y.qty>10000){toast('치수와 수량을 숫자로 확인해 주세요.');return false;}change52(q=>save51(q,y));setTimeout(()=>move51('list'),50);});return;}
    if(a==='recommend'){recommend52(p);return;}
    if(a==='settings52'){settings52(p);return;}
    if(a==='calc'){const t=p.truck51||{};const fld=([k,lab])=>`<label class="f">${lab}<input name="${k}" type="number" step="any" inputmode="numeric" value="${t[k]??''}"></label>`;dlg('차량 용량 계산',`<p class="note">업체에 확인한 적재함 안쪽 크기와 허용 적재 무게를 넣어 주세요. 톤수만으로는 부피를 알 수 없어요. 넣은 값은 다음에도 남아 있어요.</p><div class="row">${[['cw','적재함 길이(cm)'],['cd','폭(cm)']].map(fld).join('')}</div><div class="row">${[['ch','높이(cm)'],['ck','허용 무게(kg)']].map(fld).join('')}</div><label class="f">포장 여유(%)<input name="mg" type="number" step="any" inputmode="numeric" value="${margin51(p)}"></label><button class="pri" value="ok">계산</button>${back}`,f=>{const g=k=>num(f[k].value,NaN);const T={cw:g('cw'),cd:g('cd'),ch:g('ch'),ck:g('ck'),mg:g('mg')};if(!['cw','cd','ch','ck'].every(k=>T[k]>0)||!(T.mg>=0&&T.mg<=100)){toast('차량 크기, 무게, 여유를 숫자로 적어 주세요.');return false;}change52(q=>q.truck51=T);setTimeout(()=>move51('recommend'),50);});return;}
    if(a==='report'){dlg('이사 상담 자료',`<label class="f">업체에 보낼 내용<textarea readonly rows="12">${esc(report51(p))}</textarea></label><button type="button" class="pri" data-copy51>복사하기</button>${back}`,null);}
  }
  $('dlgB').addEventListener('click',e=>{const b=e.target.closest('[data-move51]');if(b)move51(b.dataset.move51,b.dataset.mid51||'');});
  $('dlgB').addEventListener('click',async e=>{if(!e.target.closest('[data-copy51]'))return;const ta=$('dlgB').querySelector('textarea');if(!ta)return;let ok=false;try{await navigator.clipboard.writeText(ta.value);ok=true;}catch(_){try{ta.focus();ta.select();ok=document.execCommand('copy');}catch(_){}}toast(ok?'복사했어요. 문자나 카톡에 붙여 넣으세요.':'복사가 안 됐어요. 글을 길게 눌러 복사해 주세요.');});

  /* V0.5.3.1: isolated precision draft, legacy plan remains authoritative. */
  const copy531=x=>JSON.parse(JSON.stringify(x));
  const cross531=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const area531=a=>Math.abs(a.reduce((s,p,i)=>{const q=a[(i+1)%a.length];return s+p.x*q.y-q.x*p.y;},0))/20000;
  function hit531(a,b,c,d){const on=(p,q,r)=>cross531(p,q,r)===0&&r.x>=Math.min(p.x,q.x)&&r.x<=Math.max(p.x,q.x)&&r.y>=Math.min(p.y,q.y)&&r.y<=Math.max(p.y,q.y);return on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)||(cross531(a,b,c)*cross531(a,b,d)<0&&cross531(c,d,a)*cross531(c,d,b)<0);}
  function polygon531(a){if(!Array.isArray(a)||a.length<3||a.length>80||!a.every(p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&Math.abs(p.x)<=100000&&Math.abs(p.y)<=100000)||new Set(a.map(p=>p.x+','+p.y)).size!==a.length||area531(a)<.01)return false;for(let i=0;i<a.length;i++){const b=a[(i+1)%a.length],c=a[(i+2)%a.length];if(cross531(a[i],b,c)===0&&(b.x-a[i].x)*(c.x-b.x)+(b.y-a[i].y)*(c.y-b.y)<0)return false;for(let j=i+2;j<a.length;j++){if(i===0&&j===a.length-1)continue;if(hit531(a[i],b,a[j],a[(j+1)%a.length]))return false;}}return true;}
  function shape531(k,x=0,y=0){const shapes={rect:[[0,0],[400,0],[400,350],[0,350]],L:[[0,0],[600,0],[600,300],[400,300],[400,500],[0,500]],U:[[0,0],[600,0],[600,500],[400,500],[400,200],[200,200],[200,500],[0,500]],angle:[[0,0],[400,0],[600,200],[600,500],[0,500]]};return shapes[k].map(([a,b])=>({x:x+a,y:y+b}));}
  function migrate531(p){return {version:2,unit:'cm',rooms:p.rooms.map(r=>({id:r.id,name:r.n,points:[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}].map(q=>({x:Math.round(q.x),y:Math.round(q.y)})),thickness:10,height:230,floor:r.fl,wallFinish:r.wl,elevation:0})),sourceRooms:copy531(p.rooms),sourceOps:copy531(p.ops)};}
  function valid531(p){const g=p.geometry531;if(g===undefined)return true;return !!g&&g.version===2&&g.unit==='cm'&&Array.isArray(g.sourceRooms)&&Array.isArray(g.sourceOps)&&Array.isArray(g.rooms)&&g.rooms.length<=100&&new Set(g.rooms.map(r=>r&&r.id)).size===g.rooms.length&&g.rooms.every(r=>r&&typeof r.id==='string'&&typeof r.name==='string'&&polygon531(r.points)&&Number.isFinite(r.thickness)&&r.thickness>=1&&r.thickness<=100&&Number.isFinite(r.height)&&r.height>=50&&r.height<=1000&&(!r.edgeProps||(Array.isArray(r.edgeProps)&&r.edgeProps.length===r.points.length&&r.edgeProps.every(e=>e===null||(e&&Number.isInteger(e.thickness)&&e.thickness>=1&&e.thickness<=100&&Number.isInteger(e.height)&&e.height>=50&&e.height<=1000)))));}
  function edgeProp531(r,i){return r.edgeProps?.[i]||{thickness:r.thickness,height:r.height};}
  function graph531(g){const nodes=[],walls=[],rooms=[],map=new Map(),edges=new Map();for(const r of g.rooms){const ids=r.points.map(p=>{const k=p.x+','+p.y;if(!map.has(k)){const id='n:'+k;map.set(k,id);nodes.push({id,...p});}return map.get(k);});const boundary=ids.map((a,i)=>{const b=ids[(i+1)%ids.length],k=[a,b].sort().join('|');if(!edges.has(k)){const id='w:'+k;edges.set(k,id);walls.push({id,start:a,end:b,...edgeProp531(r,i)});}return edges.get(k);});rooms.push({id:r.id,name:r.name,nodes:ids,boundary,height:r.height,elevation:0});}return {version:2,unit:'cm',nodes,walls,rooms};}
  function save531(p,g){const old=p.geometry531;p.geometry531={...copy531(g),graph:graph531(g)};try{writeDesigns(D);return true;}catch(e){if(old===undefined)delete p.geometry531;else p.geometry531=old;toast('저장 공간이 부족해 초안을 저장하지 못했어요.');return false;}}
  function precision531(start){const p=P();if(p.sample){toast('먼저 내 평면도를 만들어 주세요.');return;}if(p.geometry531&&!valid531(p)){toast('정밀 초안 데이터를 확인할 수 없어요. 기존 도면은 그대로예요.');return;}
    if(!p.geometry531&&!start){dlg('정밀 설계',`<p class="note">지금 도면의 방 구조를 복사해서 ㄱ자·ㄷ자·사선처럼 반듯하지 않은 방을 꼭짓점 단위로 그려 볼 수 있어요.</p><p class="note">초안은 기존 도면과 따로 저장되고, 아직 가구·문·창·상담 자료·오늘 하루 면적에는 반영되지 않아요.</p><button type="button" class="pri" data-g531start>초안 만들기</button><button type="button" class="sec" data-x>닫기</button>`,null);return;}
    let g=copy531(p.geometry531||migrate531(p)),history=[],future=[],selected=g.rooms[0]?.id||'',vertex=0,free=null,linked=true;
    if(!valid531({geometry531:g})){toast('기존 좌표를 변환할 수 없어요. 기존 도면은 그대로예요.');return;}
    if(!p.geometry531&&!save531(p,g))return;
    const room=()=>g.rooms.find(r=>r.id===selected),same=(a,b)=>a.x===b.x&&a.y===b.y;
    const push=()=>{history.push(copy531(g));if(history.length>40)history.shift();future=[];};
    const keepSel=()=>{if(!room())selected=g.rooms[0]?.id||'';vertex=Math.min(vertex,Math.max(0,(room()?.points.length||1)-1));};
    const undoG=()=>{if(!history.length)return;future.push(copy531(g));g=history.pop();save531(p,g);keepSel();if($('dlg').open&&$('geo531cv'))render();};
    const bad=()=>{toast('선이 겹치거나 면적이 없는 모양이 돼요. 다른 위치로 옮겨 주세요.');return false;};
    const apply=pts=>{if(!polygon531(pts))return bad();push();const r=room(),old=r.points,props=r.edgeProps; if(props){r.edgeProps=pts.map((a,i)=>{const b=pts[(i+1)%pts.length];const j=old.findIndex((v,k)=>same(v,a)&&same(old[(k+1)%old.length],b));return j>=0?props[j]:null;});}r.points=pts;save531(p,g);return true;};
    function movePoint(i,q){const r=room(),old=r.points[i];q={x:Math.round(q.x),y:Math.round(q.y)};if(same(old,q))return true;const next=g.rooms.map(z=>z===r?z.points.map((v,k)=>k===i?q:v):linked?z.points.map(v=>same(v,old)?q:v):z.points);if(!next.every(a=>polygon531(a)))return bad();push();g.rooms.forEach((z,k)=>z.points=next[k]);save531(p,g);return true;}
    function render(){const keep=$('dlg').open?$('dlgF').scrollTop:0,r=room(),all=g.rooms.flatMap(q=>q.points),xs=all.map(q=>q.x),ys=all.map(q=>q.y),x=Math.min(0,...xs)-80,y=Math.min(0,...ys)-80,w=Math.max(400,...xs)-x+80,h=Math.max(350,...ys)-y+80;
      const cvW=Math.max(200,Math.min(innerWidth*0.92,460)-40),u=Math.max(w/cvW,h/260);
      const pts=a=>a.map(q=>q.x+','+q.y).join(' '),mid=a=>({x:a.reduce((s,q)=>s+q.x,0)/a.length,y:a.reduce((s,q)=>s+q.y,0)/a.length});
      const bb=(k,t,dis)=>`<button type="button" data-g531="${k}" ${dis?'disabled':''}>${t}</button>`;
      dlg('정밀 설계',`<p class="note">초안은 기존 도면과 따로 저장돼요. 아직 가구·문·창·상담 자료·오늘 하루 면적에는 반영되지 않아요. <b>바꿀 때마다 자동으로 저장돼요.</b></p><div class="geo531bar">${bb('undo','↶ 되돌리기',!history.length)}${bb('redo','↷ 다시',!future.length)}${bb('rect','+ 직사각')}${bb('L','+ ㄱ자')}${bb('U','+ ㄷ자')}${bb('angle','+ 사선')}${bb('free',free?'자유형 취소':'+ 자유형')}</div>`+
        `<svg id="geo531cv" viewBox="${x} ${y} ${w} ${h}" aria-label="정밀 도면" class="noTouch">${g.rooms.map(q=>`<polygon data-r531="${esc(q.id)}" points="${pts(q.points)}" fill="${q.id===selected?'#E6E5E1':'#F7F7F5'}" stroke="#1C1C1A" stroke-width="${q.thickness}"/>`).join('')}${g.rooms.map(q=>{const m=mid(q.points);return `<text x="${m.x}" y="${m.y}" font-size="${12*u}" text-anchor="middle" dominant-baseline="middle" fill="#1C1C1A" pointer-events="none">${esc(q.name)}</text>`;}).join('')}${r?r.points.map((q,i)=>`<circle data-vis531="${i}" cx="${q.x}" cy="${q.y}" r="${9*u}" fill="${i===vertex?'#FF5A36':'white'}" stroke="#FF5A36" stroke-width="${2*u}" pointer-events="none"/><circle data-v531="${i}" cx="${q.x}" cy="${q.y}" r="${22*u}" fill="transparent"/>`).join(''):''}${free?`<polyline points="${pts(free)}" fill="none" stroke="#FF5A36" stroke-width="${3*u}"/>${free.map(q=>`<circle cx="${q.x}" cy="${q.y}" r="${5*u}" fill="#FF5A36"/>`).join('')}`:''}</svg>`+
        (free?`<p class="note">도면을 눌러 꼭짓점을 차례로 찍어 주세요 (5cm 단위). 지금 ${free.length}개</p><button type="button" class="sec" data-g531="finish">자유형 완성</button>`:`<p class="note">꼭짓점을 끌어서 옮기거나, 아래에서 좌표를 직접 넣을 수 있어요.</p>`)+
        `<label class="f">공간 선택<select id="geo531room">${g.rooms.map(q=>`<option value="${esc(q.id)}" ${q.id===selected?'selected':''}>${esc(q.name)} · ${area531(q.points).toFixed(2)}㎡</option>`).join('')}</select></label>`+
        (r?`<label class="f">꼭짓점<select id="geo531vertex">${r.points.map((q,i)=>`<option value="${i}" ${i===vertex?'selected':''}>${i+1}번: ${q.x}, ${q.y} cm</option>`).join('')}</select></label><div class="row"><label class="f">X(cm)<input id="geo531x" type="number" step="any" inputmode="numeric" value="${r.points[vertex]?.x??0}"></label><label class="f">Y(cm)<input id="geo531y" type="number" step="any" inputmode="numeric" value="${r.points[vertex]?.y??0}"></label></div><label class="f">선택 꼭짓점에서 다음 점까지 길이(cm)<input id="geo531len" type="number" min="1" step="1" value="${Math.round(Math.hypot(r.points[(vertex+1)%r.points.length].x-r.points[vertex].x,r.points[(vertex+1)%r.points.length].y-r.points[vertex].y))}"></label><label class="f">선택 변 방향 각도 (도, 오른쪽 0°·아래 90°)<input id="geo531angle" type="number" step="1" value="${Math.round(Math.atan2(r.points[(vertex+1)%r.points.length].y-r.points[vertex].y,r.points[(vertex+1)%r.points.length].x-r.points[vertex].x)*180/Math.PI+360)%360}"></label><label class="chk"><input type="checkbox" id="geo531link" ${linked?'checked':''}><span>붙어 있는 방의 같은 꼭짓점도 함께 옮기기</span></label><div class="geo531bar">${bb('point','좌표 적용')}${bb('edge','선택 변 길이 적용')}${bb('angleedge','선택 변 각도 적용')}${bb('insert','다음 변에 점 추가')}${bb('remove','점 삭제')}${bb('delete','공간 삭제')}</div><div class="row"><label class="f">이름<input id="geo531name" maxlength="30" value="${esc(r.name)}"></label><label class="f">벽 두께(cm)<input id="geo531th" type="number" step="any" inputmode="numeric" value="${r.thickness}"></label><label class="f">천장 높이(cm)<input id="geo531ht" type="number" step="any" inputmode="numeric" value="${r.height}"></label></div><div class="geo531bar">${bb('props','이름·두께·높이 적용')}</div><div class="row"><label class="f">선택 벽 두께(cm)<input id="edgeTh" type="number" value="${edgeProp531(r,vertex).thickness}"></label><label class="f">선택 벽 높이(cm)<input id="edgeHt" type="number" value="${edgeProp531(r,vertex).height}"></label></div>${bb('edgeprops','선택 벽 속성 적용')}<p class="note">점 추가·삭제 시 변경되지 않은 벽의 속성은 유지돼요. 분할·합쳐진 벽은 기본값을 사용해요.</p>`:'')+
        `<p class="note">면적은 벽 중심선 기준이고, 방끼리 겹친 부분은 따로 빼지 않아요.</p><div class="geo531bar">${bb('reset','기존 도면에서 다시 복사')}</div><button type="button" class="sec" data-x>닫기</button>`,null);
      $('dlgF').scrollTop=keep;
      const root=$('dlgB'),cv2=$('geo531cv');let drag=null;
      const coord=e=>{const q=cv2.createSVGPoint();q.x=e.clientX;q.y=e.clientY;const z=q.matrixTransform(cv2.getScreenCTM().inverse());return {x:Math.round(z.x/5)*5,y:Math.round(z.y/5)*5};};
      cv2.onpointerdown=e=>{const t=e.target;if(free){drag={free:true};return;}if(t.dataset.v531!==undefined){drag={i:+t.dataset.v531,x:e.clientX,y:e.clientY,moved:false};try{cv2.setPointerCapture(e.pointerId);}catch(_){}}else if(t.dataset.r531){selected=t.dataset.r531;vertex=0;render();}};
      cv2.onpointermove=e=>{if(!drag||drag.free)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;if(!drag.moved)return;const z=coord(e),a=room().points.map((v,k)=>k===drag.i?z:v);const poly=[...cv2.querySelectorAll('polygon')].find(n=>n.dataset.r531===selected);if(poly)poly.setAttribute('points',pts(a));cv2.querySelectorAll(`[data-v531="${drag.i}"],[data-vis531="${drag.i}"]`).forEach(c=>{c.setAttribute('cx',z.x);c.setAttribute('cy',z.y);});};
      cv2.onpointerup=e=>{const d=drag;drag=null;if(!d)return;if(d.free){if(free.length<80)free.push(coord(e));render();return;}vertex=d.i;if(d.moved)movePoint(d.i,coord(e));render();};
      cv2.onpointercancel=()=>{drag=null;render();};
      $('geo531room').onchange=e=>{selected=e.target.value;vertex=0;render();};
      if(r){$('geo531vertex').onchange=e=>{vertex=Number(e.target.value);render();};$('geo531link').onchange=e=>{linked=e.target.checked;};}
      root.querySelectorAll('[data-g531]').forEach(b=>b.onclick=()=>{const k=b.dataset.g531,a=r&&copy531(r.points);
        if(k==='undo')return undoG();
        if(k==='redo'&&future.length){history.push(copy531(g));g=future.pop();save531(p,g);}
        else if(['rect','L','U','angle'].includes(k)){if(g.rooms.length>=100)return toast('공간은 100개까지 만들 수 있어요.');push();selected=uid();g.rooms.push({id:selected,name:'새 공간',points:shape531(k,Math.round((Math.max(0,...xs)+100)/5)*5,0),thickness:10,height:230,elevation:0});vertex=0;save531(p,g);}
        else if(k==='free'){free=free?null:[];}
        else if(k==='finish'){if(!polygon531(free)||g.rooms.length>=100){toast('꼭짓점을 3개 이상, 선이 겹치지 않게 찍어 주세요.');return;}push();selected=uid();g.rooms.push({id:selected,name:'자유 공간',points:free,thickness:10,height:230,elevation:0});free=null;vertex=0;save531(p,g);}
        else if(k==='point'){const X=num($('geo531x').value,NaN),Y=num($('geo531y').value,NaN);if(!Number.isFinite(X)||!Number.isFinite(Y))return toast('좌표를 숫자로 적어 주세요.');movePoint(vertex,{x:X,y:Y});}
        else if(k==='edge'){const v=a[vertex],j=(vertex+1)%a.length,q=a[j],len=Math.hypot(q.x-v.x,q.y-v.y),target=Number($('geo531len').value);if(!Number.isInteger(target)||target<1||target>100000||!len)return toast('길이를 1cm 단위로 입력해 주세요.');movePoint(j,{x:v.x+(q.x-v.x)*target/len,y:v.y+(q.y-v.y)*target/len});}
        else if(k==='angleedge'){const v=a[vertex],j=(vertex+1)%a.length,q=a[j],len=Math.hypot(q.x-v.x,q.y-v.y),raw=$('geo531angle').value,deg=Number(raw);if(!raw.trim()||!Number.isFinite(deg)||deg<0||deg>360)return toast('각도는 0~360도로 입력해 주세요.');movePoint(j,{x:v.x+len*Math.cos(deg*Math.PI/180),y:v.y+len*Math.sin(deg*Math.PI/180)});}
        else if(k==='insert'){const q=a[(vertex+1)%a.length],v=a[vertex];a.splice(vertex+1,0,{x:Math.round((q.x+v.x)/2),y:Math.round((q.y+v.y)/2)});if(apply(a))vertex++;}
        else if(k==='remove'){if(a.length<=3)return toast('꼭짓점은 3개 이상 있어야 해요.');a.splice(vertex,1);if(apply(a))vertex=0;}
        else if(k==='delete'){const nm=r.name;push();g.rooms=g.rooms.filter(q=>q.id!==selected);selected=g.rooms[0]?.id||'';vertex=0;save531(p,g);render();toast(`'${nm}' 공간을 지웠어요.`,'되돌리기',undoG);return;}
        else if(k==='edgeprops'){const t=Number($('edgeTh').value),h=Number($('edgeHt').value);if(!Number.isInteger(t)||t<1||t>100||!Number.isInteger(h)||h<50||h>1000)return toast('벽 속성 범위를 확인해 주세요.');push();const v=r.points[vertex],q=r.points[(vertex+1)%r.points.length];for(const z of g.rooms){z.points.forEach((a,i)=>{const b=z.points[(i+1)%z.points.length];if((same(a,v)&&same(b,q))||(same(a,q)&&same(b,v))){z.edgeProps??=z.points.map(()=>null);z.edgeProps[i]={thickness:t,height:h};}})}save531(p,g);}
        else if(k==='props'){const t=Math.round(num($('geo531th').value,NaN)),hh=Math.round(num($('geo531ht').value,NaN));if(!(t>=1&&t<=100&&hh>=50&&hh<=1000))return toast('벽 두께는 1~100cm, 높이는 50~1000cm로 적어 주세요.');push();r.name=$('geo531name').value.trim().slice(0,30)||'공간';r.thickness=t;r.height=hh;save531(p,g);toast('적용했어요.');}
        else if(k==='reset'){push();g=migrate531(p);selected=g.rooms[0]?.id||'';vertex=0;save531(p,g);render();toast('기존 도면에서 다시 복사했어요.','되돌리기',undoG);return;}
        keepSel();render();});
    }render();
  }
  $('dlgB').addEventListener('click',e=>{if(e.target.closest('[data-g531start]'))precision531(true);});

  const forecast=p=>spent41(p)+pending41(p);
  function snapshot(p){
    const {items,lts,buys41,exps,budget,budgets41}=p;
    return structuredClone({items,lts,buys41,exps,budget,budgets41});
  }
  function inventory(p){
    return Object.entries(ownership).map(([k,label])=>{
      const items=p.items.filter(i=>disposition(p,i)===k);
      return `<p class="note"><b>${label} ${items.length}개</b> · ${items.map(i=>esc(i.n)).join(", ")||"—"}</p>`;
    }).join("");
  }
  function comparePlans(){
    const p=P(), current=p.variant==="B"?"B":"A", other=current==="A"?"B":"A";
    const card=(q,label)=>`<section class="planCard ${q===p?"active":""}"><b>${label}안 ${q===p?"· 현재":""} · 예상 ${won(forecast(q))}</b>
      <p class="note">지출 ${won(spent41(q))} + 결제 예정 ${won(pending41(q))}<br>예산 ${q.budget?won(q.budget)+" · 잔액 "+won(q.budget-forecast(q)):"미설정"}</p>${inventory(q)}</section>`;
    const diff=n=>(n>0?"+":"")+won(n);
    const alt=p.alternative;
    const changes=(from,to)=>from.items.filter(i=>{
      const j=to.items.find(j=>j.id===i.id);
      return !j||i.n!==j.n||i.w!==j.w||i.d!==j.d||i.price!==j.price||disposition(from,i)!==disposition(to,j);
    }).map(i=>esc(i.n)+" ("+ownership[disposition(from,i)]+" · "+esc(i.w)+"×"+esc(i.d)+"cm · "+won(i.price)+")").join(", ")||"없음";
    dlg("배치안 A/B 비교",card(p,current)+(alt?card(alt,other)+
      `<p>${other}안으로 바꾸면 예상 비용 ${diff(forecast(alt)-forecast(p))} · 예산 ${diff(alt.budget-p.budget)} · 가구 ${alt.items.length-p.items.length}개 차이</p>
       <p class="note">제외·변경 전 · ${changes(p,alt)}<br>추가·변경 후 · ${changes(alt,p)}</p>`:"")+
      `<button class="pri" value="ok">${alt?other+"안으로 전환":"현재 배치 복제해서 B안 시작"}</button>
       <p class="note">방과 밑그림은 공유해요. 가구·조명·구매·지출·예산은 안별로 저장되고 현재 안만 집계돼요.</p>
       <h3>가족 공유 · ${current}안</h3><p class="note">방과 가구 배치, 가구 이름과 구분, 예상 총액이 포함돼요. 링크를 가진 사람은 누구나 볼 수 있어요.</p>
       <div class="row"><button type="button" class="sec" id="familyLink">링크 복사</button><button type="button" class="sec" id="familyImage">이미지 저장</button></div>
       <input id="familyFallback" hidden readonly aria-label="공유 링크">`,()=>{
      sel=group=null;
      commit(q=>{
        const saved=snapshot(q);
        if(alt)Object.assign(q,alt);
        q.alternative=saved;
        q.variant=other;
      });
      rTray();
      fit();
    });
    const data=familyData(p);
    $("familyImage").onclick=()=>downloadFamily(data);
    $("familyLink").onclick=async()=>{
      const link=location.href.split(/[?#]/)[0]+"#family="+encodeURIComponent(JSON.stringify(data));
      const field=$("familyFallback");
      try{await navigator.clipboard.writeText(link);toast("현재 배치 링크를 복사했어요.");}
      catch{field.hidden=false;field.value=link;field.select();toast("선택된 링크를 복사해 주세요.");}
    };
  }
  $("plans").onclick=comparePlans;

  // Only share rectangles and captions. Never import shared data into a project.
  function familyData(p){
    const rect=(b,label,k)=>[b.x,b.y,b.w,b.h,label,k];
    return [p.variant||"A",forecast(p),p.rooms.map(r=>rect(r,r.n,"room")),
      p.items.map(i=>rect(ibox(i),i.n,disposition(p,i)))];
  }
  function familyCanvas([variant,total,rooms,items]){
    const all=rooms.concat(items);
    if(!Array.isArray(rooms)||!Array.isArray(items)||all.length>2000||
       !all.every(a=>Array.isArray(a)&&a.slice(0,4).length===4&&a.slice(0,4).every(n=>Number.isFinite(n)&&Math.abs(n)<1e7)&&typeof a[4]==="string"))throw Error();
    const c=document.createElement("canvas"), ctx=c.getContext("2d");
    c.width=1400;c.height=1100;
    ctx.fillStyle="#fffaf3";ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle="#332d28";ctx.font="bold 38px sans-serif";
    ctx.fillText(`하루 공간 · ${variant==="B"?"B":"A"}안     예상 ${won(total)}`,55,75);
    const palette={room:"#ffffff",keep:"#cbe3d7",buy:"#ffda99",dispose:"#e1dddd"};
    Object.entries(ownership).forEach(([k,label],i)=>{
      ctx.fillStyle=palette[k];ctx.fillRect(55+i*320,1020,40,40);
      ctx.fillStyle="#332d28";ctx.fillText(label,112+i*320,1054);
    });
    const minX=Math.min(...all.map(a=>a[0])), minY=Math.min(...all.map(a=>a[1]));
    const w=Math.max(1,...all.map(a=>a[0]+a[2]-minX)),h=Math.max(1,...all.map(a=>a[1]+a[3]-minY));
    const scale=Math.min(1280/w,840/h);
    ctx.textAlign="center";ctx.textBaseline="middle";
    for(const [x,y,width,height,name,k] of all){
      const X=700+(x-minX-w/2)*scale,Y=550+(y-minY-h/2)*scale,W=width*scale,H=height*scale;
      ctx.fillStyle=palette[k]||"#fff";ctx.fillRect(X,Y,W,H);
      ctx.strokeStyle="#554d45";ctx.lineWidth=k==="room"?6:2;ctx.strokeRect(X,Y,W,H);
      ctx.fillStyle="#332d28";ctx.font=Math.min(30,Math.max(10,H*.6))+"px sans-serif";
      ctx.fillText(name,X+W/2,Y+(k==="room"?Math.min(24,H/2):H/2),W*.94);
    }
    return c;
  }
  function downloadFamily(data){
    const a=document.createElement("a");
    a.download="하루공간-"+data[0]+"안.png";
    a.href=familyCanvas(data).toDataURL();
    a.click();
  }
  function viewFamily(){
    if(!location.hash.startsWith("#family="))return;
    try{
      const data=JSON.parse(decodeURIComponent(location.hash.slice(8)));
      const canvas=familyCanvas(data);
      canvas.className="familyPlan";
      dlg("가족 공유 · 배치 미리보기",'<button type="button" class="sec" id="saveFamily">이미지 저장</button>',null);
      $("dlgB").prepend(canvas);
      $("saveFamily").onclick=()=>downloadFamily(data);
    }catch{toast("배치 링크를 읽을 수 없어요.");}
  }
  addEventListener("hashchange",viewFamily);

  /* ---------- 시작 ---------- */
  load();
  const first = !D.projects.length;
  if (first) {
    const p = { ...blankP("예시 평면도"), ...TPL.two.make(), sample: true };
    D.projects.push(p);
    D.current = p.id;
    sample = p.id;
  }
  if (!D.projects.some((p) => p.id === D.current)) D.current = D.projects[0].id;
  persist();
  setTab("furn");
  openP();
  const requested = new URLSearchParams(location.search).get("project");
  if (requested && D.projects.some(p => p.id === requested)) {
    D.current = requested; persist(); openP();
  } else projectHome();
  viewFamily();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname))) {
    const sw = navigator.serviceWorker;
    const banner = $("updateBanner"), button = $("applyUpdate");
    let initial = sw.controller;
    let applying = false, timer;
    function retry() {
      applying = $("app").inert = button.disabled = false;
      toast("업데이트를 완료하지 못했어요. 다시 시도해 주세요.");
    }
    sw.addEventListener("controllerchange", () => {
      if (!sw.controller) return;
      if (!initial) { initial = sw.controller; return; }
      if (applying) location.reload();
      else banner.hidden = false;
    });
    async function checkUpdate() {
      const registration = await sw.register("./sw.js", { scope: "./", updateViaCache: "none" });
      function watch() {
        if (registration.waiting && sw.controller) banner.hidden = false;
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && sw.controller) banner.hidden = false;
        });
      }
      registration.addEventListener("updatefound", watch);
      watch();
      button.onclick = () => {
        if (drag || mode || $("dlg").open) return toast("편집을 마친 뒤 새로고침해 주세요.");
        try {
          if (lastSaved !== undefined && localStorage.getItem(DKEY) !== lastSaved)
            return toast("다른 창에서 설계가 변경됐어요. 현재 작업을 백업해 주세요.");
          if (!persist()) return;
          const worker = registration.waiting;
          if (!worker && sw.controller !== initial) return location.reload();
          if (!worker) return retry();
          applying = $("app").inert = button.disabled = true;
          worker.postMessage({ type: "SKIP_WAITING" });
          timer = setTimeout(retry, 10000);
        } catch {
          clearTimeout(timer);
          retry();
        }
      };
      await registration.update();
    }
    addEventListener("load", () => checkUpdate().catch(() => {}));
  }
})();

;;
