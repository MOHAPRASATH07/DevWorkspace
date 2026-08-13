import { Router } from 'express'
import db from '../db.js'

const router = Router()

// GET /api/admin/search?q=term
router.get('/', (req, res) => {
  const q = (req.query.q || '').trim()
  if (!q) return res.json({ endpoints: [], notes: [], history: [] })

  const like = `%${q}%`

  const endpoints = db.prepare(`
    SELECT id, method, path, status_code, description, created_at
    FROM mock_endpoints
    WHERE path LIKE ? OR description LIKE ?
    ORDER BY created_at DESC LIMIT 20
  `).all(like, like)

  const notes = db.prepare(`
    SELECT n.id, n.note, n.created_at, n.endpoint_id,
           e.method, e.path
    FROM api_notes n
    LEFT JOIN mock_endpoints e ON e.id = n.endpoint_id
    WHERE n.note LIKE ?
    ORDER BY n.created_at DESC LIMIT 20
  `).all(like)

  const history = db.prepare(`
    SELECT id, method, url, status_code, response_time_ms, timestamp
    FROM request_history
    WHERE url LIKE ?
    ORDER BY timestamp DESC LIMIT 20
  `).all(like)

  res.json({ endpoints, notes, history })
})

export default router
