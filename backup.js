{
  (() => {
    const core = window.HaruCore;
    const { S, PMAX, versions, recoveryKey, legacyNames, registeredKey, collections, emptyRecords,
      backupId, backupLabel, backupThumbs, backupPhotoId, okImg, validateRow } = core;
    function snapshotEntries(keys, values, excluded) {
      if (keys.length !== values.length) throw Error("snapshot length");
      return keys.flatMap((key, i) => key === excluded || !registeredKey(key) ? [] : [[key, values[i]]]);
    }
    function readEntries(keys, values) {
      const records = emptyRecords();
      const photos = new Map();
      keys.forEach((key, i) => {
        if (!registeredKey(key)) return;
        const slash = key.indexOf("/"), name = key.slice(0, slash), id = key.slice(slash + 1);
        const value = values[i];
        if (!backupId({id}) || !value || typeof value !== "object" || Array.isArray(value))
          throw Object.assign(Error("entry"), {backupKey: backupLabel(key, value, keys.map((k,j) => [k, values[j]]))});
        if (name === "photos") photos.set(id, value);
        else if (Object.hasOwn(records, name)) records[name].push({...value, id});
        // Unknown or retired namespaces are left in storage and skipped, so one stray key cannot block a backup.
      });
      return {records, photos};
    }
    const makeSnapshot = entries => validateSnapshot({
      snapshotVersion:versions.snapshot, createdAt:new Date().toISOString(), names:[...core.names], entries
    });
    const validateSnapshot = (snap) => {
      if (!snap || (snap.snapshotVersion !== undefined && !versions.readableSnapshots.includes(snap.snapshotVersion)) || !Array.isArray(snap.entries) || typeof snap.createdAt !== "string" ||
          !Number.isFinite(Date.parse(snap.createdAt))) throw Error("snapshot");
      const names = snap.names === undefined ? legacyNames : snap.names;
      if (!Array.isArray(names) || !names.length || names.some(n => typeof n !== "string" || !n || n.includes("/")))
        throw Error("names");
      const seen = new Set();
      const entries = [];
      for (const entry of snap.entries) {
        if (!Array.isArray(entry) || entry.length !== 2) throw Error("entry");
        const [key, value] = entry;
        if (key === recoveryKey) throw Error("key");
        if (!registeredKey(key) || !names.includes(key.split("/")[0])) continue;
        if (seen.has(key) || !backupId({id:key.slice(key.indexOf("/") + 1)}) ||
            !value || typeof value !== "object" || Array.isArray(value) ||
            (key.startsWith("photos/") && !okImg(value.src)))
          throw Object.assign(Error("entry"), {backupKey: backupLabel(key, value, snap.entries)});
        entries.push(entry);
        seen.add(key);
      }
      return {...snap, names, entries};
    };
    function readBackup(data, checking, MOOD, checkLinks = true) {
      const rows = [],
        photos = new Map(),
        writes = [],
        seen = new Set();
      let small = 0,
        kept = 0,
        full = 0;
      if (!data || typeof data !== "object" || Array.isArray(data) ||
          (data.backupVersion != null && !versions.readableBackups.includes(data.backupVersion)) ||
          (data.photos != null && !Array.isArray(data.photos)))
        throw Error();
      for (const photo of data.photos || []) {
        if (!backupId(photo) || !okImg(photo.src) || photos.has(photo.id)) {
          checking?.(backupId(photo) && Array.isArray(data.records)
            ? backupLabel("photos/" + photo.id, photo, data.records.filter(backupId).map(r => ["records/" + r.id, r]))
            : "사진 " + (photos.size + 1) + "번째");
          throw Error();
        }
        photos.set(photo.id, photo.src);
      }
      for (const name of collections) {
        if (data[name] === undefined) continue;
        if (!Array.isArray(data[name])) { checking?.(name); throw Error(); }
        for (const item of data[name]) {
          checking?.(backupLabel(name + "/" + (typeof item?.id === "string" ? item.id : "ID 오류"), item));
          if (!backupId(item) || seen.has(name + "/" + item.id)) throw Error();
          seen.add(name + "/" + item.id);
          const { id, v } = validateRow(name, item, MOOD);
          if (name === "records") {
            const old = S.records.find(x => x.id === id);
            const thumbs = backupThumbs(v);
            const hasMissing = thumbs.some((t, i) => okImg(t) && !photos.has(backupPhotoId(id, i)));
            // A thumbnail-only legacy copy must not downgrade a current attachment.
            if (old && old.photo && hasMissing) {
              Object.assign(v, { photo: true, thumb: old.thumb, more: old.more || [] });
              kept++;
            } else {
              v.photo = false;
              const oldThumbs = old ? backupThumbs(old) : [];
              for (let i = 0; i < PMAX; i++) {
                const key = backupPhotoId(id, i);
                const src = photos.get(key);
                if (okImg(thumbs[i]) && src) {
                  writes.push(["photos", key, { src }]);
                  v.photo = true;
                  full++;
                } else {
                  if (okImg(thumbs[i])) small++;
                  if (okImg(oldThumbs[i]) && oldThumbs[i] !== thumbs[i]) writes.push(["photos", key, null]);
                }
              }
            }
          }
          rows.push([name, id, v]);
        }
      }
      if (checkLinks && data.spend) {
        const fileSpend = new Map();
        for (const [name, id, row] of rows) if (name === "spend") fileSpend.set(id, row);
        for (const [id, row] of fileSpend) {
          if (!core.validRefundLink(fileSpend, id, row)) {
            checking?.(backupLabel("spend/" + id, row));
            throw Error("refundOf");
          }
        }
      }
      return { rows, writes, full, small, kept };
    }

    async function buildBackup(localCopy, col) {
      const backup = { ...(localCopy ? localCopy.records : S), backupVersion: versions.backup, createdAt: new Date().toISOString(), photos: [] };
      let small = 0;
      for (const r of backup.records) {
        for (const [i, thumb] of backupThumbs(r).entries()) {
          if (!okImg(thumb)) continue;
          const id = backupPhotoId(r.id, i);
          const snap = localCopy ? null : await col("photos").doc(id).get();
          const src = localCopy ? localCopy.photos.get(id)?.src : snap.exists && snap.data().src;
          if (okImg(src)) backup.photos.push({ id, src });
          else small++;
        }
      }
      return { backup, small };
    }
    core.spaceSource = () => {
      try {
        const raw = localStorage.getItem("haruSpace:data:v1");
        const data = raw && JSON.parse(raw);
        return Array.isArray(data?.projects) && data.projects.some(p => p && !p.sample) ? raw : null;
      } catch (_) { return null; }
    };
    core.spaceBackup = async raw => {
      const data = JSON.parse(raw), images = {};
      const db = await new Promise((ok, no) => {
        const q = indexedDB.open("haru-space", 1);
        q.onupgradeneeded = () => q.result.createObjectStore("img");
        q.onsuccess = () => ok(q.result);
        q.onerror = () => no(q.error);
      });
      try {
        for (const p of data.projects || []) {
          if (!p.bg) continue;
          const blob = await new Promise((ok, no) => {
            const q = db.transaction("img").objectStore("img").get(p.bg.id);
            q.onsuccess = () => ok(q.result);
            q.onerror = () => no(q.error);
          });
          if (!blob) continue;
          images[p.bg.id] = await new Promise((ok, no) => {
            const reader = new FileReader();
            reader.onload = () => ok(reader.result);
            reader.onerror = () => no(reader.error);
            reader.readAsDataURL(blob);
          });
        }
      } finally { db.close(); }
      return { app: "haruSpace", v: 1, data, images };
    };
    function serializeBackup(backup, MOOD) {
      const json = JSON.stringify(backup);
      let item = "";
      try {
        if (!readBackup(JSON.parse(json), key => { item = key; }, MOOD, false).rows.length && !backup.space43)
          return { empty: true };
      } catch (_) {
        return { invalid: item };
      }
      return { json };
    }
    Object.assign(core, { snapshotEntries, readEntries, makeSnapshot, validateSnapshot,
      buildBackup, serializeBackup, readBackup });
  })();
}

(self.haruBuilds ??= {})["backup"] = "v0800";
