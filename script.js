// 1. STATE: Load saved transactions from localStorage (or start with sample Kenyan data)
const STORAGE_KEY = "pesatrack_ksh_transactions_v1";

const defaultTransactions = [
  {
    id: 1,
    description: "Monthly Salary",
    amount: 45000,
    type: "income",
    category: "Salary & Freelance",
    date: new Date().toISOString().split("T")[0]
  },
  {
    id: 2,
    description: "Naivas Supermarket Groceries",
    amount: 4200,
    type: "expense",
    category: "Food & Dining",
    date: new Date().toISOString().split("T")[0]
  },
  {
    id: 3,
    description: "KPLC Electricity Tokens",
    amount: 2500,
    type: "expense",
    category: "Bills & Utilities",
    date: new Date().toISOString().split("T")[0]
  },
  {
    id: 4,
    description: "Matatu & Uber Commute",
    amount: 1350,
    type: "expense",
    category: "Transport",
    date: new Date().toISOString().split("T")[0]
  }
];

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultTransactions;
let currentType = "expense";

// Map categories to our 5-color palette
const categoryColors = {
  "Food & Dining": "#780E45",
  "Bills & Utilities": "#5A153F",
  "Transport": "#3A1447",
  "Shopping": "#211545",
  "Health & Personal": "#083358",
  "Entertainment": "#780E45",
  "Salary & Freelance": "#083358"
};

// 2. DOM ELEMENTS
const balanceCard = document.getElementById("balance-card");
const balanceStatus = document.getElementById("balance-status");
const totalBalanceEl = document.getElementById("total-balance");
const totalIncomeEl = document.getElementById("total-income");
const totalExpensesEl = document.getElementById("total-expenses");

const budgetPercentEl = document.getElementById("budget-percent");
const budgetBarEl = document.getElementById("budget-bar");
const spentCaptionEl = document.getElementById("spent-caption");
const remainingCaptionEl = document.getElementById("remaining-caption");
const categoryBarsEl = document.getElementById("category-bars");

const form = document.getElementById("transaction-form");
const btnExpense = document.getElementById("btn-expense");
const btnIncome = document.getElementById("btn-income");
const submitBtn = document.getElementById("submit-btn");

const descInput = document.getElementById("desc-input");
const amountInput = document.getElementById("amount-input");
const categorySelect = document.getElementById("category-select");
const dateInput = document.getElementById("date-input");

const descError = document.getElementById("desc-error");
const amountError = document.getElementById("amount-error");
const dateError = document.getElementById("date-error");

const transactionListEl = document.getElementById("transaction-list");
const filterCategoryEl = document.getElementById("filter-category");
const itemCountEl = document.getElementById("item-count");
const clearAllBtn = document.getElementById("clear-all-btn");

