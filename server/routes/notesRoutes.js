import { Router } from 'express'
import { v4 as uuidv4 } from 'uuid'
import db from '../db.js'

const router = Router()

// GET /api/admin/notes/:endpointId — merged notes + change log, newest first
router.get('/:endpointId', (req, res) => {
  const { endpointId } = req.params

  const notes = db.prepare(
    'SELECT id, note as content, created_at as timestamp FROM api_notes WHERE endpoint_id = ?'
  ).all(endpointId).map(r => ({ ...r, type: 'note' }))

  const changes = db.prepare(
    'SELECT id, field_changed, old_value, new_value, changed_at as timestamp FROM endpoint_change_log WHERE endpoint_id = ?'
  ).all(endpointId).map(r => ({ ...r, type: 'change' }))

  const merged = [...notes, ...changes].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  )

  res.json(merged)
})

// POST /api/admin/notes/:endpointId — add manual note
router.post('/:endpointId', (req, res) => {
  const { endpointId } = req.params
  const { note } = req.body

  if (!note || !note.trim()) {
    return res.status(400).json({ error: 'note text is required' })
  }

  const endpoint = db.prepare('SELECT id FROM mock_endpoints WHERE id = ?').get(endpointId)
  if (!endpoint) return res.status(404).json({ error: 'Endpoint not found' })

  const id = uuidv4()
  db.prepare(
    'INSERT INTO api_notes (id, endpoint_id, note) VALUES (?, ?, ?)'
  ).run(id, endpointId, note.trim())

  const row = db.prepare('SELECT * FROM api_notes WHERE id = ?').get(id)
  res.status(201).json({ ...row, type: 'note' })
})

export default router
