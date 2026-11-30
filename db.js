// db.js — Sets up the local SQLite database and provides helper functions to read/write expenses.

const path = require('path');
const Database = require('better-sqlite3');

// Store the database in a single file ("expenses.db") inside the project folder.
// Using __dirname ensures it always points here, no matter what folder you run Node from.
const dbPath = path.join(__dirname, 'expenses.db');
const db = new Database(dbPath);

// Enable Write-Ahead Logging (WAL) for better reliability and performance in SQLite.
db.pragma('journal_mode = WAL');

// Create the "expenses" table the very first time the server runs.
// IF NOT EXISTS means running this again later is completely safe and won't erase data.
db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT, -- Unique ID assigned automatically (1, 2, 3...)
    title TEXT NOT NULL,                  -- Description of the expense (e.g., "Coffee")
    amount REAL NOT NULL,                 -- Cost as a decimal number (e.g., 4.50)
    category TEXT NOT NULL,               -- Group like "Food", "Transport", "Bills"
    date TEXT NOT NULL,                   -- Date stored as "YYYY-MM-DD"
    created_at TEXT DEFAULT CURRENT_TIMESTAMP -- Timestamp when the row was saved
  )
`);

// Prepared statements compile SQL queries once so they run fast and safely.
// The "?" symbols are placeholders that safely prevent SQL injection attacks.
const selectAllStmt = db.prepare(`
  SELECT id, title, amount, category, date, created_at
  FROM expenses
  ORDER BY date DESC, id DESC
`);

const selectByIdStmt = db.prepare(`
  SELECT id, title, amount, category, date, created_at
  FROM expenses
  WHERE id = ?
`);

const insertStmt = db.prepare(`
  INSERT INTO expenses (title, amount, category, date)
  VALUES (?, ?, ?, ?)
`);

const deleteStmt = db.prepare(`
  DELETE FROM expenses
  WHERE id = ?
`);

/**
 * Returns every saved expense, newest first.
 */
function getAllExpenses() {
  return selectAllStmt.all();
}

/**
 * Saves a new expense row and returns the complete saved record (including its new id).
 */
function addExpense({ title, amount, category, date }) {
  const result = insertStmt.run(title, amount, category, date);
  return selectByIdStmt.get(result.lastInsertRowid);
}

/**
 * Deletes an expense by id. Returns true if a row was deleted, or false if not found.
 */
function deleteExpense(id) {
  const result = deleteStmt.run(id);
  return result.changes > 0;
}

module.exports = {
  getAllExpenses,
  addExpense,
  deleteExpense
};
