"use strict";

const STORAGE_KEY = "my-expense-tracker.transactions.v1";
const CATEGORIES = {
  expense: [
    "Food",
    "Shopping",
    "Travel",
    "Education",
    "Bills",
    "Entertainment",
    "Healthcare",
    "Other",
  ],
  income: ["Salary", "Freelance", "Business", "Scholarship", "Gift", "Other"],
};

const elements = {
  form: document.querySelector("#transaction-form"),
  title: document.querySelector("#title"),
  amount: document.querySelector("#amount"),
  type: document.querySelector("#type"),
  category: document.querySelector("#category"),
  date: document.querySelector("#date"),
  description: document.querySelector("#description"),
  formHeading: document.querySelector("#form-heading"),
  formEyebrow: document.querySelector("#form-eyebrow"),
  formError: document.querySelector("#form-error"),
  submitLabel: document.querySelector("#submit-label"),
  cancelEdit: document.querySelector("#cancel-edit"),
  monthFilter: document.querySelector("#month-filter"),
  sortOrder: document.querySelector("#sort-order"),
  transactionList: document.querySelector("#transaction-list"),
  emptyState: document.querySelector("#empty-state"),
  transactionSummary: document.querySelector("#transaction-summary"),
  categoryChart: document.querySelector("#category-chart"),
  chartEmpty: document.querySelector("#chart-empty"),
  toast: document.querySelector("#toast"),
};

let transactions = loadTransactions();
let activeTypeFilter = "all";
let editingId = null;
let toastTimeout;

// Keep dates in local calendar time so date inputs and month filters agree.
function getLocalDateParts(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return { year, month, day };
}

function getTodayString() {
  const { year, month, day } = getLocalDateParts();
  return `${year}-${month}-${day}`;
}

function getCurrentMonth() {
  const { year, month } = getLocalDateParts();
  return `${year}-${month}`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function formatMonth(monthString) {
  const [year, month] = monthString.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

function isValidDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function isValidTransaction(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "string" &&
    item.id.length > 0 &&
    typeof item.title === "string" &&
    item.title.trim().length > 0 &&
    typeof item.amount === "number" &&
    Number.isFinite(item.amount) &&
    item.amount > 0 &&
    (item.type === "income" || item.type === "expense") &&
    CATEGORIES[item.type].includes(item.category) &&
    typeof item.date === "string" &&
    isValidDateString(item.date) &&
    typeof item.description === "string"
  );
}

// Ignore malformed saved records rather than breaking the dashboard.
function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      showToast("Saved data could not be read. Start with a new transaction.");
      return [];
    }

    const validTransactions = parsed.filter(isValidTransaction);
    if (validTransactions.length !== parsed.length) {
      showToast("Some invalid saved entries were skipped.");
    }
    return validTransactions;
  } catch (error) {
    console.error("Could not read transactions from local storage.", error);
    showToast("Saved data could not be loaded. Check browser storage settings.");
    return [];
  }
}

function saveTransactions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    return true;
  } catch (error) {
    console.error("Could not save transactions to local storage.", error);
    showToast("Could not save changes. Browser storage may be unavailable or full.");
    return false;
  }
}

