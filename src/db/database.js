import { addMonths, toISODate, daysInMonth } from '../utils/format';

const STORAGE_KEY = 'expense-tracker-web-v1';

const DEFAULT_CATEGORIES = [
  ['Salary', 'income', 'cash-outline', '#12B886'], ['Freelance', 'income', 'laptop-outline', '#0FBE8F'],
  ['Business', 'income', 'briefcase-outline', '#38E8C6'], ['Gifts', 'income', 'gift-outline', '#2DE0A8'],
  ['Investments', 'income', 'trending-up-outline', '#20C997'], ['Interest', 'income', 'stats-chart-outline', '#0CA678'],
  ['Rental Income', 'income', 'key-outline', '#37B24D'], ['Bonus', 'income', 'trophy-outline', '#F4A62A'],
  ['Refund', 'income', 'return-down-back-outline', '#66D9E8'], ['Other Income', 'income', 'add-circle-outline', '#63E6BE'],
  ['Food & Dining', 'expense', 'fast-food-outline', '#FF5C7C'], ['Groceries', 'expense', 'basket-outline', '#FF8A5C'],
  ['Coffee & Snacks', 'expense', 'cafe-outline', '#E8590C'], ['Transport', 'expense', 'car-outline', '#FD7E14'],
  ['Fuel', 'expense', 'speedometer-outline', '#F76707'], ['Bills & Utilities', 'expense', 'receipt-outline', '#9B59B6'],
  ['Rent', 'expense', 'home-outline', '#8E44AD'], ['Shopping', 'expense', 'cart-outline', '#FF5CAA'],
  ['Clothing', 'expense', 'shirt-outline', '#F06595'], ['Entertainment', 'expense', 'film-outline', '#3D9DFF'],
  ['Games & Hobbies', 'expense', 'game-controller-outline', '#5C7CFF'], ['Health & Medical', 'expense', 'medkit-outline', '#FF6B6B'],
  ['Fitness', 'expense', 'fitness-outline', '#FA5252'], ['Education', 'expense', 'school-outline', '#4C6EF5'],
  ['Travel', 'expense', 'airplane-outline', '#22B8CF'], ['Pets', 'expense', 'paw-outline', '#D9480F'],
  ['Subscriptions', 'expense', 'wifi-outline', '#845EF7'], ['Phone & Internet', 'expense', 'phone-portrait-outline', '#7048E8'],
  ['Insurance', 'expense', 'shield-checkmark-outline', '#5F3DC4'], ['Taxes', 'expense', 'document-text-outline', '#495057'],
  ['Gifts & Donations', 'expense', 'heart-outline', '#E64980'], ['Kids & Family', 'expense', 'people-outline', '#FCC419'],
  ['Beauty & Self-care', 'expense', 'sparkles-outline', '#F783AC'], ['Home & Furniture', 'expense', 'bed-outline', '#BE4BDB'],
  ['Repairs & Maintenance', 'expense', 'construct-outline', '#868E96'], ['Bank Fees', 'expense', 'card-outline', '#495057'],
  ['Debt & Loans', 'expense', 'trending-down-outline', '#C92A2A'], ['Other Expense', 'expense', 'ellipsis-horizontal-circle-outline', '#ADB5BD'],
];

// One-time seeded category that is excluded from budgets by default.
const FAMILY_CATEGORY = { name: 'Family Support', type: 'expense', icon: 'people-outline', color: '#B45CFC' };

const makeFreshStore = () => ({
  version: 1,
  accounts: [], categories: [], transactions: [], budgets: [], settings: [],
  subscriptions: [], subscriptionPayments: [], loans: [],
  nextIds: { accounts: 1, categories: 1, transactions: 1, budgets: 1, subscriptions: 1, subscriptionPayments: 1, loans: 1 },
});

let store;
let initPromise;

