import { Router } from 'express'
import db from '../db.js'
import { replaceTemplateVariables } from '../utils/templateEngine.js'

const router = Router()

// Matches ANY method + path against mock_endpoints table
router.all('*', (req, res) => {
  const method = req.method.toUpperCase()
  const path   = req.path

  const endpoint = db
    .prepare('SELECT * FROM mock_endpoints WHERE method = ? AND path = ?')
    .get(method, path)

  if (!endpoint) {
    return res.status(404).json({
      error: 'No mock endpoint found',
      method,
      path
    })
  }

  const delay = endpoint.delay_ms || 0

  setTimeout(() => {
    let body = endpoint.response_body || '{}'

    // Run template substitutions
    body = replaceTemplateVariables(body, req)

    // Parse to object so Express sets Content-Type: application/json correctly
    let parsed
    try {
      parsed = JSON.parse(body)
    } catch {
      // If somehow invalid after substitution, return as plain text
      return res.status(endpoint.status_code).send(body)
    }

    res.status(endpoint.status_code).json(parsed)
  }, delay)
})

export default router