function getTransactionId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `txn-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function setCategoryOptions(selectedCategory) {
  const categories = CATEGORIES[elements.type.value];
  elements.category.replaceChildren();

  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    elements.category.append(option);
  });

  if (categories.includes(selectedCategory)) {
    elements.category.value = selectedCategory;
  }
}

function setFormError(message) {
  elements.formError.textContent = message;
  elements.formError.hidden = !message;
}

function showToast(message) {
  if (!elements.toast) return;
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    elements.toast.classList.remove("visible");
  }, 2800);
}

function getMonthTransactions(month) {
  return transactions.filter((transaction) => transaction.date.startsWith(month));
}

function updateSummary() {
  // Recalculate all-time totals and the selected month's income and expenses.
  const income = transactions.reduce(
    (total, transaction) =>
      transaction.type === "income" ? total + transaction.amount : total,
    0,
  );
  const expenses = transactions.reduce(
    (total, transaction) =>
      transaction.type === "expense" ? total + transaction.amount : total,
    0,
  );
  const balance = income - expenses;
  const monthTransactions = getMonthTransactions(elements.monthFilter.value);
  const monthlyIncome = monthTransactions.reduce(
    (total, transaction) =>
      transaction.type === "income" ? total + transaction.amount : total,
    0,
  );
  const monthlyExpenses = monthTransactions.reduce(
    (total, transaction) =>
      transaction.type === "expense" ? total + transaction.amount : total,
    0,
  );

  document.querySelector("#total-balance").textContent = formatCurrency(balance);
  document.querySelector("#total-income").textContent = formatCurrency(income);
  document.querySelector("#total-expenses").textContent = formatCurrency(expenses);
  document.querySelector("#transaction-count").textContent =
    transactions.length.toLocaleString("en-IN");
  document.querySelector("#monthly-income").textContent =
    formatCurrency(monthlyIncome);
  document.querySelector("#monthly-expenses").textContent =
    formatCurrency(monthlyExpenses);
}

function createIconButton(label, action, transactionId) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `icon-button ${action}-button`;
  button.setAttribute("aria-label", `${action} transaction`);
  button.dataset.action = action;
  button.dataset.id = transactionId;
  button.title = action === "edit" ? "Edit transaction" : "Delete transaction";
  button.innerHTML =
    action === "edit"
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4.3-.9L19 8.4a2.1 2.1 0 0 0-3-3L5.3 16.1 4 20Z" /></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16m-10 4v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>';
  button.setAttribute("aria-label", `${label} transaction`);
  return button;
}

function createTransactionRow(transaction) {
  // Render saved text with DOM nodes so user-entered content is never treated as HTML.
  const row = document.createElement("tr");
  row.className = "transaction-row";

  const transactionCell = document.createElement("td");
  const info = document.createElement("div");
  info.className = "transaction-info";

  const mark = document.createElement("span");
  mark.className = `category-mark ${transaction.type}`;
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = transaction.category.slice(0, 1).toUpperCase();

  const details = document.createElement("div");
  details.className = "transaction-details";
  const title = document.createElement("div");
  title.className = "transaction-title";
  title.textContent = transaction.title;
  const category = document.createElement("div");
  category.className = "transaction-category";
  category.textContent = transaction.category;
  details.append(title, category);

  if (transaction.description) {
    const description = document.createElement("div");
    description.className = "transaction-description";
    description.textContent = transaction.description;
    details.append(description);
  }

  info.append(mark, details);
  transactionCell.append(info);

  const dateCell = document.createElement("td");
  dateCell.textContent = formatDate(transaction.date);

  const amountCell = document.createElement("td");
  const amount = document.createElement("span");
  amount.className = `transaction-amount ${transaction.type}`;
  amount.textContent = `${transaction.type === "income" ? "+" : "−"}${formatCurrency(transaction.amount)}`;
  amountCell.append(amount);

  const actionsCell = document.createElement("td");
  const actions = document.createElement("div");
  actions.className = "row-actions";
  actions.append(
    createIconButton("Edit", "edit", transaction.id),
    createIconButton("Delete", "delete", transaction.id),
  );
  actionsCell.append(actions);
  row.append(transactionCell, dateCell, amountCell, actionsCell);
  return row;
}

function getVisibleTransactions() {
  // Filter and sort a copy so display order never changes the saved records.
  const month = elements.monthFilter.value;
  const sortDirection = elements.sortOrder.value === "oldest" ? 1 : -1;

  return transactions
    .filter((transaction) => transaction.date.startsWith(month))
    .filter(
      (transaction) =>
        activeTypeFilter === "all" || transaction.type === activeTypeFilter,
    )
    .sort((first, second) => {
      const byDate = first.date.localeCompare(second.date) * sortDirection;
      return byDate || first.id.localeCompare(second.id) * sortDirection;
    });
}

function renderTransactions() {
  const visibleTransactions = getVisibleTransactions();
  const rows = visibleTransactions.map(createTransactionRow);
  elements.transactionList.replaceChildren(...rows);

  const hasTransactions = visibleTransactions.length > 0;
  elements.emptyState.hidden = hasTransactions;
  elements.transactionList.closest("table").hidden = !hasTransactions;
  elements.transactionSummary.textContent = hasTransactions
    ? `Showing ${visibleTransactions.length} of ${transactions.length} transaction${transactions.length === 1 ? "" : "s"} for ${formatMonth(elements.monthFilter.value)}`
    : "";
}

function renderCategoryChart() {
  // Group selected-month expenses by category and scale each bar to the largest one.
  const month = elements.monthFilter.value;
  const spending = new Map();
  getMonthTransactions(month)
    .filter((transaction) => transaction.type === "expense")
    .forEach((transaction) => {
      spending.set(
        transaction.category,
        (spending.get(transaction.category) || 0) + transaction.amount,
      );
    });

  const entries = [...spending.entries()].sort(
    (first, second) => second[1] - first[1],
  );
  const total = entries.reduce((sum, [, amount]) => sum + amount, 0);
  document.querySelector("#category-total").textContent = formatCurrency(total);
  document.querySelector("#spending-period").textContent = formatMonth(month);
  elements.chartEmpty.hidden = entries.length > 0;
  elements.categoryChart.hidden = entries.length === 0;
  elements.categoryChart.replaceChildren();

  const maxAmount = entries.length ? entries[0][1] : 0;
  entries.forEach(([category, amount]) => {
    const line = document.createElement("div");
    line.className = "category-line";

    const label = document.createElement("span");
    label.className = "category-line-label";
    label.textContent = category;

    const track = document.createElement("div");
    track.className = "category-track";
    track.setAttribute("role", "img");
    track.setAttribute(
      "aria-label",
      `${category}: ${formatCurrency(amount)}, ${Math.round((amount / total) * 100)} percent of monthly expenses`,
    );
    const bar = document.createElement("div");
    bar.className = "category-bar";
    bar.style.width = `${Math.max((amount / maxAmount) * 100, 2)}%`;
    track.append(bar);

    const value = document.createElement("span");
    value.className = "category-line-amount";
    value.textContent = formatCurrency(amount);
    line.append(label, track, value);
    elements.categoryChart.append(line);
  });
}

function renderDashboard() {
  updateSummary();
  renderTransactions();
  renderCategoryChart();
}

function resetForm() {
  editingId = null;
  elements.form.reset();
  elements.type.value = "expense";
  setCategoryOptions();
  elements.date.value = getTodayString();
  elements.formHeading.textContent = "Add a transaction";
  elements.formEyebrow.textContent = "KEEP IT UP TO DATE";
  elements.submitLabel.textContent = "Save transaction";
  elements.cancelEdit.hidden = true;
  setFormError("");
}

function startEditing(transactionId) {
  const transaction = transactions.find((item) => item.id === transactionId);
  if (!transaction) {
    showToast("That transaction could not be found.");
    return;
  }

  editingId = transaction.id;
  elements.title.value = transaction.title;
  elements.amount.value = String(transaction.amount);
  elements.type.value = transaction.type;
  setCategoryOptions(transaction.category);
  elements.date.value = transaction.date;
  elements.description.value = transaction.description;
  elements.formHeading.textContent = "Edit transaction";
  elements.formEyebrow.textContent = "UPDATE YOUR RECORD";
  elements.submitLabel.textContent = "Save changes";
  elements.cancelEdit.hidden = false;
  setFormError("");
  document.querySelector("#add-transaction").scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
  elements.title.focus({ preventScroll: true });
}

function validateForm() {
  // Validate explicitly so errors can be shown beside the form instead of as browser alerts.
  const title = elements.title.value.trim();
  const amount = Number(elements.amount.value);
  const date = elements.date.value;

  if (!title) return "Please enter a transaction title.";
  if (!Number.isFinite(amount) || amount <= 0) {
    return "Enter an amount greater than ₹0.";
  }
  if (!CATEGORIES[elements.type.value]) {
    return "Choose whether this transaction is income or an expense.";
  }
  if (!CATEGORIES[elements.type.value].includes(elements.category.value)) {
    return "Choose a category for this transaction.";
  }
  if (!isValidDateString(date)) return "Enter a valid transaction date.";
  if (new Date(`${date}T00:00:00`).getTime() > new Date(`${getTodayString()}T23:59:59`).getTime()) {
    return "The transaction date cannot be in the future.";
  }
  return "";
}

function handleFormSubmit(event) {
  // Save first; keep the current form state if browser storage cannot accept the change.
  event.preventDefault();
  const errorMessage = validateForm();
  if (errorMessage) {
    setFormError(errorMessage);
    return;
  }

  const updatedTransaction = {
    id: editingId || getTransactionId(),
    title: elements.title.value.trim(),
    amount: Math.round(Number(elements.amount.value) * 100) / 100,
    type: elements.type.value,
    category: elements.category.value,
    date: elements.date.value,
    description: elements.description.value.trim(),
  };
  const previousTransactions = transactions;

  if (editingId) {
    transactions = transactions.map((transaction) =>
      transaction.id === editingId ? updatedTransaction : transaction,
    );
  } else {
    transactions = [...transactions, updatedTransaction];
  }

  if (!saveTransactions()) {
    transactions = previousTransactions;
    return;
  }

  const wasEditing = Boolean(editingId);
  resetForm();
  renderDashboard();
  showToast(wasEditing ? "Transaction updated." : "Transaction added.");
}

function handleTransactionAction(event) {
  // Handle row actions in one delegated listener, including a confirmation before deletion.
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  if (action === "edit") {
    startEditing(id);
    return;
  }

  const transaction = transactions.find((item) => item.id === id);
  if (!transaction) {
    showToast("That transaction could not be found.");
    return;
  }
  if (!window.confirm(`Delete “${transaction.title}”? This cannot be undone.`)) {
    return;
  }

  const previousTransactions = transactions;
  transactions = transactions.filter((item) => item.id !== id);
  if (!saveTransactions()) {
    transactions = previousTransactions;
    return;
  }

  if (editingId === id) resetForm();
  renderDashboard();
  showToast("Transaction deleted.");
}

function clearAllTransactions() {
  if (transactions.length === 0) {
    showToast("There is no transaction history to clear.");
    return;
  }
  if (
    !window.confirm(
      `Clear all ${transactions.length} transaction${transactions.length === 1 ? "" : "s"}? This cannot be undone.`,
    )
  ) {
    return;
  }

  const previousTransactions = transactions;
  transactions = [];
  if (!saveTransactions()) {
    transactions = previousTransactions;
    return;
  }
  resetForm();
  renderDashboard();
  showToast("Transaction history cleared.");
}

function handleFilterTabClick(event) {
  const tab = event.target.closest("[data-type-filter]");
  if (!tab) return;

  activeTypeFilter = tab.dataset.typeFilter;
  document.querySelectorAll("[data-type-filter]").forEach((filterTab) => {
    const isActive = filterTab === tab;
    filterTab.classList.toggle("active", isActive);
    filterTab.setAttribute("aria-pressed", String(isActive));
  });
  renderTransactions();
}

function updateTodayLabel() {
  document.querySelector("#today-label").textContent =
    new Intl.DateTimeFormat("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date());
}

function initializeApp() {
  elements.monthFilter.value = getCurrentMonth();
  elements.date.value = getTodayString();
  setCategoryOptions();
  updateTodayLabel();

  elements.form.addEventListener("submit", handleFormSubmit);
  elements.type.addEventListener("change", () => {
    setCategoryOptions();
    setFormError("");
  });
  elements.form.addEventListener("input", () => setFormError(""));
  elements.transactionList.addEventListener("click", handleTransactionAction);
  document
    .querySelector(".filter-tabs")
    .addEventListener("click", handleFilterTabClick);
  elements.monthFilter.addEventListener("change", renderDashboard);
  elements.sortOrder.addEventListener("change", renderTransactions);
  elements.cancelEdit.addEventListener("click", resetForm);
  document
    .querySelector("#clear-all")
    .addEventListener("click", clearAllTransactions);

  renderDashboard();
}

initializeApp();