const clone = (value) => JSON.parse(JSON.stringify(value));
const today = () => toISODate(new Date()); // local date, not UTC
const now = () => new Date().toISOString();
const monthOf = (date) => String(date || '').slice(0, 7);
const pad2 = (n) => String(n).padStart(2, '0');

function ensureBrowser() {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('This app needs a browser with localStorage enabled.');
  }
}

function persist() {
  ensureBrowser();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function allocate(table) {
  const id = store.nextIds[table]++;
  return id;
}

function seed() {
  if (store.categories.length === 0) {
    store.categories = DEFAULT_CATEGORIES.map(([name, type, icon, color]) => ({
      id: allocate('categories'), name, type, icon, color, exclude_from_budget: false, created_at: now(),
    }));
  }
  if (store.accounts.length === 0) {
    store.accounts.push({ id: allocate('accounts'), name: 'Cash', starting_balance: 0, created_at: now() });
  }
  if (store.settings.length === 0) {
    store.settings = [
      { key: 'currency', value: '$' },
      { key: 'decimals', value: '2' },
      { key: 'darkMode', value: '1' },
    ];
  }
  // One-time migration: add a "Family Support" category that is not counted in budgets.
  // The flag means it is only ever added once, so deleting it later sticks.
  if (!store.settings.some((s) => s.key === 'familyCategorySeeded')) {
    const exists = store.categories.some((c) => c.type === 'expense' && String(c.name).trim().toLowerCase() === 'family support');
    if (!exists) {
      store.categories.push({ id: allocate('categories'), ...FAMILY_CATEGORY, exclude_from_budget: true, created_at: now() });
    }
    store.settings.push({ key: 'familyCategorySeeded', value: '1' });
  }
  persist();
}

export async function getDb() {
  await initDatabase();
  return store;
}

export async function initDatabase() {
  ensureBrowser();
  if (!initPromise) {
    initPromise = Promise.resolve().then(() => {
      const raw = localStorage.getItem(STORAGE_KEY);
      try { store = raw ? JSON.parse(raw) : makeFreshStore(); } catch { store = makeFreshStore(); }
      if (!store || store.version !== 1) store = makeFreshStore();
      store.nextIds = store.nextIds || makeFreshStore().nextIds;
      for (const table of Object.keys(store.nextIds)) {
        const maxId = Math.max(0, ...(store[table] || []).map((r) => Number(r.id) || 0));
        store.nextIds[table] = Math.max(Number(store.nextIds[table]) || 1, maxId + 1);
      }
      seed();
      return store;
    });
  }
  return initPromise;
}

export async function getAccounts() {
  await getDb();
  return clone(store.accounts).sort((a, b) => a.id - b.id);
}
export async function addAccount(name, startingBalance) {
  await getDb(); const item = { id: allocate('accounts'), name, starting_balance: Number(startingBalance) || 0, created_at: now() }; store.accounts.push(item); persist(); return { lastInsertRowId: item.id };
}
export async function updateAccount(id, name, startingBalance) {
  await getDb(); const item = store.accounts.find((x) => x.id === id); if (!item) return; Object.assign(item, { name, starting_balance: Number(startingBalance) || 0 }); persist();
}
export async function deleteAccount(id) { await getDb(); store.accounts = store.accounts.filter((x) => x.id !== id); store.transactions.forEach((t) => { if (t.account_id === id) t.account_id = null; }); store.subscriptions.forEach((s) => { if (s.account_id === id) s.account_id = null; }); store.loans.forEach((l) => { if (l.account_id === id) l.account_id = null; }); persist(); }
export async function getAccountBalance(accountId) { await getDb(); const acct = store.accounts.find((x) => x.id === accountId); if (!acct) return 0; let inc = 0, exp = 0; store.transactions.filter((t) => t.account_id === accountId).forEach((t) => { if (t.type === 'income') inc += Number(t.amount) || 0; else exp += Number(t.amount) || 0; }); return Number(acct.starting_balance) + inc - exp; }
export async function getAllAccountBalances() { const accounts = await getAccounts(); return Promise.all(accounts.map(async (a) => ({ ...a, balance: await getAccountBalance(a.id) }))); }

export async function getCategories(type) { await getDb(); return clone(store.categories.filter((c) => !type || c.type === type)).sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name)); }
export async function addCategory(name, type, icon, color, excludeFromBudget = false) {
  await getDb();
  const item = { id: allocate('categories'), name, type, icon, color, exclude_from_budget: type === 'expense' && !!excludeFromBudget, created_at: now() };
  store.categories.push(item); persist(); return { lastInsertRowId: item.id };
}
export async function updateCategory(id, name, icon, color, excludeFromBudget) {
  await getDb();
  const item = store.categories.find((x) => x.id === id); if (!item) return;
  Object.assign(item, { name, icon, color });
  if (excludeFromBudget !== undefined) item.exclude_from_budget = item.type === 'expense' && !!excludeFromBudget;
  persist();
}
export async function deleteCategory(id) { await getDb(); store.categories = store.categories.filter((x) => x.id !== id); store.transactions.forEach((t) => { if (t.category_id === id) t.category_id = null; }); store.subscriptions.forEach((s) => { if (s.category_id === id) s.category_id = null; }); persist(); }

