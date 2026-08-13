import { useState, useEffect, useCallback } from 'react'

const STATE_TYPES = [
  {
    value: 'none',
    label: 'None',
    desc:  'No stateful behaviour — endpoint responds normally.',
  },
  {
    value: 'login',
    label: '🔑 Login',
    desc:  'Generates a real UUID token on every POST and stores it. Merges token + session_id into the response body.',
  },
  {
    value: 'protected',
    label: '🔒 Protected',
    desc:  'Requires Authorization: Bearer <token> from a Login endpoint. Returns 401 if missing or invalid.',
  },
  {
    value: 'counter',
    label: '🔢 Counter',
    desc:  'Increments a count on every request. Adds count field to the response. Optionally resets at a limit.',
  },
  {
    value: 'store',
    label: '🗄 Store',
    desc:  'POST/PUT/PATCH merges request body into a persistent store. GET returns the current store. Simulates a real database.',
  },
  {
    value: 'toggle',
    label: '🔀 Toggle',
    desc:  'Alternates between two response bodies on each request. Perfect for follow/unfollow, like/unlike, enable/disable.',
  },
  {
    value: 'sequence',
    label: '📋 Sequence',
    desc:  'Cycles through an ordered list of responses one per request. Perfect for order status, onboarding steps, pagination.',
  },
]

// ── sub-editors ────────────────────────────────────────────────────────────

function CounterConfig({ cfg, onChange }) {
  return (
    <div className="sp-config-grid">
      <div className="sp-field">
        <label className="sp-label">Reset at limit</label>
        <input
          className="sp-input"
          type="number" min="1" placeholder="e.g. 100 (leave blank = never)"
          value={cfg.limit ?? ''}
          onChange={e => onChange({ ...cfg, limit: e.target.value || undefined })}
        />
      </div>
      <div className="sp-field">
        <label className="sp-label">Reset to value</label>
        <input
          className="sp-input"
          type="number" min="0" placeholder="e.g. 0 (default: 1)"
          value={cfg.reset_to ?? ''}
          onChange={e => onChange({ ...cfg, reset_to: e.target.value || undefined })}
        />
      </div>
    </div>
  )
}

function JsonEditor({ label, value, onChange, placeholder }) {
  const [raw, setRaw]     = useState('')
  const [err, setErr]     = useState('')

  useEffect(() => {
    setRaw(value ? JSON.stringify(value, null, 2) : '')
  }, [])

  function handleChange(v) {
    setRaw(v)
    if (!v.trim()) { setErr(''); onChange(null); return }
    try { const p = JSON.parse(v); setErr(''); onChange(p) }
    catch (e) { setErr(e.message) }
  }

  return (
    <div className="sp-field" style={{ width: '100%' }}>
      <label className="sp-label">{label}</label>
      <textarea
        className={`lb-textarea${err ? ' ef-textarea--error' : ''}`}
        rows={4}
        placeholder={placeholder}
        value={raw}
        onChange={e => handleChange(e.target.value)}
      />
      {err && <span className="ef-json-error">⚠ {err}</span>}
    </div>
  )
}

function ToggleConfig({ cfg, onChange }) {
  const responses = cfg.responses ?? [{}, {}]
  function setResponse(idx, val) {
    const next = [...responses]
    next[idx] = val
    onChange({ ...cfg, responses: next })
  }
  return (
    <div className="sp-config-col">
      <JsonEditor
        label="Response A (state 0)"
        value={responses[0]}
        onChange={v => setResponse(0, v ?? {})}
        placeholder={'{\n  "following": false,\n  "label": "Follow"\n}'}
      />
      <JsonEditor
        label="Response B (state 1)"
        value={responses[1]}
        onChange={v => setResponse(1, v ?? {})}
        placeholder={'{\n  "following": true,\n  "label": "Unfollow"\n}'}
      />
    </div>
  )
}

