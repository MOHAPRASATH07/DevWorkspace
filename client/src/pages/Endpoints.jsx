import { useState, useEffect, useRef } from 'react'
import EndpointForm from '../components/EndpointForm.jsx'
import EndpointCard from '../components/EndpointCard.jsx'
import ExportButton from '../components/ExportButton.jsx'

function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-row">
        <div className="skeleton skeleton--badge" />
        <div className="skeleton skeleton--path" />
        <div className="skeleton skeleton--status" />
      </div>
    </div>
  )
}

export default function Endpoints({ focusEndpointId, onFocusConsumed }) {
  const [endpoints, setEndpoints]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [editTarget, setEditTarget] = useState(null)
  const [showForm, setShowForm]     = useState(false)
  const cardRefs                    = useRef({})

  useEffect(() => {
    fetch('/api/admin/endpoints')
      .then(r => r.json())
      .then(data => { setEndpoints(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!focusEndpointId || loading) return
    const el = cardRefs.current[focusEndpointId]
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    onFocusConsumed?.()
  }, [focusEndpointId, loading])

  function handleSave(saved, isEdit) {
    if (isEdit) {
      setEndpoints(prev => prev.map(e => e.id === saved.id ? saved : e))
      setEditTarget(null)
      setShowForm(false)
    } else {
      setEndpoints(prev => [saved, ...prev])
      setShowForm(false)
    }
  }

  function handleDelete(id) {
    setEndpoints(prev => prev.filter(e => e.id !== id))
  }

  function handleEdit(endpoint) {
    setEditTarget(endpoint)
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2>Endpoints</h2>
          <p className="page-subtitle">{loading ? '…' : `${endpoints.length} mock endpoint${endpoints.length !== 1 ? 's' : ''}`}</p>
        </div>
        {!showForm && (
          <button className="btn btn--primary" onClick={() => setShowForm(true)}>+ New Endpoint</button>
        )}
      </div>

      {showForm && (
        <section className="form-section">
          <h3 className="section-title">{editTarget ? 'Edit Endpoint' : 'New Endpoint'}</h3>
          <EndpointForm
            onSave={handleSave}
            editTarget={editTarget}
            onCancelEdit={() => { setEditTarget(null); setShowForm(false) }}
          />
        </section>
      )}

      <section className="endpoints-list">
        {loading && [1, 2, 3].map(n => <SkeletonCard key={n} />)}

        {!loading && endpoints.length === 0 && (
          <div className="empty-state">
            <div className="empty-state__icon">🔌</div>
            <p className="empty-state__title">No endpoints yet</p>
            <p className="empty-state__desc">Create your first mock endpoint to start intercepting requests.</p>
            <button className="btn btn--primary" onClick={() => setShowForm(true)}>Create your first endpoint</button>
          </div>
        )}

        {endpoints.map(ep => (
          <div key={ep.id} ref={el => { cardRefs.current[ep.id] = el }}>
            <EndpointCard
              endpoint={ep}
              onDelete={handleDelete}
              onEdit={handleEdit}
              autoExpand={ep.id === focusEndpointId}
            />
          </div>
        ))}
      </section>

      {!loading && endpoints.length > 0 && (
        <ExportButton endpointCount={endpoints.length} />
      )}
    </div>
  )
}