function enrichTransaction(t) {
  const c = store.categories.find((x) => x.id === t.category_id);
  const a = store.accounts.find((x) => x.id === t.account_id);
  return { ...t, category_name: c?.name ?? null, category_icon: c?.icon ?? null, category_color: c?.color ?? null, category_excluded: !!c?.exclude_from_budget, account_name: a?.name ?? null };
}
export async function getTransactions({ limit, categoryId, accountId, startDate, endDate, excludeTransfers, excludeLoans } = {}) {
  await getDb(); let list = store.transactions.slice();
  if (categoryId) list = list.filter((t) => t.category_id === categoryId);
  if (accountId) list = list.filter((t) => t.account_id === accountId);
  if (startDate) list = list.filter((t) => t.date >= startDate);
  if (endDate) list = list.filter((t) => t.date <= endDate);
  if (excludeTransfers) list = list.filter((t) => !t.is_transfer);
  if (excludeLoans) list = list.filter((t) => !t.is_loan);
  list.sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id);
  if (limit) list = list.slice(0, limit);
  return clone(list.map(enrichTransaction));
}
// budgetExclude: true = never count in budgets, false = always count, null/undefined = follow the category.
export async function addTransaction({ type, amount, categoryId, accountId, date, note, budgetExclude }) { await getDb(); const item = { id: allocate('transactions'), type, amount: Number(amount), category_id: categoryId ?? null, account_id: accountId ?? null, date, note: note || null, budget_exclude: budgetExclude ?? null, is_transfer: 0, transfer_pair_id: null, is_loan: 0, loan_id: null, created_at: now() }; store.transactions.push(item); persist(); return { lastInsertRowId: item.id }; }
export async function updateTransaction(id, { type, amount, categoryId, accountId, date, note, budgetExclude }) { await getDb(); const item = store.transactions.find((x) => x.id === id); if (!item) return; Object.assign(item, { type, amount: Number(amount), category_id: categoryId ?? null, account_id: accountId ?? null, date, note: note || null, budget_exclude: budgetExclude ?? null }); persist(); }
export async function deleteTransaction(id) { await getDb(); const tx = store.transactions.find((x) => x.id === id); if (tx?.is_transfer && tx.transfer_pair_id) store.transactions = store.transactions.filter((x) => x.transfer_pair_id !== tx.transfer_pair_id); else store.transactions = store.transactions.filter((x) => x.id !== id); persist(); }

