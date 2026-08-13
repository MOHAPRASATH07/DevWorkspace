import { useState, useEffect, useCallback } from 'react'
import { useToast } from '../context/ToastContext.jsx'

function formatTimestamp(ts) {
  if (!ts) return ''
  const d = new Date(ts.endsWith('Z') ? ts : ts + 'Z')
  return d.toLocaleString()
}

function ChangeEntry({ item }) {
  const label = item.field_changed
    ? `${item.field_changed} changed from "${item.old_value}" to "${item.new_value}"`
    : 'Endpoint updated'
  return (
    <div className="lb-entry lb-entry--change">
      <div className="lb-icon">🔄</div>
      <div className="lb-body">
        <p className="lb-content">{label}</p>
        <span className="lb-ts">{formatTimestamp(item.timestamp)}</span>
      </div>
    </div>
  )
}

function NoteEntry({ item }) {
  return (
    <div className="lb-entry lb-entry--note">
      <div className="lb-icon">📌</div>
      <div className="lb-body">
        <p className="lb-content">{item.content}</p>
        <span className="lb-ts">{formatTimestamp(item.timestamp)}</span>
      </div>
    </div>
  )
}

export default function LogbookPanel({ endpointId }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [noteText, setNoteText] = useState('')
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState('')
  const toast                 = useToast()

  const load = useCallback(() => {
    fetch(`/api/admin/notes/${endpointId}`)
      .then(r => r.json())
      .then(data => { setEntries(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [endpointId])

  useEffect(() => { load() }, [load])

  async function handleAddNote() {
    if (!noteText.trim()) return
    setSaving(true); setError('')
    try {
      const res = await fetch(`/api/admin/notes/${endpointId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: noteText })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to save'); return }
      setEntries(prev => [data, ...prev])
      setNoteText('')
      toast?.('Note added', 'success')
    } catch { setError('Network error') }
    finally { setSaving(false) }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleAddNote()
  }

  return (
    <div className="logbook-panel">
      {/* Add note form */}
      <div className="lb-add">
        <textarea
          className="lb-textarea"
          rows={2}
          placeholder="Add a note… (Ctrl+Enter to save)"
          value={noteText}
          onChange={e => setNoteText(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="lb-add-actions">
          {error && <span className="sp-msg sp-msg--err">{error}</span>}
          <button
            className="btn btn--primary btn--sm"
            onClick={handleAddNote}
            disabled={saving || !noteText.trim()}
          >
            {saving ? 'Saving…' : '📌 Add Note'}
          </button>
        </div>
      </div>

      {/* Timeline */}
      {loading && <p className="ec-empty">Loading…</p>}

      {!loading && entries.length === 0 && (
        <p className="ec-empty">No notes or changes yet. Edit this endpoint to auto-create a change entry.</p>
      )}

      {entries.length > 0 && (
        <div className="lb-timeline">
          {entries.map(item => (
            item.type === 'note'
              ? <NoteEntry   key={item.id} item={item} />
              : <ChangeEntry key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
