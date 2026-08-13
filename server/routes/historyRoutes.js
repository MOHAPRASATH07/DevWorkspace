import { Router } from 'express'
import db from '../db.js'

const router = Router()

function safeParse(str) {
  if (!str) return null
  try { return JSON.parse(str) } catch { return str }
}

// GET /api/admin/history/sessions
router.get('/sessions', (req, res) => {
  // Get all distinct session_ids ordered by their most recent request
  const sessionMeta = db.prepare(`
    SELECT
      session_id,
      MIN(timestamp) as started_at,
      MAX(timestamp) as last_at,
      COUNT(*)       as request_count
    FROM request_history
    WHERE session_id IS NOT NULL
    GROUP BY session_id
    ORDER BY last_at DESC
    LIMIT 50
  `).all()

  // For each session, fetch its requests in chronological order
  const sessions = sessionMeta.map(meta => {
    const requests = db.prepare(`
      SELECT * FROM request_history
      WHERE session_id = ?
      ORDER BY timestamp ASC
    `).all(meta.session_id).map(r => ({
      ...r,
      headers:      safeParse(r.headers),
      query_params: safeParse(r.query_params),
      body:         safeParse(r.body),
    }))

    return {
      session_id:    meta.session_id,
      started_at:    meta.started_at,
      last_at:       meta.last_at,
      request_count: meta.request_count,
      requests,
    }
  })

  res.json(sessions)
})

export default router