function SequenceConfig({ cfg, onChange }) {
  const responses = cfg.responses ?? []
  const loop      = cfg.loop !== false

  function addStep() {
    onChange({ ...cfg, responses: [...responses, {}] })
  }
  function removeStep(idx) {
    const next = responses.filter((_, i) => i !== idx)
    onChange({ ...cfg, responses: next })
  }
  function setStep(idx, val) {
    const next = [...responses]
    next[idx] = val
    onChange({ ...cfg, responses: next })
  }

  return (
    <div className="sp-config-col">
      <label className="sp-toggle" style={{ marginBottom: 8 }}>
        <input
          type="checkbox" checked={loop}
          onChange={e => onChange({ ...cfg, loop: e.target.checked })}
        />
        <span>Loop back to step 1 after last step</span>
      </label>

      {responses.map((r, idx) => (
        <div key={idx} className="sp-seq-step">
          <div className="sp-seq-step-header">
            <span className="sp-label">Step {idx + 1}</span>
            <button
              className="btn btn--danger btn--sm"
              onClick={() => removeStep(idx)}
              type="button"
            >✕</button>
          </div>
          <JsonEditor
            label=""
            value={r}
            onChange={v => setStep(idx, v ?? {})}
            placeholder={`{\n  "status": "step_${idx + 1}"\n}`}
          />
        </div>
      ))}

      <button className="btn btn--ghost btn--sm" onClick={addStep} type="button">
        + Add Step
      </button>
    </div>
  )
}

// ── live state viewer ──────────────────────────────────────────────────────

