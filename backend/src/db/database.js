const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const fs = require("fs");

const DATA_DIR = path.join(__dirname, "../../data");
const DB_PATH  = path.join(DATA_DIR, "tasks.db");

// Auto-create data directory
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error("❌ Could not open database:", err.message);
    process.exit(1);
  }
  console.log("✅ Database connected:", DB_PATH);
});

// Enable WAL mode + foreign keys
db.serialize(() => {
  db.run("PRAGMA journal_mode = WAL");
  db.run("PRAGMA foreign_keys = ON");

  // Auto-create tasks table
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT    NOT NULL,
      description TEXT    DEFAULT '',
      completed   INTEGER DEFAULT 0,
      priority    TEXT    DEFAULT 'medium' CHECK(priority IN ('low','medium','high')),
      due_date    TEXT    DEFAULT NULL,
      created_at  TEXT    DEFAULT (datetime('now'))
    )
  `, (err) => {
    if (err) console.error("❌ Table creation error:", err.message);
    else console.log("✅ Tasks table ready");
  });
});

// Promise wrappers so controllers can use async/await
db.asyncGet = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)))
  );

db.asyncAll = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)))
  );

db.asyncRun = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    })
  );

module.exports = db;
