// ==============================================================
// statisticsLogic.js
// كل الحسابات الخاصة بصفحة الإحصائيات (منطق بيزنس بحت، بدون DOM)
// ==============================================================

function getWeekStart(date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const day = start.getDay();
    const daysFromSaturday = day === 6 ? 0 : day + 1;
    start.setDate(start.getDate() - daysFromSaturday);
    return start;
}
function calculateSummary(transactions) {
    let income = 0;
    let expense = 0;

    transactions.forEach((transaction) => {
        if (transaction.isTransfer === true || transaction.isGamaya === true || transaction.debtId) return;
        const amount = Number(transaction.amount) || 0;
        if (transaction.type === "income") income += amount;
        if (transaction.type === "expense") expense += amount;
    });

    return { income, expense, balance: income - expense };
}

function calculateCategoryBreakdown(transactions) {
    const categories = {};
    const catNameById = {};
    const catParentById = {};
    getCategories().forEach(function (c) {
        catNameById[c.id] = c.name;
        if (c.parentId) catParentById[c.id] = c.parentId;
    });
    transactions.forEach((transaction) => {
        if (
    transaction.type !== "expense" ||
    transaction.isTransfer === true ||
    transaction.isGamaya === true || transaction.debtId
) return;
                const mainId = transaction.categoryId && (catParentById[transaction.categoryId] || transaction.categoryId);
        const knownName = mainId && catNameById[mainId];
        const legacyName = transaction.category === "Debt Payment" ? t("debts_category_payment") : transaction.category;
        const name = knownName || legacyName || t("stats_category_other");
        const key = knownName ? "id:" + mainId : "name:" + name;
        const amount = Number(transaction.amount) || 0;
        if (!categories[key]) categories[key] = { name, amount: 0, id: knownName ? mainId : null };
        categories[key].amount += amount;
    });

    const entries = Object.values(categories).sort((a, b) => b.amount - a.amount);
    if (!entries.length) return [];

    const maxAmount = entries[0].amount;
    const totalAmount = entries.reduce((sum, entry) => sum + entry.amount, 0);

    // نسب صحيحة مجموعها 100 بالضبط
    const rawShares = entries.map((entry) => (totalAmount > 0 ? (entry.amount / totalAmount) * 100 : 0));
    const shares = rawShares.map((value) => Math.floor(value));
    let remaining = totalAmount > 0 ? 100 - shares.reduce((sum, value) => sum + value, 0) : 0;
    rawShares
        .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
        .sort((a, b) => b.fraction - a.fraction)
        .forEach((item) => {
            if (remaining > 0) {
                shares[item.index]++;
                remaining--;
            }
        });

    return entries.map((entry, index) => ({
        id: entry.id,
        category: entry.name,
        amount: entry.amount,
        percentage: maxAmount > 0 ? (entry.amount / maxAmount) * 100 : 0,
        share: shares[index]
    }));
}

function calculateSubBreakdown(transactions, mainId) {
    const names = {};
    names[mainId] = t("stats_sub_general");
    getSubCategories(mainId).forEach(function (s) { names[s.id] = s.name; });
    const totals = {};
    transactions.forEach(function (tx) {
        if (
    tx.type !== "expense" ||
    tx.isTransfer === true ||
    tx.isGamaya === true || tx.debtId
) return;
        if (!(tx.categoryId in names)) return;
        totals[tx.categoryId] = (totals[tx.categoryId] || 0) + (Number(tx.amount) || 0);
    });
    return Object.keys(totals).map(function (id) {
        return { id: id, name: names[id], amount: totals[id] };
    }).sort(function (a, b) { return b.amount - a.amount; });
}

function calculateAccountBreakdown(transactions) {
    const accounts = {};
    const accNameById = {};
    getAccounts().forEach(function (a) {
        accNameById[a.id] = a.name;
    });

    transactions.forEach((transaction) => {
        if (transaction.isTransfer === true || transaction.isGamaya === true || transaction.debtId) return;
        const knownName = transaction.accountId && accNameById[transaction.accountId];
        const name = knownName || transaction.account || t("stats_account_unknown");
        const key = knownName ? "id:" + transaction.accountId : "name:" + name;
        const amount = Number(transaction.amount) || 0;

        if (!accounts[key]) accounts[key] = { name, income: 0, expense: 0 };

        if (transaction.type === "income") accounts[key].income += amount;
        if (transaction.type === "expense") accounts[key].expense += amount;
    });

    return Object.values(accounts)
        .map((data) => ({
            account: data.name,
            income: data.income,
            expense: data.expense,
            net: data.income - data.expense
        }))
        .sort((a, b) => Math.abs(b.net) - Math.abs(a.net));
}

