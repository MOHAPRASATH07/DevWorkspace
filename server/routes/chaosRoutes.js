import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import db from '../db.js'

const router = Router()

// PATCH /api/admin/chaos/toggle — must be BEFORE /:endpointId? or it gets swallowed
router.patch('/toggle', (req, res) => {
  const global = db.prepare('SELECT * FROM chaos_config WHERE endpoint_id IS NULL').get()
  if (!global) {
    db.prepare('INSERT INTO chaos_config (id, endpoint_id, enabled) VALUES (?, NULL, 1)').run(uuidv4())
  } else {
    db.prepare('UPDATE chaos_config SET enabled=? WHERE endpoint_id IS NULL')
      .run(global.enabled ? 0 : 1)
  }
  const updated = db.prepare('SELECT * FROM chaos_config WHERE endpoint_id IS NULL').get()
  res.json({ enabled: updated.enabled === 1 })
})

// GET /api/admin/chaos/:endpointId?
router.get('/:endpointId?', (req, res) => {
  const { endpointId } = req.params
  const row = endpointId
    ? db.prepare('SELECT * FROM chaos_config WHERE endpoint_id = ?').get(endpointId)
    : db.prepare('SELECT * FROM chaos_config WHERE endpoint_id IS NULL').get()

  if (!row) return res.json(null)
  res.json({
    ...row,
    error_codes:     row.error_codes     ? JSON.parse(row.error_codes)     : [],
    custom_failures: row.custom_failures ? JSON.parse(row.custom_failures) : [],
  })
})

// POST /api/admin/chaos/:endpointId?  — upsert
router.post('/:endpointId?', (req, res) => {
  const { endpointId } = req.params
  const {
    enabled = 0,
    delay_min_ms = 0, delay_max_ms = 0,
    error_rate = 0, error_codes = [],
    rate_limit_requests = null, rate_limit_window_seconds = null,
    timeout_chance = 0, custom_failures = [],
  } = req.body

  const errorCodesStr     = JSON.stringify(error_codes)
  const customFailuresStr = JSON.stringify(custom_failures)

  const existing = endpointId
    ? db.prepare('SELECT id FROM chaos_config WHERE endpoint_id = ?').get(endpointId)
    : db.prepare('SELECT id FROM chaos_config WHERE endpoint_id IS NULL').get()

  if (existing) {
    db.prepare(`
      UPDATE chaos_config SET
        enabled=?, delay_min_ms=?, delay_max_ms=?, error_rate=?,
        error_codes=?, rate_limit_requests=?, rate_limit_window_seconds=?,
        timeout_chance=?, custom_failures=?
      WHERE id=?
    `).run(
      enabled ? 1 : 0, delay_min_ms, delay_max_ms, error_rate,
      errorCodesStr, rate_limit_requests, rate_limit_window_seconds,
      timeout_chance, customFailuresStr, existing.id
    )
  } else {
    db.prepare(`
      INSERT INTO chaos_config
        (id, endpoint_id, enabled, delay_min_ms, delay_max_ms, error_rate,
         error_codes, rate_limit_requests, rate_limit_window_seconds,
         timeout_chance, custom_failures)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      uuidv4(), endpointId || null, enabled ? 1 : 0,
      delay_min_ms, delay_max_ms, error_rate,
      errorCodesStr, rate_limit_requests, rate_limit_window_seconds,
      timeout_chance, customFailuresStr
    )
  }

  const row = endpointId
    ? db.prepare('SELECT * FROM chaos_config WHERE endpoint_id = ?').get(endpointId)
    : db.prepare('SELECT * FROM chaos_config WHERE endpoint_id IS NULL').get()

  res.json(row)
})

export default router
