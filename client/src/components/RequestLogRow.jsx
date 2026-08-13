const METHOD_COLORS = {
  GET: 'method--get', POST: 'method--post', PUT: 'method--put',
  DELETE: 'method--delete', PATCH: 'method--patch',
}

export default function RequestLogRow({ row, checked, onCheck, onClick }) {
  const statusClass = row.status_code >= 500 ? 'status--error'
    : row.status_code >= 400 ? 'status--warn'
    : row.status_code >= 200 ? 'status--ok' : ''

  const time = new Date(row.timestamp + (row.timestamp.endsWith('Z') ? '' : 'Z'))
    .toLocaleTimeString()

  return (
    <tr className="log-row" onClick={() => onClick(row)}>
      <td onClick={e => e.stopPropagation()}>
        <input type="checkbox" checked={checked} onChange={() => onCheck(row.id)}
          className="log-checkbox" />
      </td>
      <td><span className={`method-badge ${METHOD_COLORS[row.method] || ''}`}>{row.method}</span></td>
      <td className="log-url">{row.url}</td>
      <td><span className={`log-status ${statusClass}`}>{row.status_code}</span></td>
      <td className="log-time-ms">{row.response_time_ms ?? '—'}ms</td>
      <td className="log-ts">{time}</td>
    </tr>
  )
}
