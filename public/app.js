// app.js — Browser JavaScript that connects the webpage to the Express backend API.

// Relative URL: when this page is opened at http://localhost:3000,
// fetch('/api/expenses') automatically sends requests to http://localhost:3000/api/expenses.
const API_URL = '/api/expenses';

// Grab references to HTML elements we will read from or update.
const expenseForm = document.getElementById('expense-form');
const titleInput = document.getElementById('title');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const expenseList = document.getElementById('expense-list');
const emptyState = document.getElementById('empty-state');
const totalAmountEl = document.getElementById('total-amount');
const totalCountEl = document.getElementById('total-count');
const statusMessageEl = document.getElementById('status-message');

/**
 * Formats a number like 12.5 into "$12.50".
 */
function formatCurrency(value) {
  return `$${Number(value).toFixed(2)}`;
}

/**
 * Displays a short feedback message below the form.
 */
function setStatus(message, type = '') {
  statusMessageEl.textContent = message;
  statusMessageEl.className = type ? `status-message ${type}` : 'status-message';
}

/**
 * Creates one <li> element for a single expense object.
 * Using textContent (instead of innerHTML) keeps user text safe from HTML injection.
 */
function createExpenseElement(expense) {
  const li = document.createElement('li');
  li.className = 'expense-item';

  const infoDiv = document.createElement('div');
  infoDiv.className = 'expense-info';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'expense-title';
  titleSpan.textContent = expense.title;

  const metaDiv = document.createElement('div');
  metaDiv.className = 'expense-meta';

  const badgeSpan = document.createElement('span');
  badgeSpan.className = 'category-badge';
  badgeSpan.textContent = expense.category;

  const dateSpan = document.createElement('span');
  dateSpan.textContent = expense.date;

  metaDiv.appendChild(badgeSpan);
  metaDiv.appendChild(dateSpan);
  infoDiv.appendChild(titleSpan);
  infoDiv.appendChild(metaDiv);

  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'expense-actions';

  const amountSpan = document.createElement('span');
  amountSpan.className = 'expense-amount';
  amountSpan.textContent = formatCurrency(expense.amount);

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn-delete';
  deleteBtn.textContent = 'Delete';
  deleteBtn.addEventListener('click', () => handleDeleteExpense(expense.id));

  actionsDiv.appendChild(amountSpan);
  actionsDiv.appendChild(deleteBtn);

  li.appendChild(infoDiv);
  li.appendChild(actionsDiv);
  return li;
}

/**
 * Renders the full list of expenses and updates the summary totals.
 */
function renderExpenses(expenses) {
  expenseList.innerHTML = '';

  const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
  totalAmountEl.textContent = formatCurrency(total);
  totalCountEl.textContent = String(expenses.length);

  if (expenses.length === 0) {
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';
  expenses.forEach((expense) => {
    expenseList.appendChild(createExpenseElement(expense));
  });
}

/**
 * Step 1 (READ): Ask the server for all saved expenses and display them.
 */
async function loadExpenses() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error('Could not load expenses from server.');
    }
    const expenses = await response.json();
    renderExpenses(expenses);
  } catch (err) {
    setStatus(err.message, 'error');
  }
}

/**
 * Step 2 (CREATE): Send a new expense to the server as JSON when the form is submitted.
 */
async function handleAddExpense(event) {
  // Prevent the browser's default behavior (which would reload the whole page).
  event.preventDefault();
  setStatus('');

  const payload = {
    title: titleInput.value.trim(),
    amount: Number(amountInput.value),
    category: categoryInput.value,
    date: dateInput.value
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to add expense.');
    }

    // Clear title & amount for convenience, then reload the updated list from the server.
    titleInput.value = '';
    amountInput.value = '';
    setStatus('Expense saved!', 'success');
    await loadExpenses();
  } catch (err) {
    setStatus(err.message, 'error');
  }
}

/**
 * Step 3 (DELETE): Tell the server to delete one expense by ID, then refresh the list.
 */
async function handleDeleteExpense(id) {
  setStatus('');

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE'
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete expense.');
    }

    setStatus('Expense deleted.', 'success');
    await loadExpenses();
  } catch (err) {
    setStatus(err.message, 'error');
  }
}

// Default the date picker to today's local date (YYYY-MM-DD).
const today = new Date();
const localDate = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, '0'),
  String(today.getDate()).padStart(2, '0')
].join('-');
dateInput.value = localDate;

// Connect the form submit event and load existing expenses as soon as the page opens.
expenseForm.addEventListener('submit', handleAddExpense);
loadExpenses();
