// ==============================================================
// screens/gamayaPage.js
// صفحة "جمعياتي"
// القسط بينقص الرصيد، والاستلام بيزوّده، من غير ما الإحصائيات تتأثر
// كل جمعية ليها أدوار قبض (payouts): كل دور بشهره ومبلغه وحالة قبضه
// ==============================================================

function initGamayaPage() {
    const addBtn = document.getElementById("addGamayaBtn");
    const listEl = document.getElementById("gamayaList");
    const pickModal = document.getElementById("gamayaAccountModal");
    const pickTitle = document.getElementById("gamayaPickTitle");
    const pickList = document.getElementById("gamayaPickList");
    const pickConfirm = document.getElementById("confirmGamayaAccountBtn");
    const pickCancel = document.getElementById("cancelGamayaAccountBtn");

    const locale = getLanguage() === "ar" ? "ar-EG-u-nu-latn" : "en-US";
    function monthYearText(g, offset) {
        return gamayaMonthDate(g, offset).toLocaleDateString(locale, { month: "long", year: "numeric" });
    }

    // ------------------------------
    // RENDER
    // ------------------------------
    function render() {
        const items = getGamayat();
        const summaryEl = document.getElementById("gamayaSummary");
        const subtitleEl = document.getElementById("gamayaSubtitle");

        if (subtitleEl) {
            subtitleEl.textContent = items.length
                ? `${items.length} ${t(items.length === 1 ? "gamaya_count_one" : "gamaya_count_many")}`
                : "";
        }

        const totals = gamayaTotals();
        const dateText = function (d) {
            return d.toLocaleDateString(locale, { month: "long", year: "numeric" });
        };

        if (summaryEl) {
            summaryEl.innerHTML = items.length ? `
            <div class="gamaya-summary">
                <div class="gamaya-sum-item gamaya-sum-main">
                    <span class="gamaya-sum-label">${t("gamaya_total_remaining")}</span>
                    <strong class="gamaya-sum-value">${formatCurrency(totals.remaining)}</strong>
                </div>
                <div class="gamaya-sum-item">
                    <span class="gamaya-sum-label">${t("gamaya_sum_active")}</span>
                    <strong class="gamaya-sum-value">${totals.active}</strong>
                </div>
                <div class="gamaya-sum-item">
                    <span class="gamaya-sum-label">${t("gamaya_sum_paid")}</span>
                    <strong class="gamaya-sum-value">${formatCurrency(totals.paid)}</strong>
                </div>
                <div class="gamaya-sum-item">
                    <span class="gamaya-sum-label">${t("gamaya_sum_received")}</span>
                    <strong class="gamaya-sum-value">${formatCurrency(totals.received)}</strong>
                </div>
                <div class="gamaya-sum-item">
                    <span class="gamaya-sum-label">${t("gamaya_sum_next_installment")}</span>
                    <strong class="gamaya-sum-value">${totals.nextInstallment ? escapeHTML(totals.nextInstallment.name || "") + " · " + formatCurrency(totals.nextInstallment.amount) + " · " + dateText(totals.nextInstallment.date) : "—"}</strong>
                </div>
                <div class="gamaya-sum-item">
                    <span class="gamaya-sum-label">${t("gamaya_sum_next_payout")}</span>
                    <strong class="gamaya-sum-value">${totals.nextPayout ? escapeHTML(totals.nextPayout.name || "") + " · " + formatCurrency(totals.nextPayout.amount) + " · " + dateText(totals.nextPayout.date) : "—"}</strong>
                </div>
            </div>` : "";
        }
        if (!items.length) {
            listEl.innerHTML = `
            <div class="empty-stat">
                <i data-lucide="users"></i>
                <span>${t("gamaya_empty")}</span>
            </div>`;
            if (typeof ensureLucideIcons === "function") ensureLucideIcons(listEl);
            return;
        }

        listEl.innerHTML = items.map(function (g, index) {
            const months = Number(g.months) || 0;
            const paid = Math.min(months, Number(g.paid) || 0);
            const monthly = Number(g.monthly) || 0;
            const left = months - paid;
            const done = months > 0 && paid >= months && (g.payouts || []).every(function (p) { return p.received; });
            const percent = months > 0 ? Math.round((paid / months) * 100) : 0;
            const status = done ? "done" : gamayaStatus(g);
            const totalValue = months * monthly;

            const payouts = (g.payouts || []).slice().sort(function (a, b) { return a.turn - b.turn; });
            const nextPayout = gamayaNextPayout(g);
            const lastReceived = gamayaLastReceivedPayout(g);

            const payoutRowsHtml = payouts.map(function (p) {
                const state = p.received
                    ? `${t("gamaya_payout_received_label")} ${formatDisplayDate(p.receivedDate)}`
                    : t("gamaya_payout_pending_label");
                return `
                    <div class="gamaya-row">
                        <span>${t("gamaya_turn_word")} ${p.turn} · ${monthYearText(g, p.turn - 1)}</span>
                        <span>${formatCurrency(Number(p.amount) || 0)} · ${state}</span>
                    </div>`;
            }).join("");

            const receiveBtn = nextPayout
                ? `<button class="goal-btn gamaya-receive-btn" data-gact="receive" data-id="${g.id}" data-turn="${nextPayout.turn}">
                       <i data-lucide="banknote"></i><span>${t("gamaya_receive_turn")} ${nextPayout.turn}</span>
                   </button>`
                : "";
            const unreceiveBtn = lastReceived
                ? `<button class="goal-btn gamaya-receive-btn" data-gact="unreceive" data-id="${g.id}" data-turn="${lastReceived.turn}">
                       <i data-lucide="undo-2"></i><span>${t("gamaya_unreceive")} ${lastReceived.turn}</span>
                   </button>`
                : "";

            return `
            <div class="goal-card gamaya-card gamaya-${status} ${done ? "goal-done" : ""}" style="--i:${index}">
                <div class="goal-top">
                    <div class="goal-icon"><i data-lucide="${done ? "check" : "users"}"></i></div>
                    <div class="goal-info">
                        <span class="goal-name">${escapeHTML(g.name)}</span>
                        <span class="goal-amounts-text">${formatCurrency(monthly)} × ${months}</span>
                    </div>
                    <span class="gamaya-status gamaya-status-${status}">${t(status === "done" ? "gamaya_done" : status === "late" ? "gamaya_status_late" : "gamaya_status_active")}</span>
                </div>

                <div class="gamaya-total-line">
                    <span>${t("gamaya_total_value")}</span>
                    <strong>${formatCurrency(totalValue)}</strong>
                    <em>${percent}%</em>
                </div>
                ${renderProgressBar(percent)}

                <div class="gamaya-rows">
                    ${done ? "" : `
                    <div class="gamaya-row ${status === "late" ? "gamaya-row-late" : ""}">
                        <span>${t("gamaya_next_installment")}</span>
                        <span>${formatCurrency(monthly)} · ${monthYearText(g, paid)}</span>
                    </div>`}
                    <div class="gamaya-row">
                        <span>${t("gamaya_paid_label")}</span>
                        <span>${paid} ${t("gamaya_of")} ${months} · ${formatCurrency(paid * monthly)}</span>
                    </div>
                    <div class="gamaya-row">
                        <span>${t("gamaya_remaining_label")}</span>
                        <span>${left} · ${formatCurrency(left * monthly)}</span>
                    </div>
                    <div class="gamaya-row">
                        <span>${t("gamaya_payouts_title")}</span>
                        <span>${formatCurrency(gamayaPayoutAmount(g))}</span>
                    </div>
                    ${payoutRowsHtml}
                </div>

                <div class="goal-actions">
                    <button class="goal-btn goal-add-btn gamaya-pay-btn" data-gact="pay" data-id="${g.id}" ${done ? "disabled" : ""}>
                        <i data-lucide="check"></i><span>${t("gamaya_pay")}</span>
                    </button>
                    <button class="goal-btn gamaya-icon-btn" data-gact="undo" data-id="${g.id}" ${paid === 0 ? "disabled" : ""} aria-label="${t("gamaya_undo")}">
                        <i data-lucide="undo-2"></i>
                    </button>
                    <button class="goal-btn gamaya-icon-btn" data-gact="edit" data-id="${g.id}" aria-label="Edit">
                        <i data-lucide="pencil"></i>
                    </button>
                    <button class="goal-btn goal-delete-btn" data-gact="delete" data-id="${g.id}" aria-label="Delete">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>

                <div class="goal-actions gamaya-actions-2">
                    ${receiveBtn}${unreceiveBtn}
                </div>
            </div>`;
        }).join("");

        if (typeof ensureLucideIcons === "function") ensureLucideIcons(listEl);
    }

    render();

(function gamayaDueReminder() {
    if (window._gamayaDueNotified) return;
    window._gamayaDueNotified = true;
    const now = new Date();
    const soon = getGamayat().some(function (gg) {
        if (gamayaStatus(gg) === "done") return false;
        const due = gamayaMonthDate(gg, Number(gg.paid) || 0);
        const diffDays = Math.ceil((due - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
        return diffDays <= 3;
    });
    if (soon && typeof showToast === "function") showToast(t("gamaya_due_soon"), "error");
})();

    // ------------------------------
    // اختيار الحساب
    // ------------------------------
    // بيسأل: الدفع أو الاستلام ده على أنهي حساب؟
    function pickAccount(g, amount) {
        return new Promise(function (resolve) {
            const accounts = getAccounts();
            if (!accounts.length) {
                customAlert(t("gamaya_no_accounts"));
                resolve(null);
                return;
            }
            if (!pickList) {
                const oldSel = document.getElementById("gamayaPickAccount");
                if (oldSel) {
                    const newList = document.createElement("div");
                    newList.id = "gamayaPickList";
                    newList.className = "gamaya-pick-list";
                    oldSel.replaceWith(newList);
                }
            }
            const listEl2 = document.getElementById("gamayaPickList");
            if (!listEl2) return;
            pickTitle.textContent = t("gamaya_pick_account") + " · " + formatCurrency(amount);
            const last = g.lastAccountId;
            let selectedId = accounts.some(function (a) { return a.id === last; }) ? last : accounts[0].id;
            const dateInput = document.getElementById("gamayaPickDate");
if (dateInput) dateInput.value = getTodayDateString();
            listEl2.innerHTML = accounts.map(function (a) {
                return `<button type="button" class="gamaya-pick-item${a.id === selectedId ? " selected" : ""}" data-id="${escapeHTML(a.id)}"><span>${escapeHTML(a.name)}</span><span class="gamaya-pick-dot"></span></button>`;
            }).join("");
            listEl2.onclick = function (e) {
                const btn = e.target.closest(".gamaya-pick-item");
                if (!btn) return;
                selectedId = btn.dataset.id;
                listEl2.querySelectorAll(".gamaya-pick-item").forEach(function (b) { b.classList.toggle("selected", b === btn); });
            };

            let finished = false;
            function finish(value) {
                if (finished) return;
                finished = true;
                pickModal.classList.remove("show");
                resolve(value);
            }
            pickConfirm.onclick = function() {
    if (!dateInput || !dateInput.value) {
        showToast(t("missing_prefix") + t("gamaya_transaction_date"), "error");
        return;
    }
    
    finish({
        accountId: selectedId,
        date: dateInput.value
    });
};
            pickCancel.onclick = function () { finish(null); };
            pickModal.onclick = function (e) { if (e.target === pickModal) finish(null); };
            pickModal.classList.add("show");
        });
    }

    // زرار + بيفتح صفحة إضافة جمعية
    addBtn.onclick = function () {
        window.pendingGamayaEditId = null;
        navigateTo("gamaya-form");
    };

    // ------------------------------
    // أزرار الكارت
    // ------------------------------
    listEl.onclick = async function (e) {
        const btn = e.target.closest("[data-gact]");
        if (!btn || btn.disabled) return;

        const items = getGamayat();
        const g = items.find(function (x) { return String(x.id) === String(btn.dataset.id); });
        if (!g) return;
        const act = btn.dataset.gact;

        if (typeof hapticTap === "function") hapticTap();

        if (act === "edit") { window.pendingGamayaEditId = g.id; navigateTo("gamaya-form"); return; }

        if (act === "pay") {
            const freshPay = getGamayat();
const targetPay = freshPay.find(function(x) { return String(x.id) === String(g.id); });
if (!targetPay) return;
const paid = Number(targetPay.paid) || 0;
if (paid >= Number(targetPay.months)) return;
const next = paid + 1;
const result = await pickAccount(targetPay, Number(targetPay.monthly));
if (!result) return;

const accountId = result.accountId;
const transactionDate = result.date;
const acc = getAccounts().find(function(a) { return a.id === accountId; });
if (acc && calculateAccountBalance(acc, loadTransactions()) < Number(targetPay.monthly)) {
    const proceed = await customConfirm(t("gamaya_pay_low_balance_confirm"));
    if (!proceed) return;
}
if (!addGamayaTransaction(targetPay, "installment", Number(targetPay.monthly), next, accountId, transactionDate)) return;
targetPay.paid = next;
targetPay.lastAccountId = accountId;
if (!saveGamayat(freshPay)) { removeGamayaTransaction(targetPay.id, "installment", next); return; }
            render();
            showToast(t("gamaya_paid_toast"), "success");
            return;
        }

        if (act === "undo") {
            const ok = await customConfirm(t("gamaya_undo_confirm"));
            if (!ok) return;
            const fresh = getGamayat();
            const target = fresh.find(function (x) { return String(x.id) === String(g.id); });
            if (!target || !(Number(target.paid) > 0)) return;
            const paidBefore = Number(target.paid);
            const origPayTx = loadTransactions().find(function (tx) { return tx.isGamaya && tx.gamayaId === target.id && tx.gamayaKind === "installment" && (tx.gamayaIndex || 0) === paidBefore; });
if (!removeGamayaTransaction(target.id, "installment", paidBefore)) return;
target.paid = paidBefore - 1;
if (!saveGamayat(fresh)) {
    addGamayaTransaction(target, "installment", Number(target.monthly), paidBefore, origPayTx ? origPayTx.accountId : (target.lastAccountId || ""), origPayTx ? origPayTx.date : undefined);
    target.paid = paidBefore; saveGamayat(fresh);
    return;
}
            render();
            showToast(t("gamaya_undo_toast"), "success");
            return;
        }

        if (act === "receive") {
            const turn = Number(btn.dataset.turn);
            const before = (g.payouts || []).find(function(x) { return x.turn === turn; });
if (!before || before.received) return;

// منع الاستلام قبل سداد الأقساط المطلوبة حتى الدور
if ((Number(g.paid) || 0) < turn) {
    showToast(t("gamaya_payout_installments_due"), "error");
    return;
}

const result = await pickAccount(g, Number(before.amount));
if (!result) return;

const accountId = result.accountId;
const transactionDate = result.date;
            if (!accountId) return;

            // نقرأ الجمعية تاني بعد اختيار الحساب عشان نمنع تسجيل نفس الدور مرتين
            const fresh = getGamayat();
            const target = fresh.find(function (x) { return String(x.id) === String(g.id); });
            const p = target && (target.payouts || []).find(function(x) { return x.turn === turn; });
if (!p || p.received) return;

// إعادة التحقق بعد اختيار الحساب
if ((Number(target.paid) || 0) < turn) {
    showToast(t("gamaya_payout_installments_due"), "error");
    return;
}

            if (!addGamayaTransaction(target, "payout", Number(p.amount), turn, accountId, transactionDate)) return;
            p.received = true;
            p.receivedDate = getTodayDateString();
            p.txIndex = turn;
            target.lastAccountId = accountId;
            if (!saveGamayat(fresh)) { removeGamayaTransaction(target.id, "payout", turn); return; }
            render();
            showToast(t("gamaya_received_toast"), "success");
            return;
        }

        if (act === "unreceive") {
            const turn = Number(btn.dataset.turn);
            const ok = await customConfirm(t("gamaya_unreceive_confirm"));
            if (!ok) return;

            const fresh = getGamayat();
            const target = fresh.find(function (x) { return String(x.id) === String(g.id); });
            const p = target && (target.payouts || []).find(function (x) { return x.turn === turn; });
            if (!p || !p.received) return;

            const txIndexBefore = p.txIndex || 0;
const amountBefore = Number(p.amount) || 0;
const receivedDateBefore = p.receivedDate || "";
const origPayoutTx = loadTransactions().find(function (tx) { return tx.isGamaya && tx.gamayaId === target.id && tx.gamayaKind === "payout" && (tx.gamayaIndex || 0) === txIndexBefore; });
if (!removeGamayaTransaction(target.id, "payout", txIndexBefore)) return;
p.received = false;
p.receivedDate = "";
p.txIndex = turn;
if (!saveGamayat(fresh)) {
    addGamayaTransaction(target, "payout", amountBefore, turn, origPayoutTx ? origPayoutTx.accountId : (target.lastAccountId || ""), origPayoutTx ? origPayoutTx.date : undefined);
    p.received = true; p.receivedDate = receivedDateBefore; saveGamayat(fresh);
    return;
}
            render();
            showToast(t("gamaya_unreceived_toast"), "success");
            return;
        }

        if (act === "delete") {
            const ok = await customConfirm(t("gamaya_delete_confirm"), { danger: true });
            if (!ok) return;
const txBackup = JSON.stringify(loadTransactions());
if (!removeAllGamayaTransactions(g.id)) return;
const rest = getGamayat().filter(function(x) { return String(x.id) !== String(g.id); });
if (!saveGamayat(rest)) { saveTransactions(JSON.parse(txBackup)); return; }
            render();
            showToast(t("gamaya_deleted_toast"), "success");
        }
    };
}