function LiveState({ endpointId, stateType, onReset }) {
  const [state, setState]     = useState(null)
  const [resetting, setResetting] = useState(false)

  const load = useCallback(() => {
    fetch(`/api/admin/stateful/${endpointId}/state`)
      .then(r => r.json())
      .then(setState)
      .catch(() => {})
  }, [endpointId])

  useEffect(() => { load() }, [load])

  async function handleReset() {
    setResetting(true)
    try {
      await fetch(`/api/admin/stateful/${endpointId}/reset`, { method: 'DELETE' })
      setState(null)
      onReset?.()
    } catch {}
    finally { setResetting(false) }
  }

  if (!state || !state.entries?.length) {
    return (
      <div className="sp-live-state">
        <span className="sp-label">Live State</span>
        <p className="ec-empty">No state yet — make a request to this endpoint.</p>
      </div>
    )
  }

  // Render differently per type
  const entry = state.entries[0]?.data

  return (
    <div className="sp-live-state">
      <div className="sp-live-header">
        <span className="sp-label">Live State</span>
        <button
          className="btn btn--danger btn--sm"
          onClick={handleReset}
          disabled={resetting}
        >
          {resetting ? '…' : '↺ Reset State'}
        </button>
      </div>

      <div className="sp-live-body">
        {stateType === 'counter' && (
          <div className="sp-live-counter">
            <span className="sp-live-big">{entry?.count ?? 0}</span>
            <span className="sp-label">current count</span>
          </div>
        )}

        {stateType === 'store' && (
          <pre className="sp-live-json">{JSON.stringify(entry, null, 2)}</pre>
        )}

        {stateType === 'toggle' && (
          <div className="sp-live-counter">
            <span className="sp-live-big">State {entry?.index ?? 0}</span>
            <span className="sp-label">{entry?.index === 0 ? 'Response A active' : 'Response B active'}</span>
          </div>
        )}

        {stateType === 'sequence' && (
          <div className="sp-live-counter">
            <span className="sp-live-big">Step {(entry?.index ?? 0) + 1}</span>
            <span className="sp-label">current sequence position</span>
          </div>
        )}

        {stateType === 'login' && (
          <div className="sp-live-tokens">
            <span className="sp-label">{state.entries.length} active token{state.entries.length !== 1 ? 's' : ''}</span>
            {state.entries.slice(0, 3).map((e, i) => (
              <code key={i} className="sp-live-token">{e.data?.token?.slice(0, 16)}…</code>
            ))}
            {state.entries.length > 3 && (
              <span className="ec-empty">+{state.entries.length - 3} more</span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ── main panel ─────────────────────────────────────────────────────────────

export default function StatefulMockPanel({ endpointId }) {
  const [config, setConfig]       = useState(null)
  const [stateType, setStateType] = useState('none')
  const [stateCfg, setStateCfg]   = useState({})
  const [enabled, setEnabled]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [msg, setMsg]             = useState('')
  const [resetKey, setResetKey]   = useState(0)

  useEffect(() => {
    fetch(`/api/admin/stateful/${endpointId}`)
      .then(r => r.json())
      .then(data => {
        if (data) {
          setConfig(data)
          setStateType(data.state_type || 'none')
          setStateCfg(data.state_config || {})
          setEnabled(data.enabled === 1)
        }
      })
      .catch(() => {})
  }, [endpointId])

  async function handleSave() {
    setSaving(true)
    setMsg('')
    try {
      const res = await fetch(`/api/admin/stateful/${endpointId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state_type:   stateType,
          state_config: Object.keys(stateCfg).length ? stateCfg : null,
          enabled,
        }),
      })
      const data = await res.json()
      if (res.ok) { setConfig(data); setMsg('Saved!') }
      else setMsg(data.error || 'Save failed')
    } catch { setMsg('Network error') }
    finally { setSaving(false); setTimeout(() => setMsg(''), 2500) }
  }

  const selected = STATE_TYPES.find(t => t.value === stateType)
  const showLiveState = ['login', 'counter', 'store', 'toggle', 'sequence'].includes(stateType)
    && config?.state_type === stateType

  return (
    <div className="stateful-panel">

      {/* Type selector + enabled toggle */}
      <div className="sp-row">
        <div className="sp-field">
          <label className="sp-label">State Type</label>
          <select
            className="sp-select"
            value={stateType}
            onChange={e => { setStateType(e.target.value); setStateCfg({}) }}
          >
            {STATE_TYPES.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <label className="sp-toggle">
          <input
            type="checkbox"
            checked={enabled}
            onChange={e => setEnabled(e.target.checked)}
          />
          <span>Enabled</span>
        </label>
      </div>

      {/* Description */}
      {selected && stateType !== 'none' && (
        <p className="sp-desc">{selected.desc}</p>
      )}

      {/* Type-specific config */}
      {stateType === 'login' && (
        <div className="sp-info">
          <p>Response will include <code>token</code> and <code>session_id</code> merged into your configured response body.</p>
          <p>Use <strong>Protected</strong> type on other endpoints to validate this token.</p>
        </div>
      )}

      {stateType === 'protected' && (
        <div className="sp-info">
          <p>Send the token from your <strong>Login</strong> endpoint:</p>
          <p><code>Authorization: Bearer &lt;token&gt;</code></p>
          <p>Or as query param: <code>?token=&lt;value&gt;</code></p>
        </div>
      )}

      {stateType === 'counter' && (
        <CounterConfig cfg={stateCfg} onChange={setStateCfg} />
      )}

      {stateType === 'store' && (
        <div className="sp-info">
          <p><strong>POST / PUT / PATCH</strong> — merges request body into the store, returns merged result.</p>
          <p><strong>GET</strong> — returns the current store merged with your configured response body.</p>
          <p>Use <strong>↺ Reset State</strong> below to wipe the store back to empty.</p>
        </div>
      )}

      {stateType === 'toggle' && (
        <ToggleConfig cfg={stateCfg} onChange={setStateCfg} />
      )}

      {stateType === 'sequence' && (
        <SequenceConfig cfg={stateCfg} onChange={setStateCfg} />
      )}

      {/* Save button */}
      <div className="sp-actions">
        <button className="btn btn--primary btn--sm" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save Config'}
        </button>
        {msg && (
          <span className={`sp-msg ${msg === 'Saved!' ? 'sp-msg--ok' : 'sp-msg--err'}`}>
            {msg}
          </span>
        )}
      </div>

      {/* Active badge */}
      {config && stateType !== 'none' && (
        <div className="sp-status">
          <span className={`sp-badge ${config.enabled ? 'sp-badge--on' : 'sp-badge--off'}`}>
            {config.enabled ? '● Active' : '○ Inactive'}
          </span>
          <span className="sp-type-label">{stateType}</span>
        </div>
      )}

      {/* Live state viewer */}
      {showLiveState && (
        <LiveState
          key={resetKey}
          endpointId={endpointId}
          stateType={stateType}
          onReset={() => setResetKey(k => k + 1)}
        />
      )}

    </div>
  )
}
