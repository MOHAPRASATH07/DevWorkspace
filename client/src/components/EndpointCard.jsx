import { useState, useEffect } from 'react'
import JsonTree from './JsonTree.jsx'
import StatefulMockPanel from './StatefulMockPanel.jsx'
import ChaosPanel from './ChaosPanel.jsx'
import LogbookPanel from './LogbookPanel.jsx'
import { useToast } from '../context/ToastContext.jsx'

const METHOD_COLORS = {
  GET: 'method--get', POST: 'method--post', PUT: 'method--put',
  DELETE: 'method--delete', PATCH: 'method--patch',
}

export default function EndpointCard({ endpoint, onDelete, onEdit, autoExpand }) {
  const [expanded, setExpanded]   = useState(autoExpand || false)
  const [activeTab, setActiveTab] = useState('body')
  const [deleting, setDeleting]   = useState(false)
  const toast                     = useToast()

  // Expand when autoExpand prop arrives (from search navigation)
  useEffect(() => {
    if (autoExpand) setExpanded(true)
  }, [autoExpand])

  async function handleDelete() {
    if (!confirm(`Delete ${endpoint.method} ${endpoint.path}?`)) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/endpoints/${endpoint.id}`, { method: 'DELETE' })
      if (res.ok) {
        toast?.(`Deleted ${endpoint.method} ${endpoint.path}`, 'success')
        onDelete(endpoint.id)
      } else {
        toast?.('Delete failed', 'error')
      }
    } catch {
      toast?.('Network error', 'error')
    } finally { setDeleting(false) }
  }

  function toggleExpand() {
    setExpanded(e => !e)
    setActiveTab('body')
  }

  let parsedBody = null
  if (endpoint.response_body) {
    try { parsedBody = JSON.parse(endpoint.response_body) } catch { parsedBody = endpoint.response_body }
  }

  return (
    <div className={`endpoint-card${expanded ? ' endpoint-card--expanded' : ''}`}>
      <div className="ec-header">
        <div className="ec-meta">
          <span className={`method-badge ${METHOD_COLORS[endpoint.method] || ''}`}>{endpoint.method}</span>
          <span className="ec-path">{endpoint.path}</span>
          <span className="ec-status">{endpoint.status_code}</span>
          {endpoint.delay_ms > 0 && <span className="ec-delay">⏱ {endpoint.delay_ms}ms</span>}
        </div>
        <div className="ec-actions">
          <button className="btn btn--ghost btn--sm" onClick={toggleExpand}>
            {expanded ? '▲ Close' : '▼ Details'}
          </button>
          <button className="btn btn--ghost btn--sm" onClick={() => onEdit(endpoint)}>Edit</button>
          <button className="btn btn--danger btn--sm" onClick={handleDelete} disabled={deleting}>
            {deleting ? '…' : 'Delete'}
          </button>
        </div>
      </div>

      {endpoint.description && <p className="ec-description">{endpoint.description}</p>}

      {expanded && (
        <div className="ec-panel">
          <div className="ec-tabs">
            <button
              className={`ec-tab${activeTab === 'body' ? ' ec-tab--active' : ''}`}
              onClick={() => setActiveTab('body')}
            >Response Body</button>
            <button
              className={`ec-tab${activeTab === 'stateful' ? ' ec-tab--active' : ''}`}
              onClick={() => setActiveTab('stateful')}
            >⚡ Stateful</button>
            <button
              className={`ec-tab${activeTab === 'chaos' ? ' ec-tab--active' : ''}`}
              onClick={() => setActiveTab('chaos')}
            >🔥 Chaos</button>
            <button
              className={`ec-tab${activeTab === 'logbook' ? ' ec-tab--active' : ''}`}
              onClick={() => setActiveTab('logbook')}
            >📖 Logbook</button>
          </div>

          <div className="ec-tab-content">
            {activeTab === 'body' && (
              parsedBody
                ? <div className="ec-body"><JsonTree data={parsedBody} /></div>
                : <p className="ec-empty">No response body configured.</p>
            )}
            {activeTab === 'stateful' && (
              <StatefulMockPanel endpointId={endpoint.id} />
            )}
            {activeTab === 'chaos' && (
              <ChaosPanel endpointId={endpoint.id} />
            )}
            {activeTab === 'logbook' && (
              <LogbookPanel endpointId={endpoint.id} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
