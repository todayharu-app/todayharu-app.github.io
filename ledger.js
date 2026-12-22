{
  (() => {
    const core = window.HaruCore;
    const { versions, S, backupDay, validTransaction } = core;
    // Ledger foundation v1: retain the existing spend collection and signed amounts.
    // Legacy records are interpreted on read; no bulk migration or second ledger.
    const ledgerKind = row => row.ledger?.kind ?? (row.amt < 0 ? "refund" : "expense");
    const isSpending = row => ledgerKind(row) !== "income";
    const spendingAmount = row => isSpending(row) ? Number(row.amt) || 0 : 0;
    const spendingTotal = rows => rows.reduce((sum, row) => sum + spendingAmount(row), 0);
    function ledgerView(id, row) {
      const source = id.startsWith("hs_") ? "space" : id.startsWith("oh_") ? "couple" : "today";
      return { version: versions.ledger, transactionId: id, source, kind: ledgerKind(row),
        budgetScope: row.budgetScope ?? "daily", projectId: row.projectId ?? null, refundOf: row.refundOf ?? null };
    }
    function transactionData(id, row) {
      const { version, transactionId, source, kind } = ledgerView(id, row);
      return { ...row, ledger: { ...row.ledger, version, transactionId, source, kind } };
    }
    function ledgerDuplicate(rows, id, row) {
      return rows.some(x => x.id !== id && x.date === row.date && Number(x.amt) === row.amt && ledgerKind(x) === ledgerKind(row));
    }
    function moneyMonth(rows, month) {
      const totals = { income: 0, expense: 0, refund: 0, daily: 0, special: 0, net: 0 };
      for (const row of rows) {
        if (!row.date.startsWith(month + "-")) continue;
        const kind = ledgerKind(row);
        totals[kind] += Math.abs(row.amt);
        if (isSpending(row)) {
          totals[row.budgetScope === "special" ? "special" : "daily"] += spendingAmount(row);
          totals.net += spendingAmount(row);
        }
      }
      return totals;
    }
    function previousMonth(month) {
      const [year, m] = month.split("-").map(Number);
      return m === 1 ? (year - 1) + "-12" : year + "-" + String(m - 1).padStart(2, "0");
    }
    function validRefundLink(index, id, row) {
      if (row.refundOf == null) return true;
      const target = index.get(row.refundOf);
      return row.refundOf !== id && (!target || ledgerKind(target) === "expense");
    }
    function budgetStatus(used, limit) {
      if (!Number.isSafeInteger(limit) || limit < 0) return null;
      return { used, limit, remaining: Math.max(0, limit - used), excess: Math.max(0, used - limit) };
    }
    Object.assign(core, { budgetStatus, moneyMonth, previousMonth, validRefundLink, ledgerKind, ledgerView, isSpending, spendingAmount, spendingTotal });
    const ledgerPending = new Set();
    core.createPut = (collection, storageConfirm, toast, fail) => {
      const put = async (l, id, d, restoring = false) => {
        const col = collection();
        if (!col) {
          toast("아직 저장소에 연결되지 않았습니다.");
          return false;
        }
        let lock = null;
        try {
          if (l === "spend" && !restoring) {
            const old = S.spend.find(x => x.id === id);
            if (old) {
              const { id: previousId, ...previous } = old;
              d = { ...previous, ...d };
            }

            if (!backupDay(d.date) || !validTransaction(d)) {
              toast("거래 날짜와 금액, 유형을 확인해 주세요."); return false;
            }
            lock = JSON.stringify([d.date, d.amt, ledgerKind(d)]);
            if (ledgerPending.has(lock)) { lock = null; toast("같은 금액을 저장 중입니다."); return false; }
            ledgerPending.add(lock);
            if ((!old || old.date !== d.date || Number(old.amt) !== d.amt || ledgerKind(old) !== ledgerKind(d)) && ledgerDuplicate(S.spend, id, d)) {
              if (!await storageConfirm("같은 날짜와 금액의 거래가 있습니다. 별도 거래로 저장할까요?", "별도 저장", "취소")) return false;
            }
            d = transactionData(id, d);
          }
          if (l === "spend") {
            const old = S.spend.find(x => x.id === id);
            if (id.startsWith("oh_") && old && ledgerKind(old) !== ledgerKind(d)) {
              toast("우리 하루 거래는 유형을 바꿀 수 없습니다.");
              return false;
            }
            if ((d.refundOf != null && !validRefundLink(new Map(S.spend.map(x => [x.id, x])), id, d)) ||
                (ledgerKind(d) !== "expense" && S.spend.some(x => x.refundOf === id))) {
              toast("환불은 다른 지출에만 연결할 수 있습니다. 먼저 연결을 해제해 주세요.");
              return false;
            }
            if (!restoring) {
              const pairs = d.refundOf ? [[d, S.spend.find(x => x.id === d.refundOf)]]
                : S.spend.filter(x => x.refundOf === id).map(x => [x, d]);
              const notices = new Set();
              for (const [refund, source] of pairs) {
                if (!source) continue;
                if ((refund.budgetScope ?? "daily") !== (source.budgetScope ?? "daily"))
                  notices.add("환불과 원거래의 예산 범위가 다릅니다.");
                if (Math.abs(refund.amt) > source.amt) notices.add("환불액이 원거래 금액보다 큽니다.");
              }
              if (notices.size && !await storageConfirm([...notices, "그대로 저장할까요?"].join(" "), "저장", "취소")) return false;
            }
          }
          await col(l).doc(id).set(d);
          return true;
        } catch (e) {
          fail(e);
          return false;
        } finally {
          if (lock !== null) ledgerPending.delete(lock);
        }
      };
      return put;
    };
  })();
}

(self.haruBuilds ??= {})["ledger"] = "v0800";
