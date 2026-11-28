// ==============================================================
// screens/gamayaPage.js
// صفحة "جمعياتي"
// القسط بينقص الرصيد، والاستلام بيزوّده، من غير ما الإحصائيات تتأثر
// ==============================================================

function initGamayaPage() {
    const addBtn = document.getElementById("addGamayaBtn");
    const listEl = document.getElementById("gamayaList");
    const modal = document.getElementById("gamayaModal");
    const titleEl = document.getElementById("gamayaModalTitle");
    const nameInput = document.getElementById("gamayaName");
    const pickModal = document.getElementById("gamayaAccountModal");
    const pickTitle = document.getElementById("gamayaPickTitle");
    const pickSel = document.getElementById("gamayaPickAccount");
    const pickConfirm = document.getElementById("confirmGamayaAccountBtn");
    const pickCancel = document.getElementById("cancelGamayaAccountBtn");
    const monthlyInput = document.getElementById("gamayaMonthly");
    const monthsInput = document.getElementById("gamayaMonths");
    const turnInput = document.getElementById("gamayaTurn");
    const startMonthSel = document.getElementById("gamayaStartMonth");
    const startYearInput = document.getElementById("gamayaStartYear");
    const cancelBtn = document.getElementById("cancelGamayaBtn");
    const saveBtn = document.getElementById("saveGamayaBtn");

    const locale = getLanguage() === "ar" ? "ar-EG" : "en-US";
    let editingId = null;

    attachThousandsFormatter(monthlyInput);

    startMonthSel.innerHTML = Array.from({ length: 12 }, function (_, i) {
        const name = new Date(2000, i, 1).toLocaleDateString(locale, { month: "long" });
        return `<option value="${i + 1}">${name}</option>`;
    }).join("");

    function toInt(v) {
        return parseInt(normalizeDigits(String(v || "")).replace(/[^\d]/g, ""), 10) || 0;
    }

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
        const dateText = function(d) {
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
                    <strong class="gamaya-sum-value">${totals.nextInstallment ? dateText(totals.nextInstallment.date) : "—"}</strong>
                </div>
                <div class="gamaya-sum-item">
                    <span class="gamaya-sum-label">${t("gamaya_sum_next_payout")}</span>
                    <strong class="gamaya-sum-value">${totals.nextPayout ? dateText(totals.nextPayout.date) : "—"}</strong>
                </div>
            </div>` : "";
        }
        if (!items.length) {
            listEl.innerHTML = `
            <div class="empty-stat">
                <i data-lucide="users"></i>
                <span>${t("gamaya_empty")}</span>
            </div>`;
            if (window.lucide) lucide.createIcons({ root: listEl });
            return;
        }

        const now = new Date();
        const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        listEl.innerHTML = items.map(function (g, index) {
            const months = Number(g.months) || 0;
            const paid = Math.min(months, Number(g.paid) || 0);
            const monthly = Number(g.monthly) || 0;
            const left = months - paid;
            const done = months > 0 && paid >= months;
            const percent = months > 0 ? Math.round((paid / months) * 100) : 0;
            const payoutDate = gamayaMonthDate(g, Number(g.myTurn) - 1);
            const payoutPassed = payoutDate <= thisMonth;
            const status = done ? "done" : gamayaStatus(g);
            const totalValue = months * monthly;
            const payoutRow = g.received
                ? `<span>${t("gamaya_received_on")}</span>
                   <span>${formatDisplayDate(g.receivedDate)} · ${formatCurrency(gamayaPayoutAmount(g))}</span>`
                : `<span>${t(payoutPassed ? "gamaya_payout_past" : "gamaya_payout_future")}</span>
                   <span>${monthYearText(g, Number(g.myTurn) - 1)} · ${formatCurrency(gamayaPayoutAmount(g))}</span>`;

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
                    <div <div class="gamaya-row ${status === "late" ? "gamaya-row-late" : ""}">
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
                        <span>${t("gamaya_my_turn")}</span>
                        <span>${g.myTurn} ${t("gamaya_of")} ${months}</span>
                    </div>
                    ${g.received ? "" : `
                    <div class="gamaya-row">
                        <span>${t("gamaya_expected_payout")}</span>
                        <span>${formatCurrency(gamayaPayoutAmount(g))}</span>
                    </div>`}
                    <div class="gamaya-row">${payoutRow}</div>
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
                    ${g.received
                        ? `<button class="goal-btn gamaya-receive-btn" data-gact="unreceive" data-id="${g.id}">
                               <i data-lucide="undo-2"></i><span>${t("gamaya_unreceive")}</span>
                           </button>`
                        : `<button class="goal-btn gamaya-receive-btn" data-gact="receive" data-id="${g.id}">
                               <i data-lucide="banknote"></i><span>${t("gamaya_receive")}</span>
                           </button>`}
                </div>
            </div>`;
        }).join("");

        if (window.lucide) lucide.createIcons({ root: listEl });
    }

    render();

    // ------------------------------
    // MODAL (إضافة / تعديل)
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
            pickTitle.textContent = t("gamaya_pick_account") + " · " + formatCurrency(amount);
            pickSel.innerHTML = accounts.map(function (a) {
                return `<option value="${escapeHTML(a.id)}">${escapeHTML(a.name)}</option>`;
            }).join("");
            const last = g.lastAccountId;
            pickSel.value = accounts.some(function (a) { return a.id === last; }) ? last : accounts[0].id;

            let finished = false;
            function finish(value) {
                if (finished) return;
                finished = true;
                pickModal.classList.remove("show");
                resolve(value);
            }
            pickConfirm.onclick = function () { finish(pickSel.value); };
            pickCancel.onclick = function () { finish(null); };
            pickModal.onclick = function (e) { if (e.target === pickModal) finish(null); };
            pickModal.classList.add("show");
        });
    }

    async function openModal(g) {
        editingId = g ? g.id : null;
        titleEl.textContent = t(g ? "gamaya_edit_title" : "gamaya_add_title");
        const now = new Date();
        nameInput.value = g ? g.name : "";
        monthlyInput.value = g ? String(g.monthly) : "";
        monthsInput.value = g ? String(g.months) : "";
        turnInput.value = g ? String(g.myTurn) : "";
        startMonthSel.value = String(g ? g.startMonth : now.getMonth() + 1);
        startYearInput.value = String(g ? g.startYear : now.getFullYear());
        modal.classList.add("show");
    }

    addBtn.onclick = function () { openModal(null); };
    cancelBtn.onclick = function () { modal.classList.remove("show"); };
    closeModalOnBackdropClick(modal);

    saveBtn.onclick = async function () {
        const name = nameInput.value.trim();
        const monthly = parseAmount(monthlyInput.value);
        const months = toInt(monthsInput.value);
        const myTurn = toInt(turnInput.value);
        const startMonth = toInt(startMonthSel.value);
        const startYear = toInt(startYearInput.value);

        if (!name) { await customAlert(t("gamaya_enter_name")); nameInput.focus(); return; }
        if (!monthly || monthly <= 0) { await customAlert(t("gamaya_enter_monthly")); monthlyInput.focus(); return; }
        if (months < 1 || months > 120) { await customAlert(t("gamaya_enter_months")); monthsInput.focus(); return; }
        if (myTurn < 1 || myTurn > months) { await customAlert(t("gamaya_enter_turn")); turnInput.focus(); return; }
        if (startYear < 2000 || startYear > 2100) { await customAlert(t("gamaya_enter_year")); startYearInput.focus(); return; }

        const items = getGamayat();

        if (editingId !== null) {
            const g = items.find(function (x) { return String(x.id) === String(editingId); });
            if (!g) { modal.classList.remove("show"); return; }
            if (months < (Number(g.paid) || 0)) { await customAlert(t("gamaya_months_below_paid")); monthsInput.focus(); return; }
            g.name = name; g.monthly = monthly; g.months = months;
            g.myTurn = myTurn; g.startMonth = startMonth; g.startYear = startYear;
            if (!saveGamayat(items)) return;
            syncGamayaTransactions(g);
            showToast(t("gamaya_updated_toast"), "success");
        } else {
            items.push({
                id: "gm_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
                name: name, monthly: monthly, months: months, myTurn: myTurn,
                startMonth: startMonth, startYear: startYear, paid: 0, received: false
            });
            if (!saveGamayat(items)) return;
            showToast(t("gamaya_added_toast"), "success");
        }

        modal.classList.remove("show");
        render();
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

        if (act === "edit") { openModal(g); return; }

        if (act === "pay") {
            const paid = Number(g.paid) || 0;
            if (paid >= Number(g.months)) return;
            const next = paid + 1;
            const accountId = await pickAccount(g, Number(g.monthly));
            if (!accountId) return;
            if (!addGamayaTransaction(g, "installment", Number(g.monthly), next, accountId)) return;
            g.paid = next;
            g.lastAccountId = accountId;
            if (!saveGamayat(items)) { removeGamayaTransaction(g.id, "installment", next); return; }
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
            if (!removeGamayaTransaction(target.id, "installment", Number(target.paid))) return;
            target.paid = Number(target.paid) - 1;
            if (!saveGamayat(fresh)) return;
            render();
            showToast(t("gamaya_undo_toast"), "success");
            return;
        }

        if (act === "receive") {
            const accountId = await pickAccount(g, gamayaPayoutAmount(g));
            if (!accountId) return;
            if (!addGamayaTransaction(g, "payout", gamayaPayoutAmount(g), 0, accountId)) return;
            g.received = true;
            g.lastAccountId = accountId;
            g.receivedDate = getTodayDateString();
            if (!saveGamayat(items)) { removeGamayaTransaction(g.id, "payout", 0); return; }
            render();
            showToast(t("gamaya_received_toast"), "success");
            return;
        }

        if (act === "unreceive") {
            const ok = await customConfirm(t("gamaya_unreceive_confirm"));
            if (!ok) return;
            if (!removeGamayaTransaction(g.id, "payout", 0)) return;
            g.received = false;
            g.receivedDate = "";
            if (!saveGamayat(items)) return;
            render();
            showToast(t("gamaya_unreceived_toast"), "success");
            return;
        }

        if (act === "delete") {
            const ok = await customConfirm(t("gamaya_delete_confirm"), { danger: true });
            if (!ok) return;
            if (!removeAllGamayaTransactions(g.id)) return;
            const rest = getGamayat().filter(function (x) { return String(x.id) !== String(g.id); });
            if (!saveGamayat(rest)) return;
            render();
            showToast(t("gamaya_deleted_toast"), "success");
        }
    };
}
