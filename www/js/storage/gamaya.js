// ==============================
// storage/gamaya.js
// تخزين الجمعيات وحساباتها + معاملات الرصيد بتاعتها
// ==============================
const GAMAYA_KEY = "savioGamaya";

function getGamayat() {
    return safeParse(GAMAYA_KEY, []);
}

function saveGamayat(items) {
    return safeSetItem(GAMAYA_KEY, JSON.stringify(items));
}

// أول يوم في الشهر رقم offset بعد شهر البداية (0 = شهر البداية)
function gamayaMonthDate(g, offset) {
    return new Date(Number(g.startYear), Number(g.startMonth) - 1 + offset, 1);
}

// اللي هتقبضه = القسط × عدد الشهور
function gamayaPayoutAmount(g) {
    return (Number(g.monthly) || 0) * (Number(g.months) || 0);
}

// ------------------------------
// معاملات الجمعية: بتحرّك الرصيد بس (isGamaya)
// والإحصائيات بتتجاهلها زي التحويلات
// kind: "installment" (مصروف) | "payout" (دخل)
// ------------------------------
function getGamayaAccountName(accountId) {
    const acc = getAccounts().find(function (a) { return a.id === accountId; });
    return acc ? acc.name : "";
}

// الحساب بيتحدد وقت الدفع أو الاستلام، مش وقت إنشاء الجمعية
function addGamayaTransaction(g, kind, amount, index, accountId) {
    const txs = loadTransactions();
    txs.push({
        id: generateTransactionId("tx"),
        type: kind === "payout" ? "income" : "expense",
        amount: amount,
        account: getGamayaAccountName(accountId),
        accountId: accountId,
        category: "Gamaya",
        categoryIcon: "users",
        description: g.name,
        note: "",
        date: getTodayDateString(),
        time: getCurrentTimeString(),
        isGamaya: true,
        gamayaId: g.id,
        gamayaKind: kind,
        gamayaIndex: index || 0
    });
    return saveTransactions(txs);
}

function removeGamayaTransaction(gamayaId, kind, index) {
    const txs = loadTransactions();
    const i = txs.findIndex(function (tx) {
        return tx.isGamaya && tx.gamayaId === gamayaId && tx.gamayaKind === kind &&
            (kind === "payout" || tx.gamayaIndex === index);
    });
    if (i === -1) return true;
    txs.splice(i, 1);
    return saveTransactions(txs);
}

// لما الاسم يتغيّر في الجمعية، نحدّث معاملاتها القديمة
function syncGamayaTransactions(g) {
    const txs = loadTransactions();
    let changed = false;
    txs.forEach(function (tx) {
        if (!tx.isGamaya || tx.gamayaId !== g.id) return;
        tx.description = g.name;
        changed = true;
    });
    return changed ? saveTransactions(txs) : true;
}

// لما الجمعية تتحذف، نمسح كل معاملاتها (والرصيد يرجع زي ما كان)
function removeAllGamayaTransactions(gamayaId) {
    const txs = loadTransactions();
    const rest = txs.filter(function (tx) { return !(tx.isGamaya && tx.gamayaId === gamayaId); });
    if (rest.length === txs.length) return true;
    return saveTransactions(rest);
}
// حالة الجمعية: done (مكتملة) | late (متأخرة) | active (نشطة)
function gamayaStatus(g) {
    const months = Number(g.months) || 0;
    const paid = Number(g.paid) || 0;
    if (months > 0 && paid >= months) return "done";
    const now = new Date();
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return gamayaMonthDate(g, paid) < thisMonth ? "late" : "active";
}

// ملخص كل الجمعيات للوحة أعلى الصفحة
function gamayaTotals() {
    const sum = { active: 0, remaining: 0, paid: 0, received: 0, nextInstallment: null, nextPayout: null };
    getGamayat().forEach(function (g) {
        const months = Number(g.months) || 0;
        const monthly = Number(g.monthly) || 0;
        const paid = Math.min(months, Number(g.paid) || 0);

        if (gamayaStatus(g) !== "done") {
            sum.active++;
            const due = gamayaMonthDate(g, paid);
            if (!sum.nextInstallment || due < sum.nextInstallment.date) {
                sum.nextInstallment = { date: due, amount: monthly };
            }
        }

        sum.remaining += (months - paid) * monthly;
        sum.paid += paid * monthly;

        if (g.received) {
            sum.received += gamayaPayoutAmount(g);
        } else {
            const when = gamayaMonthDate(g, Number(g.myTurn) - 1);
            if (!sum.nextPayout || when < sum.nextPayout.date) {
                sum.nextPayout = { date: when, amount: gamayaPayoutAmount(g) };
            }
        }
    });
    return sum;
}