export async function addTransfer({ fromAccountId, toAccountId, amount, date, note }) {
  if (!fromAccountId || !toAccountId) throw new Error('Both a source and destination account are required.');
  if (fromAccountId === toAccountId) throw new Error('Source and destination accounts must be different.');
  const numAmount = Number(amount); if (!numAmount || numAmount <= 0) throw new Error('Transfer amount must be greater than 0.');
  await getDb(); const pairId = `xfer_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  store.transactions.push(
    { id: allocate('transactions'), type: 'expense', amount: numAmount, category_id: null, account_id: fromAccountId, date, note: note || null, is_transfer: 1, transfer_pair_id: pairId, is_loan: 0, loan_id: null, created_at: now() },
    { id: allocate('transactions'), type: 'income', amount: numAmount, category_id: null, account_id: toAccountId, date, note: note || null, is_transfer: 1, transfer_pair_id: pairId, is_loan: 0, loan_id: null, created_at: now() },
  ); persist(); return pairId;
}
export async function getTransfers({ limit } = {}) { await getDb(); let rows = store.transactions.filter((t) => t.is_transfer).sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id).map(enrichTransaction); if (limit) rows = rows.slice(0, limit); return clone(rows); }

// ---------------------------------------------------------------------------
// Budgets (carry-forward model)
// A budget row means "from <month> onward the amount is <amount>", until a
// later row for the same scope/category says otherwise. An amount of 0 means
// "no budget from this month onward".
// ---------------------------------------------------------------------------
const sameBudgetKey = (b, scope, categoryId) => b.scope === scope && (b.category_id ?? null) === (categoryId ?? null);

function effectiveBudgetRow(scope, categoryId, month) {
  return store.budgets
    .filter((b) => sameBudgetKey(b, scope, categoryId) && b.month <= month)
    .sort((a, b) => b.month.localeCompare(a.month) || b.id - a.id)[0] || null;
}

function setBudgetRow(scope, categoryId, month, amount, autoRevert = false) {
  const existing = store.budgets.find((b) => sameBudgetKey(b, scope, categoryId) && b.month === month);
  if (existing) { existing.amount = amount; existing.auto_revert = autoRevert; return existing; }
  const item = { id: allocate('budgets'), scope, category_id: categoryId ?? null, month, amount, auto_revert: autoRevert };
  store.budgets.push(item);
  return item;
}

// Returns the budgets in force for `month` (resolved through carry-forward).
export async function getBudgets(month) {
  await getDb();
  const keys = new Map();
  store.budgets.forEach((b) => keys.set(`${b.scope}|${b.category_id ?? ''}`, { scope: b.scope, categoryId: b.category_id ?? null }));
  const out = [];
  keys.forEach(({ scope, categoryId }) => {
    const row = effectiveBudgetRow(scope, categoryId, month);
    if (row && Number(row.amount) > 0) {
      out.push({ id: row.id, scope, category_id: categoryId, month, start_month: row.month, amount: Number(row.amount) });
    }
  });
  return clone(out);
}

// mode 'forward': applies from `month` until changed again.
// mode 'single' : applies to `month` only, then reverts to what it was before.
// amount 0 clears the budget (same two modes).
export async function upsertBudget({ scope, categoryId, month, amount, mode = 'forward' }) {
  await getDb();
  const amt = Math.max(0, Number(amount) || 0);
  const prev = effectiveBudgetRow(scope, categoryId, month);
  const prevAmount = prev ? Number(prev.amount) || 0 : 0;
  const next = addMonths(month, 1);
  const nextRow = store.budgets.find((b) => sameBudgetKey(b, scope, categoryId) && b.month === next);

  setBudgetRow(scope, categoryId, month, amt);

  if (mode === 'single') {
    if (!nextRow && prevAmount !== amt) setBudgetRow(scope, categoryId, next, prevAmount, true);
  } else {
    // A leftover automatic "revert" row from an earlier one-month change would undo this.
    if (nextRow && nextRow.auto_revert) store.budgets = store.budgets.filter((b) => b.id !== nextRow.id);
    // Clearing with nothing earlier to override: drop the row entirely.
    if (amt === 0 && !store.budgets.some((b) => sameBudgetKey(b, scope, categoryId) && b.month < month)) {
      store.budgets = store.budgets.filter((b) => !(sameBudgetKey(b, scope, categoryId) && b.month === month));
    }
  }
  persist();
}

const budgetExcludedIds = () => new Set(store.categories.filter((c) => c.exclude_from_budget).map((c) => c.id));

// A payment's own override wins; otherwise it follows its category's "exclude from budget" flag.
function isBudgetExcluded(t, excludedCategoryIds) {
  if (t.budget_exclude === true) return true;
  if (t.budget_exclude === false) return false;
  return excludedCategoryIds.has(t.category_id);
}

const isBudgetCandidate = (t, month) => t.type === 'expense' && !t.is_transfer && !t.is_loan && monthOf(t.date) === month;

export async function getCategorySpending(categoryId, month) {
  await getDb();
  const excluded = budgetExcludedIds();
  return store.transactions
    .filter((t) => isBudgetCandidate(t, month) && t.category_id === categoryId && !isBudgetExcluded(t, excluded))
    .reduce((s, t) => s + Number(t.amount || 0), 0);
}

// Overall spending that counts toward the budget.
export async function getOverallSpending(month) {
  await getDb();
  const excluded = budgetExcludedIds();
  return store.transactions
    .filter((t) => isBudgetCandidate(t, month) && !isBudgetExcluded(t, excluded))
    .reduce((s, t) => s + Number(t.amount || 0), 0);
}

// Spending skipped by budgets (excluded categories and individually excluded payments).
export async function getBudgetExcludedSpending(month) {
  await getDb();
  const excluded = budgetExcludedIds();
  return store.transactions
    .filter((t) => isBudgetCandidate(t, month) && isBudgetExcluded(t, excluded))
    .reduce((s, t) => s + Number(t.amount || 0), 0);
}

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------
function enrichSubscription(s) { const c = store.categories.find((x) => x.id === s.category_id); const a = store.accounts.find((x) => x.id === s.account_id); return { ...s, category_name: c?.name ?? null, category_icon: c?.icon ?? null, category_color: c?.color ?? null, account_name: a?.name ?? null }; }

// Billing day clamped to the month's length, so day 31 still works in 30-day months and February.
function subscriptionDueDate(sub, month) {
  const day = Math.min(Math.max(Number(sub.billing_day) || 1, 1), daysInMonth(month));
  return `${month}-${pad2(day)}`;
}

// A month is pending only if: the sub is active, that month isn't already paid,
// its due date has arrived, and the due date isn't before the day the sub was created.
function isSubscriptionPending(sub, month) {
  if (sub.active !== 1) return false;
  if (store.subscriptionPayments.some((p) => p.subscription_id === sub.id && p.month === month)) return false;
  const due = subscriptionDueDate(sub, month);
  if (due > today()) return false;
  const created = sub.created_at ? toISODate(new Date(sub.created_at)) : null;
  if (created && due < created) return false;
  return true;
}

export async function getSubscriptions() { await getDb(); return clone(store.subscriptions.map(enrichSubscription).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))); }
export async function addSubscription({ name, amount, categoryId, accountId, billingDay, active }) { await getDb(); const item = { id: allocate('subscriptions'), name, amount: Number(amount), category_id: categoryId ?? null, account_id: accountId ?? null, billing_day: Number(billingDay), active: active !== undefined ? (active ? 1 : 0) : 1, created_at: now() }; store.subscriptions.push(item); persist(); return { lastInsertRowId: item.id }; }
export async function updateSubscription(id, data) { await getDb(); const item = store.subscriptions.find((x) => x.id === id); if (!item) return; Object.assign(item, { name: data.name, amount: Number(data.amount), category_id: data.categoryId ?? null, account_id: data.accountId ?? null, billing_day: Number(data.billingDay), active: data.active !== undefined ? (data.active ? 1 : 0) : 1 }); persist(); }
export async function deleteSubscription(id) { await getDb(); store.subscriptionPayments = store.subscriptionPayments.filter((x) => x.subscription_id !== id); store.subscriptions = store.subscriptions.filter((x) => x.id !== id); persist(); }
export async function toggleSubscriptionActive(id) { await getDb(); const s = store.subscriptions.find((x) => x.id === id); if (!s) return; s.active = s.active ? 0 : 1; persist(); }

// Subscriptions due for the current month (used by the startup dialog).
export async function getDueSubscriptions() {
  await getDb();
  const currentMonth = today().slice(0, 7);
  const list = store.subscriptions.filter((s) => isSubscriptionPending(s, currentMonth));
  return clone(list.map(enrichSubscription).sort((a, b) => a.billing_day - b.billing_day));
}

// Pays a month of a subscription. The expense is dated on that month's (clamped) billing day.
export async function confirmSubscriptionPayment(subscriptionId, month) {
  await getDb();
  const sub = store.subscriptions.find((x) => x.id === subscriptionId);
  if (!sub) throw new Error('Subscription not found');
  if (store.subscriptionPayments.some((p) => p.subscription_id === subscriptionId && p.month === month)) return null; // already paid
  const result = await addTransaction({ type: 'expense', amount: sub.amount, categoryId: sub.category_id, accountId: sub.account_id, date: subscriptionDueDate(sub, month), note: `Subscription: ${sub.name}` });
  const item = { id: allocate('subscriptionPayments'), subscription_id: subscriptionId, month, transaction_id: result.lastInsertRowId, paid_at: now() };
  store.subscriptionPayments.push(item); persist(); return result;
}

export async function getUnpaidSubscriptionsForMonth(month) {
  await getDb();
  return clone(store.subscriptions.filter((s) => isSubscriptionPending(s, month)).map(enrichSubscription).sort((a, b) => a.billing_day - b.billing_day));
}

function enrichLoan(l) { const a = store.accounts.find((x) => x.id === l.account_id); return { ...l, account_name: a?.name ?? null }; }
export async function getLoans(direction) { await getDb(); return clone(store.loans.filter((l) => !direction || l.direction === direction).map(enrichLoan).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))); }
export async function addLoan({ direction, person, principal, accountId, dueDate, note }) { await getDb(); const loanId = allocate('loans'); const p = Number(principal); store.loans.push({ id: loanId, direction, person, principal: p, account_id: accountId ?? null, due_date: dueDate || null, note: note || null, status: 'open', created_at: now() }); store.transactions.push({ id: allocate('transactions'), type: direction === 'lent' ? 'expense' : 'income', amount: p, category_id: null, account_id: accountId ?? null, date: today(), note: note || null, is_transfer: 0, transfer_pair_id: null, is_loan: 1, loan_id: loanId, created_at: now() }); persist(); return loanId; }
export async function addLoanPayment(loanId, amount, date, note) { await getDb(); const loan = store.loans.find((x) => x.id === loanId); if (!loan) throw new Error('Loan not found'); store.transactions.push({ id: allocate('transactions'), type: loan.direction === 'lent' ? 'income' : 'expense', amount: Number(amount), category_id: null, account_id: loan.account_id, date, note: note || null, is_transfer: 0, transfer_pair_id: null, is_loan: 1, loan_id: loanId, created_at: now() }); persist(); }
export async function getLoanBalance(loanId) { await getDb(); const loan = store.loans.find((x) => x.id === loanId); if (!loan) return 0; const txs = store.transactions.filter((t) => t.loan_id === loanId).sort((a, b) => a.id - b.id); const paid = txs.slice(1).reduce((s, t) => s + Number(t.amount || 0), 0); return Math.max(0, Number(loan.principal) - paid); }
export async function getLoanPayments(loanId) { await getDb(); return clone(store.transactions.filter((t) => t.loan_id === loanId).map(enrichTransaction).sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id)); }
export async function updateLoan(id, data) { await getDb(); const item = store.loans.find((x) => x.id === id); if (!item) return; Object.assign(item, { direction: data.direction, person: data.person, principal: Number(data.principal), account_id: data.accountId ?? null, due_date: data.dueDate || null, note: data.note || null, status: data.status }); persist(); }
export async function deleteLoan(id) { await getDb(); store.transactions = store.transactions.filter((t) => t.loan_id !== id); store.loans = store.loans.filter((l) => l.id !== id); persist(); }
export async function markLoanSettled(id) { await getDb(); const l = store.loans.find((x) => x.id === id); if (l) l.status = 'settled'; persist(); }

export async function getSetting(key) { await getDb(); return store.settings.find((s) => s.key === key)?.value ?? null; }
export async function setSetting(key, value) { await getDb(); const s = store.settings.find((x) => x.key === key); if (s) s.value = String(value); else store.settings.push({ key, value: String(value) }); persist(); }

export async function getIncomeVsExpense(month) { await getDb(); return { income: store.transactions.filter((t) => t.type === 'income' && !t.is_transfer && !t.is_loan && monthOf(t.date) === month).reduce((s, t) => s + Number(t.amount || 0), 0), expense: store.transactions.filter((t) => t.type === 'expense' && !t.is_transfer && !t.is_loan && monthOf(t.date) === month).reduce((s, t) => s + Number(t.amount || 0), 0) }; }
export async function getExpenseByCategory(month) { await getDb(); const map = new Map(); store.transactions.filter((t) => t.type === 'expense' && !t.is_transfer && !t.is_loan && monthOf(t.date) === month).forEach((t) => { const c = store.categories.find((x) => x.id === t.category_id); if (!c) return; const row = map.get(c.id) || { name: c.name, color: c.color, total: 0 }; row.total += Number(t.amount || 0); map.set(c.id, row); }); return Array.from(map.values()).filter((x) => x.total > 0); }

// Continuous window of `monthsBack` months ending at `endMonth` (oldest first).
// Months with no activity are included as zeros.
export async function getCashFlowByMonth(endMonth, monthsBack = 6) {
  await getDb();
  const totals = new Map();
  store.transactions.filter((t) => !t.is_transfer && !t.is_loan).forEach((t) => {
    const m = monthOf(t.date); if (!m) return;
    const row = totals.get(m) || { income: 0, expense: 0 };
    if (t.type === 'income') row.income += Number(t.amount || 0); else row.expense += Number(t.amount || 0);
    totals.set(m, row);
  });
  const out = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const m = addMonths(endMonth, -i);
    const row = totals.get(m) || { income: 0, expense: 0 };
    out.push({ month: m, income: row.income, expense: row.expense });
  }
  return out;
}
export async function getAccountContribution() { return getAllAccountBalances(); }

export async function dumpAllData() { await getDb(); return clone({ accounts: store.accounts, categories: store.categories, transactions: store.transactions, budgets: store.budgets, settings: store.settings, subscriptions: store.subscriptions, subscriptionPayments: store.subscriptionPayments, loans: store.loans, exportedAt: now() }); }
export async function restoreAllData(data) { await getDb(); store = makeFreshStore(); for (const table of ['accounts','categories','transactions','budgets','settings','subscriptions','subscriptionPayments','loans']) store[table] = Array.isArray(data?.[table]) ? clone(data[table]) : []; for (const table of Object.keys(store.nextIds)) { const maxId = Math.max(0, ...(store[table] || []).map((r) => Number(r.id) || 0)); store.nextIds[table] = maxId + 1; } seed(); }
export async function resetAllData() { await getDb(); store = makeFreshStore(); seed(); }