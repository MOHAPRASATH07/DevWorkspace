import { v4 as uuidv4 } from 'uuid'
import db from '../db.js'

function getChaosConfig(endpointId) {
  // Per-endpoint config takes priority over global
  if (endpointId) {
    const perEndpoint = db.prepare(
      'SELECT * FROM chaos_config WHERE endpoint_id = ? AND enabled = 1'
    ).get(endpointId)
    if (perEndpoint) return perEndpoint
  }
  return db.prepare(
    'SELECT * FROM chaos_config WHERE endpoint_id IS NULL AND enabled = 1'
  ).get()
}

function parseJson(str, fallback) {
  if (!str) return fallback
  try { return JSON.parse(str) } catch { return fallback }
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function checkRateLimit(endpointId, clientId, limitReqs, windowSecs) {
  const windowMs    = windowSecs * 1000
  const windowStart = new Date(Date.now() - windowMs).toISOString()

  const tracker = db.prepare(
    'SELECT * FROM rate_limit_tracker WHERE endpoint_id = ? AND client_id = ?'
  ).get(endpointId, clientId)

  if (!tracker) {
    db.prepare(`
      INSERT INTO rate_limit_tracker (id, endpoint_id, client_id, request_count, window_start)
      VALUES (?, ?, ?, 1, datetime('now'))
    `).run(uuidv4(), endpointId, clientId)
    return false // not limited
  }

  // Check if window has expired — reset if so
  const trackerStart = new Date(tracker.window_start + 'Z').getTime()
  if (Date.now() - trackerStart > windowMs) {
    db.prepare(`
      UPDATE rate_limit_tracker SET request_count=1, window_start=datetime('now')
      WHERE endpoint_id=? AND client_id=?
    `).run(endpointId, clientId)
    return false
  }

  // Within window — increment and check
  const newCount = tracker.request_count + 1
  db.prepare(`
    UPDATE rate_limit_tracker SET request_count=? WHERE endpoint_id=? AND client_id=?
  `).run(newCount, endpointId, clientId)

  return newCount > limitReqs
}

export default function chaosMiddleware(req, res, next) {
  const method = req.method.toUpperCase()
  const path   = req.path

  const endpoint = db.prepare(
    'SELECT * FROM mock_endpoints WHERE method = ? AND path = ?'
  ).get(method, path)

  if (!endpoint) return next()

  const chaos = getChaosConfig(endpoint.id)
  if (!chaos) return next()

  const errorCodes = parseJson(chaos.error_codes, [500])
  const clientId   = req.ip || 'unknown'

  // ── 1. Rate limiting (checked first — no delay before rejecting) ──────
  if (chaos.rate_limit_requests && chaos.rate_limit_window_seconds) {
    const limited = checkRateLimit(
      endpoint.id, clientId,
      chaos.rate_limit_requests,
      chaos.rate_limit_window_seconds
    )
    if (limited) {
      return res.status(429).json({
        error: 'Too Many Requests',
        message: `Rate limit: ${chaos.rate_limit_requests} requests per ${chaos.rate_limit_window_seconds}s`,
        chaos: true
      })
    }
  }

  // ── 2. Error injection ────────────────────────────────────────────────
  if (chaos.error_rate > 0 && Math.random() < chaos.error_rate) {
    const codes  = errorCodes.length ? errorCodes : [500]
    const status = codes[Math.floor(Math.random() * codes.length)]
    return res.status(status).json({
      error: 'Chaos Error',
      message: `Injected ${status} error (chaos mode)`,
      chaos: true
    })
  }

  // ── 3. Random delay ───────────────────────────────────────────────────
  const delayMin = chaos.delay_min_ms || 0
  const delayMax = chaos.delay_max_ms || 0
  if (delayMax > 0) {
    const delay = randomInt(delayMin, delayMax)
    return setTimeout(next, delay)
  }

  next()
}