function groupTransactionsForChart(transactions, currentPeriod, getTransactionDate, locale) {
    const grouped = {};
    const formatOptions =
        currentPeriod === "year"
            ? { month: "short" }
            : currentPeriod === "all"
              ? { month: "short", year: "numeric" }
              : { month: "short", day: "numeric" };
    const formatter = new Intl.DateTimeFormat(locale, formatOptions);
    transactions.forEach((transaction) => {
        if (
    transaction.isTransfer === true ||
    transaction.isGamaya === true || transaction.debtId ||
    !transaction.date
) return;
        const date = getTransactionDate(transaction);
        if (!date) return;

        const key = formatter.format(date);
        if (!grouped[key]) grouped[key] = { income: 0, expense: 0, date };

        const amount = Number(transaction.amount) || 0;
        if (transaction.type === "income") grouped[key].income += amount;
        if (transaction.type === "expense") grouped[key].expense += amount;
    });
    if (Object.keys(grouped).length) {
        const now = new Date();
        let cursor = null;
        let endDate = null;
        let stepDays = true;
        if (currentPeriod === "week") {
            cursor = getWeekStart(now);
            endDate = new Date(cursor);
            endDate.setDate(cursor.getDate() + 6);
        } else if (currentPeriod === "month") {
            cursor = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        } else if (currentPeriod === "year") {
            cursor = new Date(now.getFullYear(), 0, 1);
            endDate = new Date(now.getFullYear(), 11, 1);
            stepDays = false;
        }
        while (cursor && cursor <= endDate) {
            const key = formatter.format(cursor);
            if (!grouped[key]) grouped[key] = { income: 0, expense: 0, date: new Date(cursor) };
            if (stepDays) cursor.setDate(cursor.getDate() + 1);
            else cursor.setMonth(cursor.getMonth() + 1);
        }
    }
    const entries = Object.entries(grouped).sort((a, b) => a[1].date - b[1].date);

    return {
        labels: entries.map((entry) => entry[0]),
        incomeData: entries.map((entry) => entry[1].income),
        expenseData: entries.map((entry) => entry[1].expense)
    };
}
function calculateDailyAverage(transactions, currentPeriod) {
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    const pastTransactions = transactions.filter((transaction) => {
    if (transaction.isTransfer === true || transaction.isGamaya === true || transaction.debtId) return false;
    if (!transaction.date) return true;
    
    const parts = String(transaction.date).split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return true;
    
    return new Date(parts[0], parts[1] - 1, parts[2]) <= todayEnd;
});
    const { expense } = calculateSummary(pastTransactions);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let start = new Date(today);

    if (currentPeriod === "week") {
        start = getWeekStart(today);
    } else if (currentPeriod === "month") {
        start = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (currentPeriod === "year") {
        start = new Date(today.getFullYear(), 0, 1);
    } else {
        transactions.forEach((transaction) => {
            if (
    transaction.isTransfer === true ||
    transaction.isGamaya === true || transaction.debtId ||
    !transaction.date
) return;
            const parts = String(transaction.date).split("-").map(Number);
            if (parts.length !== 3 || parts.some(Number.isNaN)) return;
            const date = new Date(parts[0], parts[1] - 1, parts[2]);
            if (date < start) start = date;
        });
    }

    const days = Math.max(1, Math.round((today - start) / 86400000) + 1);

    return expense / days;
}
// ==============================================================
// منطق التواريخ والفلترة (اتنقل من statisticsPage.js)
// ==============================================================

// مدخلات: معاملة ← مخرجات: تاريخها كـ Date، أو null لو التاريخ ناقص أو غلط
function getTransactionDate(transaction) {
    if (!transaction.date) {
        return null;
    }

    const parts = String(transaction.date).split("-").map(Number);
    const date = parts.length === 3 && !parts.some(Number.isNaN) ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date(transaction.date);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date;
}

// مدخلات: المعاملات + الفترة (week أو month أو year أو all)
// مخرجات: المعاملات اللي تاريخها داخل الفترة دي بس
function filterTransactionsByPeriod(transactions, period) {
    if (period === "all") {
        return transactions.filter((transaction) => getTransactionDate(transaction));
    }

    const now = new Date();
const hrFrom = window.homeRange && window.homeRange.from;
const hrDate = hrFrom ? new Date(hrFrom) : null;
const monthAnchor = (hrDate && hrDate.getFullYear() > 1970) ? hrDate : now;

    return transactions.filter((transaction) => {
        const date = getTransactionDate(transaction);

        if (!date) {
            return false;
        }

        if (period === "week") {
            // الأسبوع يبدأ من السبت
            const start = getWeekStart(now);
            const end = new Date(start);
            end.setDate(start.getDate() + 7);
            return date >= start && date < end;
        }

        if (period === "month") {
            return date.getFullYear() === monthAnchor.getFullYear() && date.getMonth() === monthAnchor.getMonth();
        }

        if (period === "year") {
            return date.getFullYear() === now.getFullYear();
        }

        return true;
    });
}

// مخرجات: أكتر حساب نشاطًا { account, share } أو null لو مفيش بيانات
function calculateTopAccount(transactions) {
    const activity = calculateAccountBreakdown(transactions)
        .map((item) => ({
            account: item.account,
            volume: item.income + item.expense
        }))
        .sort((a, b) => b.volume - a.volume);

    const totalVolume = activity.reduce((sum, item) => sum + item.volume, 0);
    const top = activity[0];

    if (!top || totalVolume <= 0) {
        return null;
    }

    return {
        account: top.account,
        share: Math.round((top.volume / totalVolume) * 100)
    };
}

// مخرجات: ملخص الشهر الحالي والشهر اللي قبله { current, previous }
function calculateMonthComparison(transactions) {
    const now = new Date();
    const thisYear = now.getFullYear();
    const thisMonth = now.getMonth();
    const lastDate = new Date(thisYear, thisMonth - 1, 1);

    function inMonth(transaction, year, month) {
        const date = getTransactionDate(transaction);
        return date && date.getFullYear() === year && date.getMonth() === month;
    }

    return {
        current: calculateSummary(transactions.filter((item) => inMonth(item, thisYear, thisMonth))),
        previous: calculateSummary(transactions.filter((item) => inMonth(item, lastDate.getFullYear(), lastDate.getMonth())))
    };
}