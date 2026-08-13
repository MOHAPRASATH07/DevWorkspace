import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import db from '../db.js'

const router = Router()

const TRACKED_FIELDS = ['method', 'path', 'status_code', 'delay_ms', 'response_body', 'description']

// GET /api/admin/endpoints
router.get('/endpoints', (req, res) => {
  const rows = db.prepare('SELECT * FROM mock_endpoints ORDER BY created_at DESC').all()
  res.json(rows)
})

// POST /api/admin/endpoints
router.post('/endpoints', (req, res) => {
  const { method, path, status_code = 200, delay_ms = 0, response_body = '', description = '' } = req.body

  if (!method || !path) {
    return res.status(400).json({ error: 'method and path are required' })
  }

  const validMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
  if (!validMethods.includes(method)) {
    return res.status(400).json({ error: `method must be one of ${validMethods.join(', ')}` })
  }

  if (response_body) {
    try { JSON.parse(response_body) } catch {
      return res.status(400).json({ error: 'response_body must be valid JSON' })
    }
  }

  const id = uuidv4()
  try {
    db.prepare(`
      INSERT INTO mock_endpoints (id, method, path, status_code, delay_ms, response_body, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, method, path, status_code, delay_ms, response_body, description)

    const row = db.prepare('SELECT * FROM mock_endpoints WHERE id = ?').get(id)
    res.status(201).json(row)
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: `Endpoint ${method} ${path} already exists` })
    }
    res.status(500).json({ error: err.message })
  }
})

// PUT /api/admin/endpoints/:id
router.put('/endpoints/:id', (req, res) => {
  const { id } = req.params
  const existing = db.prepare('SELECT * FROM mock_endpoints WHERE id = ?').get(id)
  if (!existing) return res.status(404).json({ error: 'Endpoint not found' })

  const { method, path, status_code, delay_ms, response_body, description } = req.body

  if (response_body) {
    try { JSON.parse(response_body) } catch {
      return res.status(400).json({ error: 'response_body must be valid JSON' })
    }
  }

  const updated = {
    method:        method        ?? existing.method,
    path:          path          ?? existing.path,
    status_code:   status_code   ?? existing.status_code,
    delay_ms:      delay_ms      ?? existing.delay_ms,
    response_body: response_body ?? existing.response_body,
    description:   description   ?? existing.description,
  }

  try {
    db.prepare(`
      UPDATE mock_endpoints
      SET method=?, path=?, status_code=?, delay_ms=?, response_body=?, description=?, updated_at=datetime('now')
      WHERE id=?
    `).run(updated.method, updated.path, updated.status_code, updated.delay_ms, updated.response_body, updated.description, id)

    // Log each changed field
    const insertChange = db.prepare(`
      INSERT INTO endpoint_change_log (id, endpoint_id, field_changed, old_value, new_value)
      VALUES (?, ?, ?, ?, ?)
    `)
    for (const field of TRACKED_FIELDS) {
      const oldVal = String(existing[field] ?? '')
      const newVal = String(updated[field] ?? '')
      if (oldVal !== newVal) {
        insertChange.run(uuidv4(), id, field, oldVal, newVal)
      }
    }

    const row = db.prepare('SELECT * FROM mock_endpoints WHERE id = ?').get(id)
    res.json(row)
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: `Endpoint ${updated.method} ${updated.path} already exists` })
    }
    res.status(500).json({ error: err.message })
  }
})

// GET /api/admin/history
router.get('/history', (req, res) => {
  const { method, limit = 100, endpointId } = req.query
  let sql    = 'SELECT * FROM request_history WHERE 1=1'
  const params = []
  if (method)     { sql += ' AND method = ?';      params.push(method.toUpperCase()) }
  if (endpointId) { sql += ' AND endpoint_id = ?'; params.push(endpointId) }
  sql += ' ORDER BY timestamp DESC LIMIT ?'
  params.push(Number(limit))

  const rows = db.prepare(sql).all(...params).map(r => ({
    ...r,
    headers:      safeParse(r.headers),
    query_params: safeParse(r.query_params),
    body:         safeParse(r.body),
  }))
  res.json(rows)
})

function safeParse(str) {
  if (!str) return null
  try { return JSON.parse(str) } catch { return str }
}

// DELETE /api/admin/endpoints/:id
router.delete('/endpoints/:id', (req, res) => {
  const { id } = req.params
  const existing = db.prepare('SELECT id FROM mock_endpoints WHERE id = ?').get(id)
  if (!existing) return res.status(404).json({ error: 'Endpoint not found' })

  db.prepare('DELETE FROM mock_endpoints WHERE id = ?').run(id)
  res.json({ success: true })
})

// GET /api/admin/settings
router.get('/settings', (req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all()
  const settings = Object.fromEntries(rows.map(r => [r.key, r.value]))
  res.json(settings)
})

// PATCH /api/admin/settings
router.patch('/settings', (req, res) => {
  const entries = Object.entries(req.body)
  for (const [key, value] of entries) {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
      .run(key, String(value))
  }
  res.json({ success: true })
})

export default router
