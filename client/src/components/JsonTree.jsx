import { useState } from 'react'

function CopyBtn({ text, title = 'Copy' }) {
  const [copied, setCopied] = useState(false)
  function copy(e) {
    e.stopPropagation()
    navigator.clipboard.writeText(String(text)).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    })
  }
  return (
    <button className="jt-copy-btn" onClick={copy} title={title}>
      {copied ? '✓' : '⎘'}
    </button>
  )
}

function JsonNode({ data, path, depth }) {
  const [open, setOpen] = useState(depth < 2)

  if (data === null)      return <span className="jt-null">null <CopyBtn text="null" title="Copy value" /></span>
  if (data === undefined) return <span className="jt-null">undefined</span>

  const type = typeof data

  if (type === 'string')  return <span className="jt-string">"{data}" <CopyBtn text={data} title="Copy value" /></span>
  if (type === 'number')  return <span className="jt-number">{data} <CopyBtn text={data} title="Copy value" /></span>
  if (type === 'boolean') return <span className="jt-boolean">{String(data)} <CopyBtn text={data} title="Copy value" /></span>

  const isArray  = Array.isArray(data)
  const entries  = Object.entries(data)
  const brackets = isArray ? ['[', ']'] : ['{', '}']

  if (entries.length === 0) return <span className="jt-muted">{brackets[0]}{brackets[1]}</span>

  return (
    <span className="jt-node">
      <button className="jt-toggle" onClick={() => setOpen(o => !o)}>
        {open ? '▾' : '▸'}
      </button>
      <span className="jt-bracket">{brackets[0]}</span>
      {!open && (
        <span className="jt-collapsed" onClick={() => setOpen(true)}>
          {isArray ? `${entries.length} items` : `${entries.length} keys`}
        </span>
      )}
      {!open && <span className="jt-bracket">{brackets[1]}</span>}
      {open && (
        <>
          <div className="jt-children">
            {entries.map(([key, val]) => {
              const childPath = isArray ? `${path}[${key}]` : `${path}.${key}`
              return (
                <div key={key} className="jt-row">
                  <span className="jt-key">
                    {isArray ? key : `"${key}"`}
                    <CopyBtn text={childPath} title={`Copy path: ${childPath}`} />
                    <span className="jt-colon">: </span>
                  </span>
                  <JsonNode data={val} path={childPath} depth={depth + 1} />
                </div>
              )
            })}
          </div>
          <span className="jt-bracket">{brackets[1]}</span>
        </>
      )}
    </span>
  )
}

export default function JsonTree({ data }) {
  let parsed = data
  if (typeof data === 'string') {
    try { parsed = JSON.parse(data) } catch { /* render as string */ }
  }
  if (parsed === undefined || parsed === null) return <span className="jt-null">null</span>

  return (
    <div className="json-tree">
      <JsonNode data={parsed} path="data" depth={0} />
    </div>
  )
}
