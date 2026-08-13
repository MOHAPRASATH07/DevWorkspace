import { useState, useEffect, useRef } from 'react'
import SearchResults from '../components/SearchResults.jsx'

export default function Search({ onEndpointFocus }) {
  const [query, setQuery]     = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const debounceRef           = useRef(null)

  useEffect(() => {
    const q = query.trim()
    if (!q) { setResults(null); setLoading(false); return }

    setLoading(true)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      fetch(`/api/admin/search?q=${encodeURIComponent(q)}`)
        .then(r => r.json())
        .then(data => { setResults(data); setLoading(false) })
        .catch(() => setLoading(false))
    }, 300)

    return () => clearTimeout(debounceRef.current)
  }, [query])

  function handleEndpointClick(ep) {
    onEndpointFocus(ep.id)
    window.dispatchEvent(new CustomEvent('navigate', { detail: 'endpoints' }))
  }

  const hasResults = results &&
    (results.endpoints?.length || results.notes?.length || results.history?.length)

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2>Search</h2>
          <p className="page-subtitle">Search across endpoints, notes, and request history</p>
        </div>
      </div>

      <div className="search-bar-wrap">
        <div className="search-bar">
          <span className="search-bar-icon">⌕</span>
          <input
            className="search-input"
            type="text"
            placeholder="Search endpoints, notes, history…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            autoFocus
          />
          {query && (
            <button className="search-clear" onClick={() => setQuery('')}>✕</button>
          )}
        </div>
      </div>

      {/* Idle — nothing typed yet */}
      {!query && (
        <div className="empty-state empty-state--hint">
          <div className="empty-state__icon">⌕</div>
          <p className="empty-state__desc">Type to search across endpoints, notes, and request history.</p>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="search-skeleton">
          {[1, 2, 3].map(n => <div key={n} className="skeleton skeleton--full" />)}
        </div>
      )}

      {/* Results */}
      {!loading && hasResults && (
        <SearchResults
          results={results}
          query={query.trim()}
          onEndpointClick={handleEndpointClick}
        />
      )}

      {/* No results */}
      {!loading && results && !hasResults && (
        <div className="empty-state">
          <div className="empty-state__icon">🔍</div>
          <p className="empty-state__title">No results for "{query.trim()}"</p>
          <p className="empty-state__desc">Try a different search term.</p>
        </div>
      )}
    </div>
  )
}
