import { Router } from 'express'
import db from '../db.js'

const router = Router()

function escapeBacktick(str) {
  return (str ?? '').replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')
}

function generateServerCode(endpoints) {
  const routes = endpoints.map(ep => {
    const method  = ep.method.toLowerCase()
    const path    = ep.path
    const status  = ep.status_code ?? 200
    const delay   = ep.delay_ms   ?? 0
    const body    = ep.response_body ? escapeBacktick(ep.response_body) : '{}'
    const desc    = ep.description ? ` // ${ep.description}` : ''

    if (delay > 0) {
      return `
// ${ep.method} ${path}${desc}
app.${method}('${path}', (req, res) => {
  setTimeout(() => {
    res.status(${status}).json(${body === '{}' ? '{}' : `JSON.parse(\`${body}\`)`});
  }, ${delay});
});`
    }

    return `
// ${ep.method} ${path}${desc}
app.${method}('${path}', (req, res) => {
  res.status(${status}).json(${body === '{}' ? '{}' : `JSON.parse(\`${body}\`)`});
});`
  }).join('\n')

  const exportedAt = new Date().toISOString()

  return `// ============================================================
// DevWorkspace — Standalone Mock Server
// Exported: ${exportedAt}
// Endpoints: ${endpoints.length}
//
// Usage:
//   npm install express
//   node devworkspace-mock-server.js
// ============================================================

import express from 'express'

const app  = express()
const PORT = process.env.PORT || 3000

app.use(express.json())
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,PATCH,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})
${routes}

app.use((req, res) => {
  res.status(404).json({ error: 'No mock endpoint found', method: req.method, path: req.path })
})

app.listen(PORT, () => {
  console.log(\`Mock server running on http://localhost:\${PORT}\`)
  console.log('Endpoints:')
${endpoints.map(ep => `  console.log('  ${ep.method.padEnd(7)} ${ep.path}')`).join('\n')}
})
`
}

// GET /api/admin/export/server
router.get('/server', (req, res) => {
  const endpoints = db.prepare(
    'SELECT * FROM mock_endpoints ORDER BY created_at ASC'
  ).all()

  const code = generateServerCode(endpoints)

  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename=devworkspace-mock-server.js')
  res.send(code)
})

export default router
