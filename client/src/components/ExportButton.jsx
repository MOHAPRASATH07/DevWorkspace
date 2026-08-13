import { useState } from 'react'
import { useToast } from '../context/ToastContext.jsx'

export default function ExportButton({ endpointCount }) {
  const [exporting, setExporting] = useState(false)
  const [error, setError]         = useState('')
  const toast                     = useToast()

  async function handleExport() {
    setExporting(true)
    setError('')
    try {
      const res = await fetch('/api/admin/export/server')
      if (!res.ok) { setError('Export failed'); toast?.('Export failed', 'error'); return }

      const text = await res.text()
      const blob = new Blob([text], { type: 'text/plain' })
      const url  = URL.createObjectURL(blob)

      const a    = document.createElement('a')
      a.href     = url
      a.download = 'devworkspace-mock-server.js'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast?.(`Exported ${endpointCount} endpoint${endpointCount !== 1 ? 's' : ''} as server.js`, 'success')
    } catch { setError('Network error'); toast?.('Network error', 'error') }
    finally { setExporting(false) }
  }

  return (
    <div className="export-bar">
      <div className="export-info">
        <span className="export-icon">📦</span>
        <span className="export-label">
          Ready to export
          <strong> {endpointCount} endpoint{endpointCount !== 1 ? 's' : ''}</strong>
          {' '}as a standalone server
        </span>
      </div>
      <div className="export-actions">
        {error && <span className="sp-msg sp-msg--err">{error}</span>}
        <button
          className="btn btn--primary"
          onClick={handleExport}
          disabled={exporting || endpointCount === 0}
        >
          {exporting ? 'Exporting…' : '⬇ Export server.js'}
        </button>
      </div>
    </div>
  )
}
