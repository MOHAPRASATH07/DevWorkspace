import JsonTree from './JsonTree.jsx'

const METHOD_COLORS = {
  GET: 'method--get', POST: 'method--post', PUT: 'method--put',
  DELETE: 'method--delete', PATCH: 'method--patch',
}

export default function RequestDetailModal({ row, onClose }) {
  if (!row) return null

  function stopProp(e) { e.stopPropagation() }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={stopProp}>
        <div className="modal-header">
          <div className="modal-title">
            <span className={`method-badge ${METHOD_COLORS[row.method] || ''}`}>{row.method}</span>
            <span className="modal-url">{row.url}</span>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="modal-meta">
            <span className={`log-status ${row.status_code >= 400 ? 'status--error' : 'status--ok'}`}>
              {row.status_code}
            </span>
            <span className="modal-meta-item">⏱ {row.response_time_ms ?? '—'}ms</span>
            <span className="modal-meta-item">{row.timestamp}</span>
          </div>

          {row.query_params && Object.keys(row.query_params).length > 0 && (
            <div className="modal-section">
              <h4 className="modal-section-title">Query Params</h4>
              <div className="modal-tree-wrap">
                <JsonTree data={row.query_params} />
              </div>
            </div>
          )}

          {row.headers && (
            <div className="modal-section">
              <h4 className="modal-section-title">Headers</h4>
              <div className="modal-tree-wrap">
                <JsonTree data={row.headers} />
              </div>
            </div>
          )}

          {row.body && (
            <div className="modal-section">
              <h4 className="modal-section-title">Request Body</h4>
              <div className="modal-tree-wrap">
                <JsonTree data={row.body} />
              </div>
            </div>
          )}

          {!row.body && !row.query_params && (
            <p className="modal-empty">No body or query params recorded.</p>
          )}
        </div>
      </div>
    </div>
  )
}
