import { useState, useEffect, useRef } from 'react'
import { useToast } from '../context/ToastContext.jsx'

const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
const DEFAULT_FORM = { method: 'GET', path: '', status_code: 200, delay_ms: 0, response_body: '', description: '' }

export default function EndpointForm({ onSave, editTarget, onCancelEdit }) {
  const [form, setForm]           = useState(DEFAULT_FORM)
  const [jsonError, setJsonError] = useState('')
  const [saving, setSaving]       = useState(false)
  const [error, setError]         = useState('')
  const formRef                   = useRef(null)
  const toast                     = useToast()

  useEffect(() => {
    if (editTarget) setForm({ ...DEFAULT_FORM, ...editTarget })
    else setForm(DEFAULT_FORM)
    setJsonError('')
    setError('')
  }, [editTarget])

  // Ctrl+S submits the form
  useEffect(() => {
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        if (formRef.current && formRef.current.contains(document.activeElement)) {
          e.preventDefault()
          formRef.current.requestSubmit()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function set(field, value) {
    setForm(f => ({ ...f, [field]: value }))
    if (field === 'response_body') validateJson(value)
  }

  function validateJson(val) {
    if (!val.trim()) { setJsonError(''); return true }
    try { JSON.parse(val); setJsonError(''); return true }
    catch (e) { setJsonError(e.message); return false }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validateJson(form.response_body)) return
    setSaving(true)
    setError('')
    try {
      const isEdit = !!editTarget
      const url    = isEdit ? `/api/admin/endpoints/${editTarget.id}` : '/api/admin/endpoints'
      const method = isEdit ? 'PUT' : 'POST'
      const res    = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, status_code: Number(form.status_code), delay_ms: Number(form.delay_ms) })
      })
      const data = await res.json()
      if (!res.ok) {
        const msg = data.error || 'Save failed'
        setError(msg)
        toast?.(msg, 'error')
        return
      }
      toast?.(isEdit ? 'Endpoint updated' : 'Endpoint created', 'success')
      onSave(data, isEdit)
      if (!isEdit) setForm(DEFAULT_FORM)
    } catch {
      const msg = 'Network error'
      setError(msg)
      toast?.(msg, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="endpoint-form" onSubmit={handleSubmit} ref={formRef}>
      <div className="ef-row">
        <div className="ef-field ef-field--method">
          <label>Method</label>
          <select value={form.method} onChange={e => set('method', e.target.value)}>
            {METHODS.map(m => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="ef-field ef-field--path">
          <label>Path</label>
          <input
            type="text" placeholder="/api/users" required
            value={form.path} onChange={e => set('path', e.target.value)}
          />
        </div>
        <div className="ef-field ef-field--status">
          <label>Status</label>
          <input
            type="number" min="100" max="599"
            value={form.status_code} onChange={e => set('status_code', e.target.value)}
          />
        </div>
      </div>

      <div className="ef-field">
        <label>Delay — <strong>{form.delay_ms} ms</strong></label>
        <input
          type="range" min="0" max="5000" step="50"
          value={form.delay_ms} onChange={e => set('delay_ms', e.target.value)}
          className="ef-slider"
        />
        <div className="ef-slider-labels"><span>0ms</span><span>5000ms</span></div>
      </div>

      <div className="ef-field">
        <label>Description</label>
        <input
          type="text" placeholder="What does this endpoint do?"
          value={form.description} onChange={e => set('description', e.target.value)}
        />
      </div>

      <div className="ef-field">
        <label>Response Body (JSON)</label>
        <textarea
          rows={6} placeholder='{"message": "ok"}'
          value={form.response_body} onChange={e => set('response_body', e.target.value)}
          className={jsonError ? 'ef-textarea--error' : ''}
        />
        {jsonError && <span className="ef-json-error">⚠ {jsonError}</span>}
      </div>

      {error && <div className="ef-error">{error}</div>}

      <div className="ef-actions">
        <span className="ef-shortcut-hint">Ctrl+S to save</span>
        {editTarget && (
          <button type="button" className="btn btn--ghost" onClick={onCancelEdit}>Cancel</button>
        )}
        <button type="submit" className="btn btn--primary" disabled={saving || !!jsonError}>
          {saving ? 'Saving…' : editTarget ? 'Update Endpoint' : 'Create Endpoint'}
        </button>
      </div>
    </form>
  )
}
