{
  (() => {
    const core = window.HaruCore;
    const { PMAX } = core;
    const p2 = (n) => String(n).padStart(2, "0"),
      ymd = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()),
      pd = (s) => {
        const a = s.split("-").map(Number);
        return new Date(a[0], a[1] - 1, a[2] || 1);
      };
    const okImg = (s) => typeof s === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
    const backupPhotoId = (id, i) => (i ? id + "_" + i : id);
    const backupThumbs = (r) => [r.thumb, ...(Array.isArray(r.more) ? r.more : [])].slice(0, PMAX);
    const backupDay = (value) =>
      typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && ymd(pd(value)) === value;
    const backupId = (x) =>
      x &&
      typeof x === "object" &&
      !Array.isArray(x) &&
      typeof x.id === "string" &&
      /^[A-Za-z0-9_.~:@+-]{1,100}$/.test(x.id) &&
      x.id !== "." &&
      x.id !== "..";
    function backupLabel(key, value, entries = []) {
      const name = key.split("/")[0];
      if (name === "photos") {
        const id = key.slice(7);
        for (const [k, r] of entries) {
          if (typeof k !== "string" || !k.startsWith("records/")) continue;
          for (let i = 0; i < PMAX; i++)
            if (backupPhotoId(k.slice(8), i) === id)
              return backupLabel(k, r) + " 사진 " + (i + 1);
        }
        return "사진 " + id.slice(0, 40);
      }
      const label = {plans:"일정", records:"기록", spend:"지출", trips:"여행", study:"공부", meals:"식단", fridge:"냉장고"}[name] || name;
      const details = [value?.date, value?.start, value?.end, value?.title || value?.memo || value?.text || value?.name,
        name === "meals" ? value?.menu : name === "fridge" ? value?.expiry : undefined]
        .filter(x => typeof x === "string" && x.trim()).map(x => x.trim().slice(0, 24));
      if (name === "spend" && ["number","string"].includes(typeof value?.amt))
        details.push(String(value.amt).slice(0, 20) + "원");
      return label + " " + (details.length ? details.join(" ") + " (" + key.slice(0, 48) + ")" : key.slice(0, 48));
    }
    const validAmount = amount => Number.isSafeInteger(amount) && amount !== 0;
    function validTransaction(v) {
      const { amt, budgetScope, projectId, refundOf, ledger } = v;
      if (!validAmount(amt)) return false;
      if (budgetScope != null && !["daily", "special"].includes(budgetScope)) return false;
      if (projectId != null && !backupId({ id: projectId })) return false;
      // The original transaction may be absent after deletion or a partial restore.
      if (refundOf != null && (amt > 0 || !backupId({ id: refundOf }))) return false;
      if (ledger !== undefined && (!ledger || typeof ledger !== "object" || Array.isArray(ledger))) return false;
      const kind = ledger?.kind;
      return kind === undefined || (amt < 0 ? kind === "refund" : kind === "expense" || kind === "income");
    }
    const mealSlots = Object.freeze(["아침", "점심", "저녁", "간식"]);
    function mealWeek(date) {
      const monday = pd(date);
      monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
      return Array.from({ length: 7 }, (_, i) =>
        ymd(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)));
    }
    function expiryLabel(date, today) {
      const days = (Date.parse(date) - Date.parse(today)) / 86400000;
      if (days < 0) return "기한 지남";
      if (days === 0) return "오늘까지";
      return days <= 3 ? days + "일 남음" : "";
    }
    function validFood(name, item) {
      const filled = value => typeof value === "string" && value.trim().length > 0;
      if (name === "meals") return backupDay(item.date) && mealSlots.includes(item.slot) && filled(item.menu);
      return backupDay(item.expiry) && filled(item.name) && filled(item.unit) &&
        filled(item.quantity) && /^\d+(?:\.\d+)?$/.test(item.quantity) &&
        Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0;
    }
    Object.assign(core, { mealSlots, mealWeek, expiryLabel, validFood });
    function validateRow(name, item, MOOD) {
      if (["meals", "fridge"].includes(name) && !validFood(name, item)) throw Error();
      if (["records", "spend", "plans", "study", "zgames", "zrounds"].includes(name) && !backupDay(item.date))
        throw Error();
      if (name === "trips" && (!backupDay(item.start) || !backupDay(item.end) || item.end < item.start))
        throw Error();
      const { id, ...v } = item;
      if (name === "spend" && typeof v.amt === "string" && /^-?\d+$/.test(v.amt.trim())) v.amt = Number(v.amt.trim());
      if (name === "spend" && !validTransaction(v)) throw Error(validAmount(v.amt) ? "" : "amount");
      if (name === "records") {
        if (v.more != null && (!Array.isArray(v.more) || v.more.length >= PMAX)) throw Error();
        if ((v.thumb && !okImg(v.thumb)) || (v.more || []).some((x) => !okImg(x))) throw Error();
        if (v.mood != null && (!Number.isInteger(v.mood) || !MOOD[v.mood])) throw Error();
      }
      return { id, v };
    }
    Object.assign(core, { p2, ymd, pd, okImg, backupPhotoId, backupThumbs, backupDay,
      backupId, backupLabel, validAmount, validTransaction, validateRow });
  })();
}

(self.haruBuilds ??= {})["validation"] = "v0800";
