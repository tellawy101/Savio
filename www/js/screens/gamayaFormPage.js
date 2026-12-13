// ==============================================================
// screens/gamayaFormPage.js
// صفحة إضافة / تعديل جمعية (صفحة كاملة)
// بتتفتح من صفحة جمعياتي، ولو فيه window.pendingGamayaEditId يبقى تعديل
// ==============================================================

function initGamayaFormPage() {
    const editingId = window.pendingGamayaEditId || null;
    window.pendingGamayaEditId = null;

    const titleEl = document.getElementById("gamayaFormTitle");
    const nameInput = document.getElementById("gamayaName");
    const monthlyInput = document.getElementById("gamayaMonthly");
    const monthsInput = document.getElementById("gamayaMonths");
    const payoutsEl = document.getElementById("gamayaPayouts");
    const addPayoutBtn = document.getElementById("addGamayaPayoutBtn");
    const startInput = document.getElementById("gamayaStart");
    const startBtn = document.getElementById("gamayaStartBtn");
    const monthModal = document.getElementById("gamayaMonthModal");
    const monthList = document.getElementById("gamayaMonthList");
    const yearLabel = document.getElementById("gamayaYearLabel");
    const yearPrevBtn = document.getElementById("gamayaYearPrevBtn");
    const yearNextBtn = document.getElementById("gamayaYearNextBtn");
    const monthCancelBtn = document.getElementById("cancelGamayaMonthBtn");
    const saveBtn = document.getElementById("saveGamayaBtn");
    const locale = getLanguage() === "ar" ? "ar-EG-u-nu-latn" : "en-US";
    let monthPickerYear = new Date().getFullYear();

    // صفوف أدوار القبض: { turn, amount, locked }
    let payoutRows = [];
    let saving = false;

    attachThousandsFormatter(monthlyInput);

    function toInt(v) {
        return parseInt(normalizeDigits(String(v || "")).replace(/[^\d]/g, ""), 10) || 0;
    }

    // ------------------------------
    // محرر أدوار القبض
    // ------------------------------
    function renderPayoutRows() {
        payoutsEl.innerHTML = payoutRows.map(function (r, i) {
            return `
            <div class="gamaya-payout-row" style="display:flex;gap:8px;align-items:flex-start;">
                <div class="gamaya-float" style="flex:1;min-width:0;">
                    <input type="tel" data-prow="turn" data-i="${i}" placeholder=" " value="${escapeHTML(String(r.turn))}" ${r.locked ? "disabled" : ""}>
                    <label>${t("gamaya_payout_turn")}</label>
                </div>
                <div class="gamaya-float" style="flex:2;min-width:0;">
                    <input type="tel" data-prow="amount" data-i="${i}" placeholder=" " value="${escapeHTML(String(r.amount))}" ${r.locked ? "disabled" : ""}>
                    <label>${t("gamaya_payout_amount")}</label>
                </div>
                <button type="button" class="goal-btn gamaya-icon-btn" data-prow-del="${i}" style="height:48px;width:44px;flex-shrink:0;" aria-label="${t("gamaya_remove_payout")}">
                    <i data-lucide="${r.locked ? "lock" : "x"}"></i>
                </button>
            </div>`;
        }).join("");

        payoutsEl.querySelectorAll('[data-prow="amount"]').forEach(function (el) {
            attachThousandsFormatter(el);
        });
        if (typeof ensureLucideIcons === "function") ensureLucideIcons(payoutsEl);
    }

    payoutsEl.addEventListener("input", function (e) {
        const el = e.target.closest("[data-prow]");
        if (!el) return;
        const row = payoutRows[Number(el.dataset.i)];
        if (!row || row.locked) return;
        row[el.dataset.prow] = el.value;
    });

    payoutsEl.addEventListener("click", async function (e) {
        const del = e.target.closest("[data-prow-del]");
        if (!del) return;
        const i = Number(del.dataset.prowDel);
        const row = payoutRows[i];
        if (!row) return;
        if (row.locked) { await customAlert(t("gamaya_payout_locked")); return; }
        payoutRows.splice(i, 1);
        renderPayoutRows();
    });

    addPayoutBtn.onclick = function () {
        // أول دور: نقترح مبلغ القبض = القسط × عدد الشهور
        let amount = "";
        if (!payoutRows.length) {
            const total = (parseAmount(monthlyInput.value) || 0) * toInt(monthsInput.value);
            if (total > 0) amount = String(total);
        }
        payoutRows.push({ turn: "", amount: amount, locked: false });
        renderPayoutRows();
    };

    // ------------------------------
    // تعبئة الحقول (جديد أو تعديل)
    // ------------------------------
    const g = editingId
        ? getGamayat().find(function (x) { return String(x.id) === String(editingId); })
        : null;

    if (editingId && !g) {
        navigateTo("gamaya");
        return;
    }

    const now = new Date();
    titleEl.textContent = t(g ? "gamaya_edit_title" : "gamaya_add_title");
    nameInput.value = g ? g.name : "";
    monthlyInput.value = g ? String(g.monthly) : "";
    monthsInput.value = g ? String(g.months) : "";
    const sYear = g ? g.startYear : now.getFullYear();
    const sMonth = g ? g.startMonth : now.getMonth() + 1;
    startInput.value = sYear + "-" + String(sMonth).padStart(2, "0");
    monthPickerYear = sYear;

    function updateStartBtn() {
        const parts = String(startInput.value || "").split("-");
        const y = parseInt(parts[0], 10) || new Date().getFullYear();
        const m = parseInt(parts[1], 10) || 1;
        if (startBtn) startBtn.textContent = new Date(y, m - 1, 1).toLocaleDateString(locale, { month: "long", year: "numeric" });
    }
    updateStartBtn();

    function renderMonthList() {
        if (!monthList) return;
        if (yearLabel) yearLabel.textContent = String(monthPickerYear);
        const cur = String(startInput.value || "").split("-");
        const curY = parseInt(cur[0], 10);
        const curM = parseInt(cur[1], 10);
        monthList.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) {
            const name = new Date(monthPickerYear, m - 1, 1).toLocaleDateString(locale, { month: "long" });
            return `<button type="button" class="gamaya-pick-item${curY === monthPickerYear && curM === m ? " selected" : ""}" data-month="${m}"><span>${escapeHTML(name)}</span><span class="gamaya-pick-dot"></span></button>`;
        }).join("");
    }
    function openMonthPicker() {
        const parts = String(startInput.value || "").split("-");
        monthPickerYear = parseInt(parts[0], 10) || new Date().getFullYear();
        renderMonthList();
        if (monthModal) monthModal.classList.add("show");
    }
    function closeMonthPicker() { if (monthModal) monthModal.classList.remove("show"); }
    if (startBtn) startBtn.onclick = openMonthPicker;
    if (yearPrevBtn) yearPrevBtn.onclick = function () { monthPickerYear -= 1; renderMonthList(); };
    if (yearNextBtn) yearNextBtn.onclick = function () { monthPickerYear += 1; renderMonthList(); };
    if (monthCancelBtn) monthCancelBtn.onclick = closeMonthPicker;
    if (monthModal) monthModal.onclick = function (e) { if (e.target === monthModal) closeMonthPicker(); };
    if (monthList) monthList.onclick = function (e) {
        const btn = e.target.closest(".gamaya-pick-item");
        if (!btn) return;
        const m = parseInt(btn.dataset.month, 10);
        startInput.value = monthPickerYear + "-" + String(m).padStart(2, "0");
        updateStartBtn();
        closeMonthPicker();
    };

    payoutRows = g
        ? (g.payouts || []).slice().sort(function (a, b) { return a.turn - b.turn; }).map(function (p) {
            return { turn: String(p.turn), amount: String(p.amount), locked: !!p.received };
        })
        : [{ turn: "", amount: "", locked: false }];
    renderPayoutRows();

    // ------------------------------
    // الحفظ
    // ------------------------------
    saveBtn.onclick = async function () {
        if (saving) return;
        saving = true;
        try {
            const name = nameInput.value.trim();
            const monthly = parseAmount(monthlyInput.value);
            const months = toInt(monthsInput.value);
            const startParts = String(startInput.value || "").split("-");
            const startYear = toInt(startParts[0]);
            const startMonth = toInt(startParts[1]);

            if (!name) { await customAlert(t("gamaya_enter_name")); nameInput.focus(); return; }
            if (!monthly || monthly <= 0) { await customAlert(t("gamaya_enter_monthly")); monthlyInput.focus(); return; }
            if (months < 1 || months > 120) { await customAlert(t("gamaya_enter_months")); monthsInput.focus(); return; }
            if (!startMonth || startMonth > 12 || startYear < 2000 || startYear > 2100) { await customAlert(t("gamaya_enter_year")); startInput.focus(); return; }

            const items = getGamayat();
            const existing = editingId
                ? items.find(function (x) { return String(x.id) === String(editingId); })
                : null;
            if (editingId && !existing) { navigateTo("gamaya"); return; }

            // الأدوار اللي اتقبضت بتفضل زي ما هي، والباقي بيتاخد من الصفوف
            const kept = existing ? (existing.payouts || []).filter(function (p) { return p.received; }) : [];
            const fresh = [];
            for (const row of payoutRows) {
                if (row.locked) continue;
                const turn = toInt(row.turn);
                const amount = parseAmount(row.amount);
                if (turn < 1 || turn > months) { await customAlert(t("gamaya_payout_turn_invalid")); return; }
                if (!amount || amount <= 0) { await customAlert(t("gamaya_payout_amount_invalid")); return; }
                fresh.push({ turn: turn, amount: amount, received: false, receivedDate: "", txIndex: turn });
            }

            const all = kept.concat(fresh);
            
            if (!all.length) { await customAlert(t("gamaya_enter_payouts")); return; }
            const payoutTotal = all.reduce(function (s, p) { return s + (Number(p.amount) || 0); }, 0);
const circleTotal = monthly * months;
if (payoutTotal !== circleTotal) {
    await customAlert(t("gamaya_payout_total_must_match")); return;
    
}
            if (all.some(function (p) { return p.turn < 1 || p.turn > months; })) {
                await customAlert(t("gamaya_payout_turn_invalid")); return;
            }
            const turns = all.map(function (p) { return p.turn; });
            if (new Set(turns).size !== turns.length) { await customAlert(t("gamaya_payout_duplicate")); return; }
            all.sort(function (a, b) { return a.turn - b.turn; });

            if (existing) {
                if (months < (Number(existing.paid) || 0)) { await customAlert(t("gamaya_months_below_paid")); monthsInput.focus(); return; }
                if (((Number(existing.paid) || 0) > 0 || (existing.payouts || []).some(function (p) { return p.received; })) && (monthly !== Number(existing.monthly) || startMonth !== Number(existing.startMonth) || startYear !== Number(existing.startYear))) {
    await customAlert(t("gamaya_locked_after_payment"));
    return;
}
                existing.name = name; existing.monthly = monthly; existing.months = months;
                existing.startMonth = startMonth; existing.startYear = startYear;
                existing.payouts = all;
                if (!saveGamayat(items)) return;
                syncGamayaTransactions(existing);
                showToast(t("gamaya_updated_toast"), "success");
            } else {
                items.push({
                    id: "gm_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
                    name: name, monthly: monthly, months: months,
                    startMonth: startMonth, startYear: startYear, paid: 0,
                    payouts: all
                });
                if (!saveGamayat(items)) return;
                showToast(t("gamaya_added_toast"), "success");
            }

            navigateTo("gamaya");
        } finally {
            saving = false;
        }
    };
}