// Display formatted current date in the header
const headerDateEl = document.getElementById("current-date-display");
if (headerDateEl) {
  headerDateEl.textContent = new Date().toLocaleDateString("en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

// Set today's date as the default value
dateInput.value = new Date().toISOString().split("T")[0];

// Helper: Format numbers cleanly in Kenyan Shillings (KSh)
function formatKSh(num) {
  return (
    "KSh " +
    Number(num).toLocaleString("en-KE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  );
}

// Save current transactions array to localStorage
function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// Toggle between Expense and Income mode in the form
function setTransactionType(type) {
  currentType = type;

  if (type === "expense") {
    btnExpense.classList.add("active-expense");
    btnIncome.classList.remove("active-income");
    submitBtn.className = "submit-btn expense-mode";
    submitBtn.textContent = "Add Expense";
    if (categorySelect.value === "Salary & Freelance") {
      categorySelect.value = "Food & Dining";
    }
  } else {
    btnIncome.classList.add("active-income");
    btnExpense.classList.remove("active-expense");
    submitBtn.className = "submit-btn income-mode";
    submitBtn.textContent = "Add Income";
    categorySelect.value = "Salary & Freelance";
  }
}

btnExpense.addEventListener("click", () => setTransactionType("expense"));
btnIncome.addEventListener("click", () => setTransactionType("income"));

// 3. RENDER FUNCTION: Updates Totals, Charts, and Transaction List
function renderApp() {
  // Calculate Total Income & Total Expenses using .reduce()
  const totalIncome = transactions
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpenses = transactions
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const balance = totalIncome - totalExpenses;

  // Update Summary Card Text
  totalBalanceEl.textContent = formatKSh(balance);
  totalIncomeEl.textContent = formatKSh(totalIncome);
  totalExpensesEl.textContent = formatKSh(totalExpenses);

  // Switch Balance Card color to Wine/Berry if overspending
  if (balance < 0) {
    balanceCard.classList.add("negative");
    balanceStatus.textContent = "Overspending";
  } else {
    balanceCard.classList.remove("negative");
    balanceStatus.textContent = totalIncome === 0 ? "No Income Yet" : "On Track";
  }

  // Update Income vs Expense Progress Bar
  const usagePercent =
    totalIncome > 0
      ? Math.min(Math.round((totalExpenses / totalIncome) * 100), 100)
      : totalExpenses > 0
      ? 100
      : 0;

  budgetPercentEl.textContent = `${usagePercent}% of income spent`;
  budgetBarEl.style.width = `${usagePercent}%`;
  spentCaptionEl.textContent = `Spent: ${formatKSh(totalExpenses)}`;
  remainingCaptionEl.textContent = `Remaining: ${formatKSh(Math.max(balance, 0))}`;

  // Render Top Spending Categories
  renderCategoryBreakdown(totalExpenses);

  // Render Filtered Transaction Rows
  renderTransactionList();
}

function renderCategoryBreakdown(totalExpenses) {
  const expenseItems = transactions.filter((tx) => tx.type === "expense");

  if (expenseItems.length === 0) {
    categoryBarsEl.innerHTML = `<p class="muted-text">Add an expense to see your category breakdown.</p>`;
    return;
  }

  // Group expenses by category
  const totalsByCategory = {};
  expenseItems.forEach((tx) => {
    totalsByCategory[tx.category] = (totalsByCategory[tx.category] || 0) + tx.amount;
  });

  // Sort from highest spending to lowest and take top 3
  const sortedCategories = Object.entries(totalsByCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  categoryBarsEl.innerHTML = sortedCategories
    .map(([category, amount]) => {
      const pct = totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0;
      const barColor = categoryColors[category] || "#3A1447";
      return `
        <div class="cat-row">
          <div class="cat-meta">
            <span>${category}</span>
            <span>${formatKSh(amount)} (${pct}%)</span>
          </div>
          <div class="cat-track">
            <div class="cat-fill" style="width: ${pct}%; background-color: ${barColor};"></div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderTransactionList() {
  const selectedCategory = filterCategoryEl.value;
  const filtered =
    selectedCategory === "All"
      ? transactions
      : transactions.filter((tx) => tx.category === selectedCategory);

  itemCountEl.textContent = `${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}`;

  if (filtered.length === 0) {
    transactionListEl.innerHTML = `
      <li class="empty-state">
        No transactions found. Use the form above to add your first entry!
      </li>
    `;
    return;
  }

  transactionListEl.innerHTML = filtered
    .map((tx) => {
      const sign = tx.type === "income" ? "+" : "−";
      return `
        <li class="transaction-item ${tx.type}">
          <div class="tx-info">
            <span class="tx-title">${escapeHTML(tx.description)}</span>
            <div class="tx-meta">
              <span class="tx-badge">${tx.category}</span>
              <span>${tx.date}</span>
            </div>
          </div>
          <div class="tx-right">
            <span class="tx-amount ${tx.type}">${sign}${formatKSh(tx.amount)}</span>
            <button
              type="button"
              class="delete-btn"
              onclick="deleteTransaction(${tx.id})"
              title="Delete entry"
            >×</button>
          </div>
        </li>
      `;
    })
    .join("");
}

// Prevent XSS when rendering user-typed descriptions
function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// 4. ADD HANDLER: Validate & save new transaction
form.addEventListener("submit", (e) => {
  e.preventDefault();

  descError.textContent = "";
  amountError.textContent = "";
  dateError.textContent = "";

  const description = descInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const category = categorySelect.value;
  const date = dateInput.value;

  let isValid = true;

  if (!description) {
    descError.textContent = "Please enter a short description.";
    isValid = false;
  }

  if (isNaN(amount) || amount <= 0) {
    amountError.textContent = "Enter a valid amount greater than 0.";
    isValid = false;
  }

  if (!date) {
    dateError.textContent = "Please pick a date.";
    isValid = false;
  }

  if (!isValid) return;

  const newTransaction = {
    id: Date.now(),
    description,
    amount,
    type: currentType,
    category,
    date
  };

  transactions.unshift(newTransaction);
  saveTransactions();
  renderApp();

  descInput.value = "";
  amountInput.value = "";
  descInput.focus();
});

// 5. DELETE & FILTER HANDLERS
window.deleteTransaction = function (id) {
  transactions = transactions.filter((tx) => tx.id !== id);
  saveTransactions();
  renderApp();
};

filterCategoryEl.addEventListener("change", renderTransactionList);

clearAllBtn.addEventListener("click", () => {
  if (transactions.length === 0) return;
  transactions = [];
  saveTransactions();
  renderApp();
});

// Initial render on page load
renderApp();