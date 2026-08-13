import { useState, useMemo } from 'react'
import usePolling from '../hooks/usePolling.js'
import RequestLogRow from '../components/RequestLogRow.jsx'
import RequestDetailModal from '../components/RequestDetailModal.jsx'

const METHODS = ['ALL', 'GET', 'POST', 'PUT', 'DELETE', 'PATCH']

function SkeletonRow() {
  return (
    <tr>
      <td><div className="skeleton skeleton--sm" /></td>
      <td><div className="skeleton skeleton--badge" /></td>
      <td><div className="skeleton skeleton--path" /></td>
      <td><div className="skeleton skeleton--status" /></td>
      <td><div className="skeleton skeleton--sm" /></td>
      <td><div className="skeleton skeleton--sm" /></td>
    </tr>
  )
}

export default function History() {
  const [methodFilter, setMethodFilter] = useState('ALL')
  const [selected, setSelected]         = useState([])
  const [detailRow, setDetailRow]       = useState(null)

  const url = methodFilter === 'ALL'
    ? '/api/admin/history?limit=100'
    : `/api/admin/history?limit=100&method=${methodFilter}`

  const { data: rows, loading } = usePolling(url, 2000)

  const displayRows = useMemo(() => rows ?? [], [rows])

  function toggleCheck(id) {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  function handleCompare() {
    if (selected.length !== 2) return
    const [a, b] = selected.map(id => displayRows.find(r => r.id === id))
    // Store in sessionStorage for DiffViewer page to pick up
    sessionStorage.setItem('diff_a', JSON.stringify(a))
    sessionStorage.setItem('diff_b', JSON.stringify(b))
    window.dispatchEvent(new CustomEvent('navigate', { detail: 'diff' }))
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2>History</h2>
          <p className="page-subtitle">{displayRows.length} request{displayRows.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="history-toolbar">
          <select
            className="filter-select"
            value={methodFilter}
            onChange={e => { setMethodFilter(e.target.value); setSelected([]) }}
          >
            {METHODS.map(m => <option key={m}>{m}</option>)}
          </select>
          {selected.length === 2 && (
            <button className="btn btn--primary btn--sm" onClick={handleCompare}>
              ⇄ Compare Selected
            </button>
          )}
          {selected.length > 0 && selected.length !== 2 && (
            <span className="select-hint">Select exactly 2 rows to compare</span>
          )}
        </div>
      </div>

      {loading && (
        <div className="table-wrap">
          <table className="log-table">
            <thead><tr><th /><th>Method</th><th>URL</th><th>Status</th><th>Time</th><th>Timestamp</th></tr></thead>
            <tbody>{[1,2,3,4,5].map(n => <SkeletonRow key={n} />)}</tbody>
          </table>
        </div>
      )}

      {!loading && displayRows.length === 0 && (
        <div className="empty-state">
          <div className="empty-state__icon">📭</div>
          <p className="empty-state__title">No requests recorded yet</p>
          <p className="empty-state__desc">Make a request to a mock endpoint to see it here.</p>
        </div>
      )}

      {displayRows.length > 0 && (
        <div className="table-wrap">
          <table className="log-table">
            <thead>
              <tr>
                <th style={{ width: 32 }}></th>
                <th>Method</th>
                <th>URL</th>
                <th>Status</th>
                <th>Time</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {displayRows.map(row => (
                <RequestLogRow
                  key={row.id}
                  row={row}
                  checked={selected.includes(row.id)}
                  onCheck={toggleCheck}
                  onClick={setDetailRow}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <RequestDetailModal row={detailRow} onClose={() => setDetailRow(null)} />
    </div>
  )
}
