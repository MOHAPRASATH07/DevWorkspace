import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import db from '../db.js'

const router = Router()

// GET /api/admin/stateful/:endpointId — get config
router.get('/:endpointId', (req, res) => {
  const row = db.prepare(
    'SELECT * FROM stateful_mocks WHERE endpoint_id = ?'
  ).get(req.params.endpointId)

  if (!row) return res.json(null)
  res.json({
    ...row,
    state_config: row.state_config ? JSON.parse(row.state_config) : null,
  })
})

// GET /api/admin/stateful/:endpointId/state — peek at current runtime state
router.get('/:endpointId/state', (req, res) => {
  const sm = db.prepare(
    'SELECT * FROM stateful_mocks WHERE endpoint_id = ?'
  ).get(req.params.endpointId)
  if (!sm) return res.json(null)

  const rows = db.prepare(
    'SELECT state_data, updated_at FROM mock_state WHERE stateful_mock_id = ? ORDER BY updated_at DESC'
  ).all(sm.id)

  const parsed = rows.map(r => {
    try { return { data: JSON.parse(r.state_data), updated_at: r.updated_at } }
    catch { return { data: r.state_data, updated_at: r.updated_at } }
  })

  res.json({ state_type: sm.state_type, entries: parsed })
})

// POST /api/admin/stateful/:endpointId — upsert config
router.post('/:endpointId', (req, res) => {
  const { endpointId } = req.params
  const { state_type, state_config, enabled = 1 } = req.body

  const endpoint = db.prepare('SELECT id FROM mock_endpoints WHERE id = ?').get(endpointId)
  if (!endpoint) return res.status(404).json({ error: 'Endpoint not found' })

  const existing  = db.prepare('SELECT id FROM stateful_mocks WHERE endpoint_id = ?').get(endpointId)
  const configStr = state_config ? JSON.stringify(state_config) : null

  if (existing) {
    db.prepare(
      'UPDATE stateful_mocks SET state_type=?, state_config=?, enabled=? WHERE endpoint_id=?'
    ).run(state_type, configStr, enabled ? 1 : 0, endpointId)
  } else {
    db.prepare(
      'INSERT INTO stateful_mocks (id, endpoint_id, state_type, state_config, enabled) VALUES (?,?,?,?,?)'
    ).run(uuidv4(), endpointId, state_type, configStr, enabled ? 1 : 0)
  }

  const row = db.prepare('SELECT * FROM stateful_mocks WHERE endpoint_id = ?').get(endpointId)
  res.json({ ...row, state_config: row.state_config ? JSON.parse(row.state_config) : null })
})

// DELETE /api/admin/stateful/:endpointId/reset — wipe runtime state (not config)
router.delete('/:endpointId/reset', (req, res) => {
  const sm = db.prepare(
    'SELECT id FROM stateful_mocks WHERE endpoint_id = ?'
  ).get(req.params.endpointId)
  if (!sm) return res.status(404).json({ error: 'No stateful config for this endpoint' })

  db.prepare('DELETE FROM mock_state WHERE stateful_mock_id = ?').run(sm.id)
  res.json({ success: true })
})

export default router
