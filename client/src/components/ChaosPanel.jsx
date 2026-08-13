import { useState, useEffect } from 'react'

const DEFAULT = {
  enabled: false,
  delay_min_ms: 0, delay_max_ms: 0,
  error_rate: 0, error_codes: '500,503',
  rate_limit_requests: '', rate_limit_window_seconds: '',
}

export default function ChaosPanel({ endpointId = null }) {
  const [form, setForm]   = useState(DEFAULT)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg]     = useState('')

  const url = endpointId
    ? `/api/admin/chaos/${endpointId}`
    : '/api/admin/chaos'

  useEffect(() => {
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (data) setForm({
          enabled:                    data.enabled === 1,
          delay_min_ms:               data.delay_min_ms ?? 0,
          delay_max_ms:               data.delay_max_ms ?? 0,
          error_rate:                 data.error_rate ?? 0,
          error_codes:                Array.isArray(data.error_codes)
                                        ? data.error_codes.join(',')
                                        : '500,503',
          rate_limit_requests:        data.rate_limit_requests ?? '',
          rate_limit_window_seconds:  data.rate_limit_window_seconds ?? '',
        })
      })
      .catch(() => {})
  }, [url])

  function set(field, value) { setForm(f => ({ ...f, [field]: value })) }

  async function handleSave() {
    setSaving(true); setMsg('')
    const codes = form.error_codes
      .split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n))
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled:                   form.enabled ? 1 : 0,
          delay_min_ms:              Number(form.delay_min_ms),
          delay_max_ms:              Number(form.delay_max_ms),
          error_rate:                Number(form.error_rate),
          error_codes:               codes,
          rate_limit_requests:       form.rate_limit_requests !== '' ? Number(form.rate_limit_requests) : null,
          rate_limit_window_seconds: form.rate_limit_window_seconds !== '' ? Number(form.rate_limit_window_seconds) : null,
        })
      })
      setMsg(res.ok ? 'Saved!' : 'Save failed')
    } catch { setMsg('Network error') }
    finally { setSaving(false); setTimeout(() => setMsg(''), 2000) }
  }

  return (
    <div className="chaos-panel">
      <label className="chaos-toggle">
        <input
          type="checkbox" checked={form.enabled}
          onChange={e => set('enabled', e.target.checked)}
        />
        <span className={`chaos-toggle-label ${form.enabled ? 'chaos-toggle-label--on' : ''}`}>
          {form.enabled ? '⚡ Chaos Enabled' : 'Chaos Disabled'}
        </span>
      </label>

      <div className="chaos-grid">
        {/* Latency */}
        <div className="chaos-section">
          <h4 className="chaos-section-title">Random Latency</h4>
          <div className="chaos-row">
            <div className="chaos-field">
              <label>Min (ms)</label>
              <input type="number" min="0" max="30000"
                value={form.delay_min_ms}
                onChange={e => set('delay_min_ms', e.target.value)} />
            </div>
            <div className="chaos-field">
              <label>Max (ms)</label>
              <input type="number" min="0" max="30000"
                value={form.delay_max_ms}
                onChange={e => set('delay_max_ms', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Error injection */}
        <div className="chaos-section">
          <h4 className="chaos-section-title">Error Injection</h4>
          <div className="chaos-row">
            <div className="chaos-field chaos-field--wide">
              <label>Error Rate — <strong>{Math.round(form.error_rate * 100)}%</strong></label>
              <input type="range" min="0" max="1" step="0.05"
                value={form.error_rate}
                onChange={e => set('error_rate', e.target.value)}
                className="chaos-slider" />
            </div>
            <div className="chaos-field">
              <label>Error Codes (comma-separated)</label>
              <input type="text" placeholder="500,503,429"
                value={form.error_codes}
                onChange={e => set('error_codes', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Rate limiting */}
        <div className="chaos-section">
          <h4 className="chaos-section-title">Rate Limiting</h4>
          <div className="chaos-row">
            <div className="chaos-field">
              <label>Max Requests</label>
              <input type="number" min="1" placeholder="e.g. 10"
                value={form.rate_limit_requests}
                onChange={e => set('rate_limit_requests', e.target.value)} />
            </div>
            <div className="chaos-field">
              <label>Window (seconds)</label>
              <input type="number" min="1" placeholder="e.g. 60"
                value={form.rate_limit_window_seconds}
                onChange={e => set('rate_limit_window_seconds', e.target.value)} />
            </div>
          </div>
        </div>
      </div>

      <div className="chaos-actions">
        <button className="btn btn--primary btn--sm" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save Chaos Config'}
        </button>
        {msg && (
          <span className={`sp-msg ${msg === 'Saved!' ? 'sp-msg--ok' : 'sp-msg--err'}`}>{msg}</span>
        )}
      </div>
    </div>
  )
}
