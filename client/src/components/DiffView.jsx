const METHOD_COLORS = {
  GET: 'method--get', POST: 'method--post', PUT: 'method--put',
  DELETE: 'method--delete', PATCH: 'method--patch',
}

// Flatten a nested object to dot-notation paths → values
function flatten(obj, prefix = '') {
  if (obj === null || obj === undefined) return {}
  const out = {}
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flatten(v, path))
    } else {
      out[path] = v
    }
  }
  return out
}

function DiffLine({ path, value, kind }) {
  const cls = kind === 'added'   ? 'dv-line dv-line--added'
            : kind === 'removed' ? 'dv-line dv-line--removed'
            : kind === 'changed' ? 'dv-line dv-line--changed'
            : 'dv-line'

  const display = value === null ? 'null'
    : typeof value === 'object'  ? JSON.stringify(value)
    : String(value)

  return (
    <div className={cls}>
      <span className="dv-path">{path}</span>
      <span className="dv-colon">:</span>
      <span className="dv-value">{display}</span>
    </div>
  )
}

function DiffPanel({ title, row, diff, allPaths }) {
  const flat = flatten(row ?? {})

  return (
    <div className="dv-panel">
      <div className="dv-panel-header">
        <span className={`method-badge ${METHOD_COLORS[row?.method] || ''}`}>{row?.method}</span>
        <span className="dv-panel-url">{row?.url}</span>
        <span className={`log-status ${row?.status_code >= 400 ? 'status--error' : 'status--ok'}`}>
          {row?.status_code}
        </span>
        <span className="dv-panel-ts">{row?.timestamp}</span>
      </div>
      <div className="dv-lines">
        {allPaths.map(path => {
          const inAdded   = path in diff.added
          const inRemoved = path in diff.removed
          const inChanged = path in diff.changed

          // For the LEFT panel (A): show removed as removed, changed as changed
          // For the RIGHT panel (B): show added as added, changed as changed
          let kind = null
          if (title === 'A') {
            if (inRemoved) kind = 'removed'
            else if (inChanged) kind = 'changed'
          } else {
            if (inAdded) kind = 'added'
            else if (inChanged) kind = 'changed'
          }

          const val = title === 'A'
            ? (inChanged ? diff.changed[path]?.from : flat[path])
            : (inChanged ? diff.changed[path]?.to   : flat[path])

          if (val === undefined && !inAdded && !inRemoved) return null

          return <DiffLine key={path} path={path} value={val ?? flat[path]} kind={kind} />
        })}
        {allPaths.length === 0 && (
          <p className="dv-empty">No data</p>
        )}
      </div>
    </div>
  )
}

export default function DiffView({ rowA, rowB, diff }) {
  const { body: bodyDiff, query_params: queryDiff } = diff

  // Collect all unique paths across both sides
  function allPathsFor(d, objA, objB) {
    const flatA = flatten(objA ?? {})
    const flatB = flatten(objB ?? {})
    return [...new Set([
      ...Object.keys(flatA),
      ...Object.keys(flatB),
      ...Object.keys(d.added),
      ...Object.keys(d.removed),
      ...Object.keys(d.changed),
    ])].sort()
  }

  const bodyPaths  = allPathsFor(bodyDiff,  rowA?.body,         rowB?.body)
  const queryPaths = allPathsFor(queryDiff, rowA?.query_params, rowB?.query_params)

  const hasQuery = queryPaths.length > 0

  return (
    <div className="diff-view">
      {hasQuery && (
        <div className="dv-section">
          <h4 className="dv-section-title">Query Params</h4>
          <div className="dv-columns">
            <DiffPanel title="A" row={rowA} diff={queryDiff} allPaths={queryPaths} />
            <DiffPanel title="B" row={rowB} diff={queryDiff} allPaths={queryPaths} />
          </div>
        </div>
      )}

      <div className="dv-section">
        <h4 className="dv-section-title">Request Body</h4>
        <div className="dv-columns">
          <DiffPanel title="A" row={rowA} diff={bodyDiff} allPaths={bodyPaths} />
          <DiffPanel title="B" row={rowB} diff={bodyDiff} allPaths={bodyPaths} />
        </div>
      </div>
    </div>
  )
}
