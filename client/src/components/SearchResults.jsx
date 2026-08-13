const METHOD_COLORS = {
  GET: 'method--get', POST: 'method--post', PUT: 'method--put',
  DELETE: 'method--delete', PATCH: 'method--patch',
}

function Highlight({ text, query }) {
  if (!query || !text) return <span>{text}</span>
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return <span>{text}</span>
  return (
    <span>
      {text.slice(0, idx)}
      <mark className="sr-highlight">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </span>
  )
}

function ResultGroup({ title, icon, children, count }) {
  if (count === 0) return null
  return (
    <div className="sr-group">
      <h3 className="sr-group-title">{icon} {title} <span className="sr-count">{count}</span></h3>
      <div className="sr-group-items">{children}</div>
    </div>
  )
}

export default function SearchResults({ results, query, onEndpointClick }) {
  const { endpoints = [], notes = [], history = [] } = results
  const total = endpoints.length + notes.length + history.length

  if (total === 0) {
    return <p className="sr-empty">No results for "<strong>{query}</strong>"</p>
  }

  return (
    <div className="search-results">
      <ResultGroup title="Endpoints" icon="⬡" count={endpoints.length}>
        {endpoints.map(ep => (
          <button key={ep.id} className="sr-item sr-item--endpoint" onClick={() => onEndpointClick(ep)}>
            <span className={`method-badge ${METHOD_COLORS[ep.method] || ''}`}>{ep.method}</span>
            <span className="sr-item-main">
              <Highlight text={ep.path} query={query} />
            </span>
            {ep.description && (
              <span className="sr-item-sub">
                <Highlight text={ep.description} query={query} />
              </span>
            )}
          </button>
        ))}
      </ResultGroup>

      <ResultGroup title="Notes" icon="📌" count={notes.length}>
        {notes.map(n => (
          <button key={n.id} className="sr-item sr-item--note"
            onClick={() => n.endpoint_id && onEndpointClick({ id: n.endpoint_id, method: n.method, path: n.path })}>
            <span className="sr-item-main">
              <Highlight text={n.note} query={query} />
            </span>
            {n.path && (
              <span className="sr-item-sub">
                <span className={`method-badge ${METHOD_COLORS[n.method] || ''}`}>{n.method}</span>
                {' '}{n.path}
              </span>
            )}
          </button>
        ))}
      </ResultGroup>

      <ResultGroup title="Request History" icon="◷" count={history.length}>
        {history.map(h => (
          <div key={h.id} className="sr-item sr-item--history">
            <span className={`method-badge ${METHOD_COLORS[h.method] || ''}`}>{h.method}</span>
            <span className="sr-item-main">
              <Highlight text={h.url} query={query} />
            </span>
            <span className="sr-item-sub">
              <span className={`log-status ${h.status_code >= 400 ? 'status--error' : 'status--ok'}`}>
                {h.status_code}
              </span>
              {' · '}{h.response_time_ms}ms{' · '}{h.timestamp}
            </span>
          </div>
        ))}
      </ResultGroup>
    </div>
  )
}
