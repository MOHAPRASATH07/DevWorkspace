import { Router } from 'express'
import db from '../db.js'
import { deepDiff } from '../utils/jsonDiff.js'

const router = Router()

function safeParse(str) {
  if (!str) return null
  try { return JSON.parse(str) } catch { return str }
}

// POST /api/admin/diff
router.post('/', (req, res) => {
  const { requestIdA, requestIdB } = req.body

  if (!requestIdA || !requestIdB) {
    return res.status(400).json({ error: 'requestIdA and requestIdB are required' })
  }

  const rowA = db.prepare('SELECT * FROM request_history WHERE id = ?').get(requestIdA)
  const rowB = db.prepare('SELECT * FROM request_history WHERE id = ?').get(requestIdB)

  if (!rowA) return res.status(404).json({ error: `Request ${requestIdA} not found` })
  if (!rowB) return res.status(404).json({ error: `Request ${requestIdB} not found` })

  // Parse all JSON fields for both rows
  const parseRow = r => ({
    ...r,
    headers:      safeParse(r.headers),
    query_params: safeParse(r.query_params),
    body:         safeParse(r.body),
  })

  const a = parseRow(rowA)
  const b = parseRow(rowB)

  // Diff the response-relevant fields
  const bodyDiff        = deepDiff(a.body        ?? {}, b.body        ?? {})
  const queryDiff       = deepDiff(a.query_params ?? {}, b.query_params ?? {})
  const headersDiff     = deepDiff(a.headers      ?? {}, b.headers      ?? {})

  const summary = {
    added:   Object.keys(bodyDiff.added).length   + Object.keys(queryDiff.added).length,
    removed: Object.keys(bodyDiff.removed).length + Object.keys(queryDiff.removed).length,
    changed: Object.keys(bodyDiff.changed).length + Object.keys(queryDiff.changed).length,
  }

  res.json({
    a, b,
    diff: { body: bodyDiff, query_params: queryDiff, headers: headersDiff },
    summary,
  })
})

export default router
