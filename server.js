// server.js — The Node.js + Express backend server.
// It serves the frontend files (once created) and provides JSON API routes for expenses.

const path = require('path');
const express = require('express');
const { getAllExpenses, addExpense, deleteExpense } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Middleware: Parse incoming JSON data in request bodies (used by POST /api/expenses).
// Without this, req.body would be undefined.
app.use(express.json());

// 2. Middleware: Serve static frontend files (HTML, CSS, JS) from the "public" folder.
// When you visit http://localhost:3000, Express looks inside "public/" for index.html.
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Validates and cleans user input when creating a new expense.
 * Returns either { error: string } or { data: { title, amount, category, date } }.
 */
function validateExpenseInput(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const category = typeof body?.category === 'string' ? body.category.trim() : '';
  const date = typeof body?.date === 'string' ? body.date.trim() : '';
  const amount = Number(body?.amount);

  if (!title) {
    return { error: 'Title is required.' };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'Amount must be a number greater than 0.' };
  }
  if (!category) {
    return { error: 'Category is required.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: 'Date must be in YYYY-MM-DD format.' };
  }

  // Round amount to 2 decimal places to avoid floating-point surprises.
  return {
    data: {
      title,
      amount: Math.round(amount * 100) / 100,
      category,
      date
    }
  };
}

// --- API Routes ---

// GET /api/expenses — Fetch all expenses from SQLite and send them as JSON.
app.get('/api/expenses', (req, res) => {
  try {
    const expenses = getAllExpenses();
    res.json(expenses);
  } catch (err) {
    console.error('Error fetching expenses:', err);
    res.status(500).json({ error: 'Failed to load expenses.' });
  }
});

// POST /api/expenses — Receive a new expense from the browser and save it in SQLite.
app.post('/api/expenses', (req, res) => {
  const { error, data } = validateExpenseInput(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    const created = addExpense(data);
    // 201 Created tells the browser a new record was successfully stored.
    res.status(201).json(created);
  } catch (err) {
    console.error('Error saving expense:', err);
    res.status(500).json({ error: 'Failed to save expense.' });
  }
});

// DELETE /api/expenses/:id — Remove one expense matching the ID in the URL.
app.delete('/api/expenses/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid expense ID.' });
  }

  try {
    const removed = deleteExpense(id);
    if (!removed) {
      return res.status(404).json({ error: 'Expense not found.' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Error deleting expense:', err);
    res.status(500).json({ error: 'Failed to delete expense.' });
  }
});

// Start listening for HTTP requests from the browser.
app.listen(PORT, () => {
  console.log(`Expense Tracker server running at http://localhost:${PORT}`);
});
