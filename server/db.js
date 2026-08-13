import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { readFileSync, writeFileSync, existsSync } from 'fs'

const require    = createRequire(import.meta.url)
const initSqlJs  = require('sql.js')
const __dirname  = dirname(fileURLToPath(import.meta.url))
const DB_PATH    = join(__dirname, '../database/devworkspace.db')
const WASM_PATH  = join(__dirname, 'node_modules/sql.js/dist/sql-wasm.wasm')

// ── Bootstrap ──────────────────────────────────────────────────────────────
const SQL  = await initSqlJs({ wasmBinary: readFileSync(WASM_PATH) })
const data = existsSync(DB_PATH) ? readFileSync(DB_PATH) : null
const raw  = new SQL.Database(data)

raw.run('PRAGMA journal_mode = WAL;')
raw.run('PRAGMA foreign_keys = ON;')

// Persist to disk after every write
function persist() {
  writeFileSync(DB_PATH, Buffer.from(raw.export()))
}

// ── Schema ─────────────────────────────────────────────────────────────────
raw.run(`
  CREATE TABLE IF NOT EXISTS mock_endpoints (
    id TEXT PRIMARY KEY,
    method TEXT NOT NULL CHECK(method IN ('GET','POST','PUT','DELETE','PATCH')),
    path TEXT NOT NULL,
    status_code INTEGER DEFAULT 200,
    delay_ms INTEGER DEFAULT 0 CHECK(delay_ms >= 0 AND delay_ms <= 5000),
    response_body TEXT,
    description TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(method, path)
  );

  CREATE TABLE IF NOT EXISTS request_history (
    id TEXT PRIMARY KEY,
    endpoint_id TEXT,
    session_id TEXT,
    method TEXT,
    url TEXT,
    headers TEXT,
    query_params TEXT,
    body TEXT,
    status_code INTEGER,
    response_time_ms INTEGER,
    timestamp TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (endpoint_id) REFERENCES mock_endpoints(id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_history_session  ON request_history(session_id);
  CREATE INDEX IF NOT EXISTS idx_history_endpoint ON request_history(endpoint_id);

  CREATE TABLE IF NOT EXISTS api_notes (
    id TEXT PRIMARY KEY,
    endpoint_id TEXT NOT NULL,
    note TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (endpoint_id) REFERENCES mock_endpoints(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS endpoint_change_log (
    id TEXT PRIMARY KEY,
    endpoint_id TEXT NOT NULL,
    field_changed TEXT,
    old_value TEXT,
    new_value TEXT,
    changed_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (endpoint_id) REFERENCES mock_endpoints(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS stateful_mocks (
    id TEXT PRIMARY KEY,
    endpoint_id TEXT NOT NULL,
    state_type TEXT,
    state_config TEXT,
    enabled INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (endpoint_id) REFERENCES mock_endpoints(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS mock_state (
    id TEXT PRIMARY KEY,
    stateful_mock_id TEXT NOT NULL,
    session_id TEXT,
    state_data TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (stateful_mock_id) REFERENCES stateful_mocks(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chaos_config (
    id TEXT PRIMARY KEY,
    endpoint_id TEXT,
    enabled INTEGER DEFAULT 0,
    delay_min_ms INTEGER DEFAULT 0,
    delay_max_ms INTEGER DEFAULT 0,
    error_rate REAL DEFAULT 0,
    error_codes TEXT,
    rate_limit_requests INTEGER,
    rate_limit_window_seconds INTEGER,
    timeout_chance REAL DEFAULT 0,
    custom_failures TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (endpoint_id) REFERENCES mock_endpoints(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS rate_limit_tracker (
    id TEXT PRIMARY KEY,
    endpoint_id TEXT NOT NULL,
    client_id TEXT,
    request_count INTEGER DEFAULT 0,
    window_start TEXT,
    FOREIGN KEY (endpoint_id) REFERENCES mock_endpoints(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`)
persist()

// ── better-sqlite3-compatible wrapper ──────────────────────────────────────
// Exposes: db.prepare(sql).get(...), .all(...), .run(...)
//          db.exec(sql)
//          db.pragma(str)  — no-op shim (already set above)

function rowsToObjects(stmt) {
  const cols = stmt.getColumnNames()
  const rows = []
  while (stmt.step()) {
    const vals = stmt.get()
    const obj  = {}
    cols.forEach((c, i) => { obj[c] = vals[i] })
    rows.push(obj)
  }
  stmt.free()
  return rows
}

const db = {
  prepare(sql) {
    return {
      get(...params) {
        const stmt = raw.prepare(sql)
        stmt.bind(params)
        const rows = rowsToObjects(stmt)
        return rows[0] ?? null
      },
      all(...params) {
        const stmt = raw.prepare(sql)
        stmt.bind(params)
        return rowsToObjects(stmt)
      },
      run(...params) {
        raw.run(sql, params)
        persist()
        return { changes: raw.getRowsModified() }
      }
    }
  },
  exec(sql) {
    raw.run(sql)
    persist()
  },
  pragma() {},   // already applied above
}

export default db
