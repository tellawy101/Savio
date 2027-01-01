// Savio logic tests (Node, no browser). Run: npm test
// Covers the calculations the audit flagged: balances, budget alerts
// (incl. sub-categories), debt-payment failure, gamaya totals.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const WWW = path.join(__dirname, "..", "www", "js");
function makeStore() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    clear: () => m.clear(),
    keys: () => [...m.keys()],
  };
}
const store = makeStore();
const sandbox = {
  console, Date, Math, JSON, Number, String, Array, Object, Set, Map,
  localStorage: store,
  window: {},
  document: { createElement: () => ({ style: {}, appendChild() {} }), head: { appendChild() {} }, body: {} },
  showToast: () => {},
  t: (k) => k,
};
sandbox.window = sandbox;
vm.createContext(sandbox);
function load(rel) {
  vm.runInContext(fs.readFileSync(path.join(WWW, rel), "utf8"), sandbox, { filename: rel });
}
load("storage.js");
load("storage/transactions.js");
load("storage/lookup.js");
load("transactionCommon.js");
load("storage/accounts.js");
load("storage/categories.js");
load("storage/budgets.js");
load("storage/debts.js");
load("storage/gamaya.js");
load("recurring.js");

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log("ok - " + name); }
  else { fail++; console.log("FAIL - " + name); }
}
function set(key, value) { store.setItem(key, JSON.stringify(value)); if (sandbox.invalidateTransactionsCache) sandbox.invalidateTransactionsCache(); }

// 1. Account balance: income - expense, transfers are expense+income pairs
check("balance adds income and subtracts expense", (() => {
  const acc = { id: "a1", balance: 100 };
  const txs = [
    { id: "t1", type: "income", amount: 500, accountId: "a1" },
    { id: "t2", type: "expense", amount: 200, accountId: "a1" },
    { id: "t3", type: "expense", amount: 999, accountId: "other" },
  ];
  return sandbox.calculateAccountBalance(acc, txs) === 400;
})());

// 2. Category budget alert counts sub-categories (audit 2.2)
check("budget alert counts sub-category spending", (() => {
  const now = new Date();
  const ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  set("categories", [
    { id: "food", name: "Food", type: "expense" },
    { id: "rest", name: "Restaurants", type: "expense", parentId: "food" },
  ]);
  set("savioCategoryBudgets", { food: 1000 });
  set("transactions", [{ id: "t1", type: "expense", amount: 900, categoryId: "rest", date: ym + "-05" }]);
  // 900 stored + 200 new = 1100 > 1000 -> "over"
  return sandbox.getBudgetAlertType("food", 200, ym + "-10") === "over";
})());

// 3. Monthly budget alert at 80%
check("monthly budget alert fires at 80%", (() => {
  const now = new Date();
  const ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  store.setItem("savioBudget", "1000"); if (sandbox.invalidateTransactionsCache) sandbox.invalidateTransactionsCache();
  set("transactions", [{ id: "t1", type: "expense", amount: 700, date: ym + "-05" }]);
  return sandbox.getMonthlyBudgetAlertType(100, ym + "-10") === "near";
})());

// 4. updateDebtPayment returns false when the payment does not exist (audit 2.9)
check("updateDebtPayment returns false for missing payment", (() => {
  set("debts", [{ id: "d1", type: "payable", amount: 1000, paid: 100, remaining: 900, payments: [{ id: "p1", amount: 100 }] }]);
  return sandbox.updateDebtPayment("no-such-payment", 50, "Cash", "a1", "2026-01-01") === false;
})());

// 5. Gamaya payout total
check("gamaya payout total sums turns", (() => {
  const g = { monthly: 1000, months: 3, payouts: [{ turn: 1, amount: 3000 }, { turn: 2, amount: 3000 }] };
  return sandbox.gamayaPayoutAmount(g) === 6000;
})());

// 6. Gamaya month date rolls over the year correctly
check("gamaya month date rolls over year", (() => {
  const d = sandbox.gamayaMonthDate({ startYear: 2026, startMonth: 12 }, 1);
  return d.getFullYear() === 2027 && d.getMonth() === 0;
})());

// 7. save* helpers return their result (audit 1.2)
check("saveAccounts returns true on success", (() => sandbox.saveAccounts([{ id: "a1", name: "Cash", balance: 0 }]) === true)());
check("saveDebts returns true on success", (() => sandbox.saveDebts([]) === true)());

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);