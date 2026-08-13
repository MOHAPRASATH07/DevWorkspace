import { useState, useEffect } from 'react'

function StatCard({ icon, label, value, sub, accent }) {
  return (
    <div className="dash-card" style={accent ? { borderColor: accent } : {}}>
      <div className="dash-card__icon">{icon}</div>
      <div className="dash-card__body">
        <div className="dash-card__value">{value ?? '—'}</div>
        <div className="dash-card__label">{label}</div>
        {sub && <div className="dash-card__sub">{sub}</div>}
      </div>
    </div>
  )
}

function RecentRow({ row }) {
  const statusClass = row.status_code >= 500 ? 'status--error'
    : row.status_code >= 400 ? 'status--warn' : 'status--ok'
  const time = new Date(row.timestamp + (row.timestamp?.endsWith('Z') ? '' : 'Z'))
    .toLocaleTimeString()
  const METHOD_COLORS = {
    GET: 'method--get', POST: 'method--post', PUT: 'method--put',
    DELETE: 'method--delete', PATCH: 'method--patch',
  }
  return (
    <div className="dash-recent-row">
      <span className={`method-badge ${METHOD_COLORS[row.method] || ''}`}>{row.method}</span>
      <span className="dash-recent-url">{row.url}</span>
      <span className={`log-status ${statusClass}`}>{row.status_code}</span>
      <span className="dash-recent-time">{time}</span>
    </div>
  )
}

export default function Dashboard() {
  const [endpoints, setEndpoints] = useState(null)
  const [history, setHistory]     = useState(null)
  const [sessions, setSessions]   = useState(null)

  useEffect(() => {
    fetch('/api/admin/endpoints').then(r => r.json()).then(setEndpoints).catch(() => {})
    fetch('/api/admin/history?limit=5').then(r => r.json()).then(setHistory).catch(() => {})
    fetch('/api/admin/history/sessions').then(r => r.json()).then(setSessions).catch(() => {})
  }, [])

  const errorCount = history?.filter(r => r.status_code >= 400).length ?? 0
  const avgMs = history?.length
    ? Math.round(history.reduce((s, r) => s + (r.response_time_ms ?? 0), 0) / history.length)
    : null

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p className="page-subtitle">Live overview of your mock server</p>
        </div>
      </div>

      <div className="dash-stats">
        <StatCard
          icon="⬡"
          label="Mock Endpoints"
          value={endpoints?.length ?? '…'}
          sub={endpoints?.length === 0 ? 'None created yet' : `${endpoints?.filter(e => e.delay_ms > 0).length ?? 0} with delay`}
          accent="var(--accent)"
        />
        <StatCard
          icon="◷"
          label="Recent Requests"
          value={history?.length ?? '…'}
          sub={`last 100 recorded`}
        />
        <StatCard
          icon="⋮"
          label="Sessions"
          value={sessions?.length ?? '…'}
          sub="30-min inactivity window"
        />
        <StatCard
          icon="⚠"
          label="Errors (recent)"
          value={errorCount}
          sub={errorCount > 0 ? `${errorCount} 4xx/5xx responses` : 'All responses OK'}
          accent={errorCount > 0 ? 'var(--error)' : undefined}
        />
        {avgMs !== null && (
          <StatCard
            icon="⏱"
            label="Avg Response"
            value={`${avgMs}ms`}
            sub="across recent requests"
          />
        )}
      </div>

      <div className="dash-section">
        <h3 className="dash-section-title">Recent Requests</h3>
        {!history && <div className="skeleton skeleton--full" style={{ marginBottom: 6 }} />}
        {history?.length === 0 && (
          <div className="empty-state empty-state--hint">
            <div className="empty-state__icon">📭</div>
            <p className="empty-state__desc">No requests yet. Hit a mock endpoint to see activity here.</p>
          </div>
        )}
        {history?.length > 0 && (
          <div className="dash-recent">
            {history.map(r => <RecentRow key={r.id} row={r} />)}
          </div>
        )}
      </div>

      <div className="dash-section">
        <h3 className="dash-section-title">Quick Links</h3>
        <div className="dash-links">
          {[
            { page: 'endpoints', icon: '⬡', label: 'Manage Endpoints' },
            { page: 'history',   icon: '◷', label: 'Request History' },
            { page: 'timeline',  icon: '⋮', label: 'Session Timeline' },
            { page: 'settings',  icon: '⚙', label: 'Global Chaos' },
          ].map(({ page, icon, label }) => (
            <button
              key={page}
              className="dash-link-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: page }))}
            >
              <span className="dash-link-icon">{icon}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
