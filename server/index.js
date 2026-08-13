import express from 'express'
import cors from 'cors'
import db from './db.js'
import adminRoutes from './routes/adminRoutes.js'
import stateRoutes from './routes/stateRoutes.js'
import chaosRoutes from './routes/chaosRoutes.js'
import notesRoutes from './routes/notesRoutes.js'
import searchRoutes from './routes/searchRoutes.js'
import historyRoutes from './routes/historyRoutes.js'
import diffRoutes from './routes/diffRoutes.js'
import exportRoutes from './routes/exportRoutes.js'
import mockRouter from './routes/mockRouter.js'
import requestRecorder from './middleware/requestRecorder.js'
import chaosMiddleware from './middleware/chaosMiddleware.js'
import statefulMockMiddleware from './middleware/statefulMockMiddleware.js'

const app = express()
const PORT = 3000

app.use(cors())
app.use(express.json())
app.use('/api/admin', adminRoutes)
app.use('/api/admin/stateful', stateRoutes)
app.use('/api/admin/chaos', chaosRoutes)
app.use('/api/admin/notes', notesRoutes)
app.use('/api/admin/search', searchRoutes)
app.use('/api/admin/history', historyRoutes)
app.use('/api/admin/diff', diffRoutes)
app.use('/api/admin/export', exportRoutes)
app.use(requestRecorder)
app.use(chaosMiddleware)
app.use(statefulMockMiddleware)

app.get('/api/health', (req, res) => {
  try {
    const row = db.prepare("SELECT datetime('now') as timestamp").get()
    res.json({ status: 'ok', database: 'connected', timestamp: row.timestamp })
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'disconnected', timestamp: new Date().toISOString() })
  }
})

// Mock router must be LAST — catches everything not matched above
app.use('/', mockRouter)

app.listen(PORT, () => {
  console.log(`DevWorkspace server running on http://localhost:${PORT}`)
})
