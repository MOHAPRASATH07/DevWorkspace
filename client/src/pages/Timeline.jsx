import usePolling from '../hooks/usePolling.js'
import TimelineSession from '../components/TimelineSession.jsx'

function SkeletonSession() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-row">
        <div className="skeleton skeleton--sm" />
        <div className="skeleton skeleton--path" />
        <div className="skeleton skeleton--badge" />
      </div>
    </div>
  )
}

export default function Timeline() {
  const { data: sessions, loading } = usePolling('/api/admin/history/sessions', 3000)

  const list = sessions ?? []

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2>Timeline</h2>
          <p className="page-subtitle">
            {list.length} session{list.length !== 1 ? 's' : ''} — updates every 3s
          </p>
        </div>
      </div>

      {loading && [1, 2, 3].map(n => <SkeletonSession key={n} />)}

      {!loading && list.length === 0 && (
        <div className="empty-state">
          <div className="empty-state__icon">⏱</div>
          <p className="empty-state__title">No sessions yet</p>
          <p className="empty-state__desc">Make requests to mock endpoints to see them grouped here.</p>
        </div>
      )}

      <div className="tl-sessions-list">
        {list.map((session, idx) => (
          <TimelineSession
            key={session.session_id}
            session={session}
            defaultOpen={idx === 0}
          />
        ))}
      </div>
    </div>
  )
}
