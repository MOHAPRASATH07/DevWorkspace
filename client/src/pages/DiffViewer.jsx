import { useState, useEffect } from 'react'
import DiffView from '../components/DiffView.jsx'

export default function DiffViewer() {
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [rowA, setRowA]       = useState(null)
  const [rowB, setRowB]       = useState(null)

  // Load from sessionStorage whenever this page is shown
  useEffect(() => {
    const a = sessionStorage.getItem('diff_a')
    const b = sessionStorage.getItem('diff_b')
    if (!a || !b) return
    const parsedA = JSON.parse(a)
    const parsedB = JSON.parse(b)
    setRowA(parsedA)
    setRowB(parsedB)
    runDiff(parsedA.id, parsedB.id)
  }, [])

  async function runDiff(idA, idB) {
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/admin/diff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestIdA: idA, requestIdB: idB })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Diff failed'); return }
      setResult(data)
      setRowA(data.a)
      setRowB(data.b)
    } catch { setError('Network error') }
    finally { setLoading(false) }
  }

  function handleClear() {
    sessionStorage.removeItem('diff_a')
    sessionStorage.removeItem('diff_b')
    setResult(null); setRowA(null); setRowB(null); setError('')
  }

  const { summary } = result ?? {}
  const totalChanges = summary ? summary.added + summary.removed + summary.changed : 0

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2>Diff Viewer</h2>
          <p className="page-subtitle">Compare two recorded requests side-by-side</p>
        </div>
        {result && (
          <button className="btn btn--ghost btn--sm" onClick={handleClear}>✕ Clear</button>
        )}
      </div>

      {!rowA && !loading && (
        <div className="empty-state">
          <div className="empty-state__icon">⇄</div>
          <p className="empty-state__title">No requests selected</p>
          <p className="empty-state__desc">Go to History, check two rows, and click "⇄ Compare Selected".</p>
        </div>
      )}

      {loading && <p className="state-msg">Computing diff…</p>}
      {error   && <p className="ef-error">{error}</p>}

      {result && summary && (
        <>
          <div className="dv-summary">
            <span className="dv-summary-title">Diff Summary</span>
            {totalChanges === 0 ? (
              <span className="dv-summary-item dv-summary--equal">✓ Identical responses</span>
            ) : (
              <>
                {summary.added   > 0 && <span className="dv-summary-item dv-summary--added">+{summary.added} added</span>}
                {summary.removed > 0 && <span className="dv-summary-item dv-summary--removed">−{summary.removed} removed</span>}
                {summary.changed > 0 && <span className="dv-summary-item dv-summary--changed">~ {summary.changed} changed</span>}
              </>
            )}
          </div>

          <DiffView rowA={rowA} rowB={rowB} diff={result.diff} />
        </>
      )}
    </div>
  )
}
