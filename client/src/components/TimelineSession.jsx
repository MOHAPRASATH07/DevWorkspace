import { useState } from 'react'
import RequestDetailModal from './RequestDetailModal.jsx'

const METHOD_COLORS = {
  GET: 'method--get', POST: 'method--post', PUT: 'method--put',
  DELETE: 'method--delete', PATCH: 'method--patch',
}

function formatDate(ts) {
  if (!ts) return ''
  const d = new Date(ts.endsWith('Z') ? ts : ts + 'Z')
  return d.toLocaleString(undefined, {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function formatTime(ts) {
  if (!ts) return ''
  const d = new Date(ts.endsWith('Z') ? ts : ts + 'Z')
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function statusIcon(code) {
  if (code >= 500) return '💥'
  if (code >= 400) return '⚠️'
  if (code >= 300) return '↩️'
  return '✅'
}

export default function TimelineSession({ session, defaultOpen }) {
  const [open, setOpen]         = useState(defaultOpen)
  const [detailRow, setDetailRow] = useState(null)

  const duration = session.requests.length >= 2
    ? (() => {
        const first = new Date(session.requests[0].timestamp + (session.requests[0].timestamp.endsWith('Z') ? '' : 'Z'))
        const last  = new Date(session.requests[session.requests.length - 1].timestamp + (session.requests[session.requests.length - 1].timestamp.endsWith('Z') ? '' : 'Z'))
        const ms    = last - first
        return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`
      })()
    : null

  return (
    <div className={`tl-session${open ? ' tl-session--open' : ''}`}>
      <button className="tl-session-header" onClick={() => setOpen(o => !o)}>
        <span className="tl-session-toggle">{open ? '▾' : '▸'}</span>
        <span className="tl-session-title">
          Session — {formatDate(session.started_at)}
        </span>
        <span className="tl-session-meta">
          <span className="tl-badge">{session.request_count} request{session.request_count !== 1 ? 's' : ''}</span>
          {duration && <span className="tl-badge tl-badge--dim">{duration}</span>}
        </span>
        <span className="tl-session-id">{session.session_id.slice(0, 8)}…</span>
      </button>

      {open && (
        <div className="tl-session-body">
          <div className="tl-flow">
            {session.requests.map((req, idx) => {
              const isError  = req.status_code >= 400
              const isLast   = idx === session.requests.length - 1
              return (
                <div key={req.id} className="tl-row-wrap">
                  <div className="tl-connector">
                    <div className={`tl-dot ${isError ? 'tl-dot--error' : 'tl-dot--ok'}`} />
                    {!isLast && <div className="tl-line" />}
                  </div>
                  <button
                    className={`tl-row ${isError ? 'tl-row--error' : ''}`}
                    onClick={() => setDetailRow(req)}
                  >
                    <span className="tl-row-time">{formatTime(req.timestamp)}</span>
                    <span className={`method-badge ${METHOD_COLORS[req.method] || ''}`}>{req.method}</span>
                    <span className="tl-row-url">{req.url}</span>
                    <span className="tl-row-status">
                      {statusIcon(req.status_code)}
                      <span className={`log-status ${isError ? 'status--error' : 'status--ok'}`}>
                        {req.status_code}
                      </span>
                    </span>
                    <span className="tl-row-ms">{req.response_time_ms ?? '—'}ms</span>
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <RequestDetailModal row={detailRow} onClose={() => setDetailRow(null)} />
    </div>
  )
}
