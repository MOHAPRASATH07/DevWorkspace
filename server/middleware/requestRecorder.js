import { v4 as uuidv4 } from 'uuid'
import db from '../db.js'

const SESSION_TIMEOUT_MS = 30 * 60 * 1000

// Lazy-initialised prepared statements (compiled on first request, not at import time)
let stmts = null
function getStmts() {
  if (stmts) return stmts
  stmts = {
    findEndpoint:  db.prepare('SELECT id FROM mock_endpoints WHERE method = ? AND path = ?'),
    lastRequest:   db.prepare('SELECT session_id, timestamp FROM request_history ORDER BY timestamp DESC LIMIT 1'),
    insertHistory: db.prepare(`
      INSERT INTO request_history
        (id, endpoint_id, session_id, method, url, headers, query_params, body, status_code, response_time_ms, timestamp)
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `),
    countHistory:  db.prepare('SELECT COUNT(*) as cnt FROM request_history'),
    deleteOldest:  db.prepare('DELETE FROM request_history WHERE id IN (SELECT id FROM request_history ORDER BY timestamp ASC LIMIT ?)'),
  }
  return stmts
}

function resolveSessionId(s) {
  const last = s.lastRequest.get()
  if (last) {
    const elapsed = Date.now() - new Date(last.timestamp + 'Z').getTime()
    if (elapsed < SESSION_TIMEOUT_MS) return last.session_id
  }
  return uuidv4()
}

export default function requestRecorder(req, res, next) {
  const method = req.method.toUpperCase()
  const path   = req.path

  const s        = getStmts()
  const endpoint = s.findEndpoint.get(method, path)
  if (!endpoint) return next()

  const startTime = Date.now()
  const sessionId = resolveSessionId(s)
  const requestId = uuidv4()

  res.on('finish', () => {
    const responseTimeMs = Date.now() - startTime
    const bodyStr = req.body && Object.keys(req.body).length
      ? JSON.stringify(req.body)
      : null

    try {
      s.insertHistory.run(
        requestId, endpoint.id, sessionId,
        method, req.originalUrl,
        JSON.stringify(req.headers),
        JSON.stringify(req.query),
        bodyStr,
        res.statusCode,
        responseTimeMs
      )
      const { cnt } = s.countHistory.get()
      if (cnt > 1000) s.deleteOldest.run(cnt - 1000)
    } catch (err) {
      console.error('[requestRecorder] DB write failed:', err.message)
    }
  })

  next()
}
