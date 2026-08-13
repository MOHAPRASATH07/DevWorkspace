import { v4 as uuidv4 } from 'uuid'
import db from '../db.js'
import { replaceTemplateVariables } from '../utils/templateEngine.js'

// ── shared helpers ─────────────────────────────────────────────────────────

function getStatefulConfig(endpointId) {
  return db.prepare(
    'SELECT * FROM stateful_mocks WHERE endpoint_id = ? AND enabled = 1'
  ).get(endpointId)
}

function getState(smId) {
  const row = db.prepare(
    'SELECT state_data FROM mock_state WHERE stateful_mock_id = ? ORDER BY updated_at DESC LIMIT 1'
  ).get(smId)
  if (!row) return null
  try { return JSON.parse(row.state_data) } catch { return null }
}

function setState(smId, data) {
  const existing = db.prepare(
    'SELECT id FROM mock_state WHERE stateful_mock_id = ?'
  ).get(smId)
  const str = JSON.stringify(data)
  if (existing) {
    db.prepare(
      "UPDATE mock_state SET state_data=?, updated_at=datetime('now') WHERE stateful_mock_id=?"
    ).run(str, smId)
  } else {
    db.prepare(
      'INSERT INTO mock_state (id, stateful_mock_id, session_id, state_data) VALUES (?,?,?,?)'
    ).run(uuidv4(), smId, uuidv4(), str)
  }
}

function renderBody(raw, req) {
  try {
    return JSON.parse(replaceTemplateVariables(raw || '{}', req))
  } catch { return {} }
}

function extractToken(req) {
  const auth = req.headers['authorization'] || ''
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim()
  return req.query?.token || null
}

function isTokenValid(token) {
  const rows = db.prepare('SELECT state_data FROM mock_state').all()
  return rows.some(r => {
    try { return JSON.parse(r.state_data).token === token } catch { return false }
  })
}

// ── middleware ─────────────────────────────────────────────────────────────

export default function statefulMockMiddleware(req, res, next) {
  const method = req.method.toUpperCase()
  const path   = req.path

  const endpoint = db.prepare(
    'SELECT * FROM mock_endpoints WHERE method = ? AND path = ?'
  ).get(method, path)
  if (!endpoint) return next()

  const sm = getStatefulConfig(endpoint.id)
  if (!sm) return next()

  const cfg = sm.state_config ? (() => { try { return JSON.parse(sm.state_config) } catch { return {} } })() : {}

  // ── LOGIN ──────────────────────────────────────────────────────────────
  if (sm.state_type === 'login') {
    const token     = uuidv4()
    const sessionId = uuidv4()
    // Store token in its own row keyed by sessionId
    db.prepare(
      'INSERT INTO mock_state (id, stateful_mock_id, session_id, state_data) VALUES (?,?,?,?)'
    ).run(uuidv4(), sm.id, sessionId, JSON.stringify({ token, sessionId }))

    const body      = renderBody(endpoint.response_body, req)
    body.token      = token
    body.session_id = sessionId
    return res.status(endpoint.status_code).json(body)
  }

  // ── PROTECTED ──────────────────────────────────────────────────────────
  if (sm.state_type === 'protected') {
    const token = extractToken(req)
    if (!token)
      return res.status(401).json({ error: 'Unauthorized', message: 'Missing token' })
    if (!isTokenValid(token))
      return res.status(401).json({ error: 'Unauthorized', message: 'Invalid or expired token' })
    return next()
  }

  // ── COUNTER ────────────────────────────────────────────────────────────
  // Increments on every request. Resets when it hits `limit` (default: never).
  if (sm.state_type === 'counter') {
    const limit   = cfg.limit ? Number(cfg.limit) : null
    const current = getState(sm.id)
    let   count   = (current?.count ?? 0) + 1
    if (limit && count > limit) count = cfg.reset_to ? Number(cfg.reset_to) : 1
    setState(sm.id, { count })

    const body  = renderBody(endpoint.response_body, req)
    body.count  = count
    if (limit) body.limit = limit
    return res.status(endpoint.status_code).json(body)
  }

  // ── STORE ──────────────────────────────────────────────────────────────
  // POST/PUT/PATCH → merge req.body into store, return merged store
  // GET/DELETE     → return current store as-is
  if (sm.state_type === 'store') {
    const current = getState(sm.id) ?? {}
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      const incoming = req.body && typeof req.body === 'object' ? req.body : {}
      const merged   = { ...current, ...incoming }
      setState(sm.id, merged)
      return res.status(endpoint.status_code).json(merged)
    }
    // GET — return store, merged with configured response body
    const body = { ...renderBody(endpoint.response_body, req), ...current }
    return res.status(endpoint.status_code).json(body)
  }

  // ── TOGGLE ─────────────────────────────────────────────────────────────
  // Alternates between two response bodies on each request.
  // state_config.responses = [ {...}, {...} ]
  if (sm.state_type === 'toggle') {
    const responses = cfg.responses ?? []
    if (responses.length < 2) {
      return res.status(500).json({ error: 'Toggle requires 2 responses in config' })
    }
    const current = getState(sm.id)
    const nextIdx = current?.index === 0 ? 1 : 0
    setState(sm.id, { index: nextIdx })
    return res.status(endpoint.status_code).json(responses[nextIdx])
  }

  // ── SEQUENCE ───────────────────────────────────────────────────────────
  // Cycles through an ordered array of responses, one per request.
  // state_config.responses = [ {...}, {...}, {...} ]
  // state_config.loop = true|false (default true)
  if (sm.state_type === 'sequence') {
    const responses = cfg.responses ?? []
    if (responses.length === 0) {
      return res.status(500).json({ error: 'Sequence requires at least 1 response in config' })
    }
    const current  = getState(sm.id)
    const loop     = cfg.loop !== false
    const lastIdx  = responses.length - 1
    let   idx      = (current?.index ?? -1) + 1
    if (idx > lastIdx) idx = loop ? 0 : lastIdx
    setState(sm.id, { index: idx })

    const body = { ...responses[idx], _sequence: { step: idx + 1, total: responses.length } }
    return res.status(endpoint.status_code).json(body)
  }

  next()
}
