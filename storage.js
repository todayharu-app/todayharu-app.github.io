{
  (() => {
    const core = window.HaruCore;
    const { S, versions, dbName, collections, registeredKey, recoveryKey, backupPhotoId } = core;
    core.openDatabase = (onCreate) =>
      new Promise((ok, no) => {
        const q = indexedDB.open(dbName, versions.db);
        q.onupgradeneeded = event => {
          if (event.oldVersion === 0) onCreate?.();
          if (!q.result.objectStoreNames.contains("kv")) q.result.createObjectStore("kv");
        };
        q.onsuccess = () => ok(q.result);
        q.onerror = () => no(q.error);
      });
    core.connect = d => {
      const tx = (m, f) =>
        new Promise((ok, no) => {
          let t, q;
          try {
            t = d.transaction("kv", m);
            q = f(t.objectStore("kv"));
          } catch (e) {
            if (t) { try { t.abort(); } catch (_) {} }
            no({ code: e && e.name === "QuotaExceededError" ? "quota_exceeded" : "x" });
            return;
          }
          t.oncomplete = () => ok(q && q.result);
          t.onerror = t.onabort = event => {
            const quota = [t.error, event?.target?.error].some(e => e?.name === "QuotaExceededError");
            no({ code: quota ? "quota_exceeded" : "x" });
          };
        });
      // Storage contract v1: read keys and values in one consistent transaction.
      const readLocalPairs = () => new Promise((resolve, reject) => {
        try {
          const t = d.transaction("kv", "readonly"), store = t.objectStore("kv");
          const keys = store.getAllKeys(), values = store.getAll();
          t.oncomplete = () => resolve([keys.result, values.result]);
          t.onabort = t.onerror = () => reject(t.error || Error("read"));
        } catch (err) { reject(err); }
      });
      return { tx, readLocalPairs };
    };
    core.loadRecords = async readLocalPairs => {
      const [ks, vs] = await readLocalPairs();
      collections.forEach((l) => (S[l] = []));
      ks.forEach((k, i) => {
        if (!registeredKey(k)) return;
        const j = k.indexOf("/"),
          l = k.slice(0, j);
        if (Object.hasOwn(S, l)) S[l].push({ ...vs[i], id: k.slice(j + 1) });
      });
    };
    core.createStorage = ({ tx, readLocalPairs }, changed, restored) => {
      const { readEntries, makeSnapshot, validateSnapshot, snapshotEntries } = core;
      const col = (l) => ({
        doc: (id) => {
          const k = l + "/" + id;
          if (!registeredKey(k) || l.includes("/")) throw Error("unregistered collection");
          return {
            set: async (v, writePhotos) => {
              await tx("readwrite", (o) => {
                if (writePhotos) writePhotos(o);
                return o.put(v, k);
              });
              if (S[l]) {
                S[l] = S[l].filter((x) => x.id !== id).concat({ ...v, id });
                changed(l);
              }
            },
            delete: async () => {
              await tx("readwrite", (o) => o.delete(k));
              if (S[l]) {
                S[l] = S[l].filter((x) => x.id !== id);
                changed(l);
              }
            },
            get: async () => {
              const v = await tx("readonly", (o) => o.get(k));
              return { exists: v !== undefined, data: () => v };
            },
          };
        },
      });
      const readLocalBackup = async () => readEntries(...await readLocalPairs());
      const readSnapshot = () => tx("readonly", store => store.get(recoveryKey));
      const checkPoint = (snap, expected) => {
        if (expected !== undefined && (snap?.createdAt ?? null) !== expected)
          throw Error("changed");
      };
      const deleteSnapshot = expected => tx("readwrite", store => {
        const q = store.get(recoveryKey);
        q.onsuccess = () => {
          if (!q.result || q.result.createdAt !== expected) return store.transaction.abort();
          store.delete(recoveryKey);
        };
      });
      function totals(entries) {
        let count = 0, amount = 0n, photos = 0;
        for (const [key, value] of entries) {
          if (key.startsWith("photos/")) photos++;
          else if (!key.startsWith("prefs/")) count++;
          if (key.startsWith("spend/")) {
            const n = core.spendingAmount(value);
            if (Number.isInteger(n)) amount += BigInt(n);
          }
        }
        return {count, amount:String(amount), photos};
      }
      async function verify(expected) {
        try {
          const actual = totals(snapshotEntries(...await readLocalPairs(), recoveryKey));
          return {...actual, ok:JSON.stringify(actual) === JSON.stringify(totals(expected))};
        } catch (_) { return {ok:false}; }
      }
      // Commit photographs and records together. The visible state changes once,
      // and only after IndexedDB confirms all writes have completed.
      const commitLocalBackup = async (writes, rows, checkpoint, externalEntries) => {
        let expected;
        // Preserve the registered pre-restore entries in the same atomic transaction.
        let snapshotError;

        await tx("readwrite", (store) => {
          try {
            const q = store.getAllKeys();
            q.onsuccess = () => {
              const values = store.getAll();
              values.onsuccess = () => {
                try {
                  const allKeys = q.result;
                  const entries = snapshotEntries(allKeys, values.result, recoveryKey);
                  checkPoint(values.result[allKeys.indexOf(recoveryKey)], checkpoint);
                  if (externalEntries !== undefined) {
                    // Abort if another tab wrote anything since file verification.
                    if (JSON.stringify(entries) !== externalEntries) throw Error("changed");
                  } else store.put(makeSnapshot(entries), recoveryKey);
                  expected = new Map(entries);
                  for (const [name, id, v] of [...writes, ...rows]) {
                    const key = name + "/" + id;
                    if (!registeredKey(key)) continue;
                    if (v === null) { store.delete(key); expected.delete(key); }
                    else { store.put(v,key); expected.set(key,v); }
                  }
                } catch (err) {
                  snapshotError = err;
                  store.transaction.abort();
                }
              };
            };
          } catch (err) {
            store.transaction.abort();
            throw err;
          }
        }).catch(err => { throw snapshotError?.name === "QuotaExceededError" ? {code:"quota_exceeded"} : snapshotError || err; });
        const merged = new Map();
        for (const [name, id, v] of rows) {
          if (!collections.includes(name)) continue;
          if (!merged.has(name)) merged.set(name, new Map(S[name].map((x) => [x.id, x])));
          merged.get(name).set(id, { ...v, id });
        }
        for (const [name, items] of merged) S[name] = [...items.values()];
        const result = await verify(expected);
        try { restored(); } catch (_) { result.refreshFailed = true; }
        return result;
      };
      // Local recovery: registered KV snapshot, not a merge. Keep the current
      // state as the next recovery point in the same atomic transaction.
      const recover = async checkpoint => {
        let expected;
        let snapshotError;
        await tx("readwrite", (store) => {
          const q = store.getAllKeys();
          q.onsuccess = () => {
            const values = store.getAll();
            values.onsuccess = () => {
              try {
                const keys = q.result;
                const snap = validateSnapshot(values.result[keys.indexOf(recoveryKey)]);
                const current = snapshotEntries(keys, values.result, recoveryKey);
                checkPoint(snap, checkpoint);
                expected = [...current.filter(([key]) => !snap.names.includes(key.split("/")[0])), ...snap.entries];
                const next = makeSnapshot(current);
                for (const [key] of current)
                  if (snap.names.includes(key.split("/")[0])) store.delete(key);
                for (const [key,value] of snap.entries) store.put(value,key);
                store.put(next, recoveryKey);
              } catch (err) {
                snapshotError = err;
                store.transaction.abort();
              }
            };
          };
        }).catch(err => { throw snapshotError?.name === "QuotaExceededError" ? {code:"quota_exceeded"} : snapshotError || err; });
        return verify(expected);
      };
      const externalState = async () => {
        const pairs = await readLocalPairs();
        return {copy: readEntries(...pairs), entries:JSON.stringify(snapshotEntries(...pairs, recoveryKey))};
      };
      return { deleteSnapshot, externalState, col, readLocalBackup, commitLocalBackup, readSnapshot, recover };
    };
    core.writeRecord = (col, id, value, pictures, previous) =>
      col("records").doc(id).set(value, (store) => {
        const photos = pictures || [];
        photos.forEach((photo, i) => store.put({src: photo.full}, "photos/" + backupPhotoId(id, i)));
        if (previous) {
          const count = 1 + (Array.isArray(previous.more) ? previous.more.length : 0);
          for (let i = photos.length; i < count; i++)
            if (i || previous.photo) store.delete("photos/" + backupPhotoId(id, i));
        }
      });
  })();
}

(self.haruBuilds ??= {})["storage"] = "v0800";
