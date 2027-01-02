// ==============================
// transfer.js
// تحويل مبلغ بين حسابين (خصم من حساب + إضافة لحساب التاني)
// ==============================
function initTransferForm(initialTab, editTransferId) {
const backBtn = document.getElementById("transferBackBtn");
const transferAmount = document.getElementById("transferAmount");
const saveTransferBtn = document.getElementById("saveTransferBtn");
const transferFromAccount = document.getElementById("transferFromAccount");
const transferToAccount = document.getElementById("transferToAccount");
const transferDescription = document.getElementById("transferDescription");
const transferDate = document.getElementById("transferDate");
const swapAccountsBtn = document.getElementById("swapAccountsBtn");

initBackButton(backBtn);

setupCommonFormPage();
const existingAccounts = getAccounts();

if (existingAccounts.length < 2 && initialTab === "transfer") {
    showNoAccountsModal(existingAccounts.length);
    
    document.getElementById("noAccountsCancelBtn").onclick = function() {
        navigateTo("home");
    };
}
const today = getTodayDateString();
transferDate.value = today;

editTransferId = editTransferId || new URLSearchParams(window.location.search).get("edit") || null; // transferId مش index

// ==============================
// منع اختيار نفس الحساب في From وTo
// ==============================

// بيقول لـ accounts.js إن الحساب المختار في الخانة التانية (From أو To)
// المفروض يبقى باهت ومش قابل للاختيار تاني في القائمة
window.getDisabledAccountId = function() {
    if (!activeAccountBox) return null;
    
    const fromBox = transferFromAccount.closest(".account-select-box");
    const toBox = transferToAccount.closest(".account-select-box");
    
    if (activeAccountBox === toBox) {
        return transferFromAccount.dataset.id || null;
    }
    
    if (activeAccountBox === fromBox) {
        return transferToAccount.dataset.id || null;
    }
    return null;
};

// ==============================
// تبديل حساب المصدر والوجهة
// ==============================

swapAccountsBtn.onclick = function () {
        const fromText = transferFromAccount.textContent.trim();
    const toText = transferToAccount.textContent.trim();
    const fromId = transferFromAccount.dataset.id;
    const toId = transferToAccount.dataset.id;
    
    transferFromAccount.textContent = toText;
    transferToAccount.textContent = fromText;
    
    if (toId) { transferFromAccount.dataset.id = toId; } else { delete transferFromAccount.dataset.id; }
    if (fromId) { transferToAccount.dataset.id = fromId; } else { delete transferToAccount.dataset.id; }
    [transferFromAccount, transferToAccount].forEach(function(el) {
        if (el.dataset.id) el.removeAttribute("data-i18n");
        else el.setAttribute("data-i18n", "select_account");
    });
        syncAccountIcon(transferFromAccount);
    syncAccountIcon(transferToAccount);
    checkTransferForm();
};
// بتحدّث أيقونة الحساب جنب الخانة حسب الـ id بتاعها
function syncAccountIcon(fieldEl) {
    const iconEl = fieldEl.closest(".account-select-box").querySelector(".account-icon");
    const acc = getAccounts().find(function (a) { return a.id === fieldEl.dataset.id; });
    iconEl.innerHTML = acc ? '<i data-lucide="' + escapeHTML(acc.icon) + '"></i>' : "💳";
    if (typeof ensureLucideIcons === "function") ensureLucideIcons();
}
// ==============================
// التحقق من الفورم
// ==============================

function getMissingField() {
    const amount = Number(transferAmount.value.replace(/,/g, ""));
    const from = transferFromAccount.textContent.trim();
    const to = transferToAccount.textContent.trim();
    const date = transferDate.value;

        if (amount <= 0) return t("field_amount");
    if (from === t("select_account")) return t("field_source_account");
    if (to === t("select_account")) return t("field_dest_account");
    if (from === to) return t("field_different_dest");
    if (date.length === 0) return t("field_date");
    return null;
}

function checkTransferForm() {
    saveTransferBtn.style.opacity = getMissingField() ? "0.5" : "1";
}

// بنضيف التحقق بتاع التحويل فوق اللي قبله (بدل ما نكتب فوقه)
const previousFieldHandler = window.onFormFieldChanged;
window.onFormFieldChanged = function() {
    checkTransferForm();
    if (typeof previousFieldHandler === "function") previousFieldHandler();
};

transferDate.addEventListener("change", checkTransferForm);

attachAmountFormatter(transferAmount, checkTransferForm);

// ==============================
// تحميل بيانات التحويل لو بنعدّل
// ==============================

function loadEditingTransfer() {
    if (!editTransferId) return;

    const transactions = loadTransactions();
    const pair = transactions.filter(t => t.transferId === editTransferId);

    const fromSide = pair.find(t => t.type === "expense");
    const toSide = pair.find(t => t.type === "income");

    if (!fromSide || !toSide) return;

    const formatted = Number(fromSide.amount).toLocaleString("en-US");
    transferAmount.value = formatted;
    resizeAmountInput(transferAmount, formatted);

            transferFromAccount.textContent = getTxAccountName(fromSide);
    transferToAccount.textContent = getTxAccountName(toSide);
    
    const fromSideId = getTxAccountId(fromSide);
    const toSideId = getTxAccountId(toSide);
    if (fromSideId) transferFromAccount.dataset.id = fromSideId;
        if (toSideId) transferToAccount.dataset.id = toSideId;
    transferFromAccount.removeAttribute("data-i18n");
    transferToAccount.removeAttribute("data-i18n");
        syncAccountIcon(transferFromAccount);
    syncAccountIcon(transferToAccount);
    transferDescription.value = fromSide.note || "";
    transferDate.value = fromSide.date;

    saveTransferBtn.textContent = "✓";
}

// ==============================
// حفظ التحويل
// ==============================

saveTransferBtn.onclick = function () {
    const missing = getMissingField();

    if (missing) {
showToast(t("missing_prefix") + missing);
        return;
    }

    const amount = parseAmount(transferAmount.value);
    const fromAccount = transferFromAccount.textContent.trim();
    const toAccount = transferToAccount.textContent.trim();
        const fromAccountId = transferFromAccount.dataset.id || getAccountIdByName(fromAccount);
    const toAccountId = transferToAccount.dataset.id || getAccountIdByName(toAccount);
    const note = transferDescription.value.trim();
    const date = transferDate.value;
        const oldTransferEntry = editTransferId ?
        loadTransactions().find(function(tx) { return tx.transferId === editTransferId; }) :
        null;
    const time = (oldTransferEntry && oldTransferEntry.time) || getCurrentTimeString();

    let transactions = loadTransactions();

    const transferId = editTransferId || generateTransactionId("tr");

    // لو بنعدّل تحويل قديم، نشيل النسختين القدام الأول
    if (editTransferId) {
        transactions = transactions.filter(t => t.transferId !== editTransferId);
    }

// التحقق من كفاية رصيد حساب المصدر
const sourceAccount = getAccounts().find(function(account) {
    return account.id === fromAccountId;
});

if (!sourceAccount || calculateAccountBalance(sourceAccount, transactions) < amount) {
    showToast(t("insufficient_transfer_balance"));
    return;
}

    const fromEntry = {
        id: generateTransactionId("tx"),
        amount,
        account: fromAccount,
        description: "Transfer → " + toAccount + (note ? " • " + note : ""),
        note,
        category: "Transfer",
        categoryIcon: "repeat",
        type: "expense",
        date,
        time,
        isTransfer: true,
              transferId,
        transferTo: toAccount,
                        accountId: fromAccountId,
                transferToId: toAccountId
    };

    const toEntry = {
        id: generateTransactionId("tx"),
        amount,
        account: toAccount,
        description: "Transfer ← " + fromAccount + (note ? " • " + note : ""),
        note,
        category: "Transfer",
        categoryIcon: "repeat",
        type: "income",
        date,
        time,
        isTransfer: true,
               transferId,
        transferFrom: fromAccount,
                        accountId: toAccountId,
                transferFromId: fromAccountId
    };

    transactions.push(fromEntry, toEntry);

if (!saveTransactions(transactions)) return;
navigateTo("home");
};

renderAccounts();
loadEditingTransfer();
checkTransferForm();
}