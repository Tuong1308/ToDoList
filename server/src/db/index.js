/**
 * Simple JSON-file-based data storage layer.
 *
 * Why a JSON file instead of a real DBMS (MySQL/Postgres/SQLite...):
 * - No extra service to install/run -> "npm install && npm run dev" just works.
 * - Fits the scope of this test project (no complex transactions, no heavy concurrent writes).
 *
 * All reads/writes are isolated in this module. To swap in SQLite/MySQL/MongoDB
 * for a production environment, just rewrite this module without touching the
 * controllers/routes above it.
 */
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "..", "data");
const DATA_FILE = path.join(DATA_DIR, "todos.json");

// Make sure the data directory + file exist before reading/writing.
function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ todos: [] }, null, 2), "utf-8");
  }
}

function readData() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.todos)) {
      return { todos: [] };
    }
    return parsed;
  } catch (err) {
    // File is corrupted/not valid JSON -> don't crash the server,
    // return empty data and log so we know something went wrong.
    console.error("[db] Unable to read the data file, resetting to empty:", err.message);
    return { todos: [] };
  }
}

function writeData(data) {
  ensureDataFile();
  // Write to a temp file then rename, to reduce the risk of data loss from a partial write.
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmpFile, DATA_FILE);
}

module.exports = { readData, writeData, DATA_FILE };
