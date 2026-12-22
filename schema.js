{
  (() => {
    // 등록 이름은 삭제하거나 재사용하지 않는다. 새 모듈은 collections 끝에 추가한다.
    // legacyNames는 names가 없는 f 스냅샷 전용이며 확장하지 않는다.
    // 쓰기 버전을 올릴 때 기존 읽기 버전은 유지하고 새 형식을 지원하면 목록에 추가한다.
    const versions = Object.freeze({
      db: 1, backup: 2, ledger: 1, snapshot: 1,
      readableBackups: Object.freeze([1, 2]),
      readableSnapshots: Object.freeze([1]),
    });
    const dbName = "oneul-haru";
    const recoveryKey = "__pre_restore__";
    const legacyNames = "spend records plans worries careers hobbies days reports prefs trips study work clock zgames zrounds zpets zplog photos".split(" ");
    // 백업 최상위 예약 키 photos, backupVersion, createdAt, space43 등은 모듈 이름으로 금지한다.
    // 백업 파일에는 records에 연결된 사진만 포함한다. 다른 모듈의 사진은 포함되지 않는다.
    const collections = Object.freeze([
      "spend", "records", "plans", "worries", "careers", "hobbies", "days", "reports", "prefs",
      "trips", "study", "work", "clock", "zgames", "zrounds", "zpets", "zplog",
      "meals", "fridge",
    ]);
    const names = Object.freeze([...collections, "photos"]);
    const emptyRecords = () => Object.fromEntries(collections.map(name => [name, []]));
    const S = Object.seal(emptyRecords());
    const PMAX = 4;
    function registeredKey(key) {
      if (typeof key !== "string" || !key.includes("/")) return false;
      const name = key.slice(0, key.indexOf("/"));
      return names.includes(name);
    }
    window.HaruCore = { versions, dbName, recoveryKey, legacyNames: Object.freeze(legacyNames),
      collections, names, registeredKey, emptyRecords, S, PMAX };
  })();
}

(self.haruBuilds ??= {})["schema"] = "v0800";
