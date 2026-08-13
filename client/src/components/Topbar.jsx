import { useState, useEffect } from 'react'

export default function Topbar({ theme, onThemeToggle }) {
  const [serverStatus, setServerStatus] = useState('checking')

  useEffect(() => {
    const check = () => {
      fetch('/api/health')
        .then(r => r.json())
        .then(d => setServerStatus(d.status === 'ok' && d.database === 'connected' ? 'ok' : 'error'))
        .catch(() => setServerStatus('error'))
    }
    check()
    const id = setInterval(check, 5000)
    return () => clearInterval(id)
  }, [])

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <span className="topbar__logo">⬡</span>
        <span className="topbar__name">DevWorkspace</span>
      </div>
      <div className="topbar__actions">
        <div className="topbar__status" title={`Server: ${serverStatus}`}>
          <span className={`status-dot status-dot--${serverStatus}`} />
          <span className="status-label">
            {serverStatus === 'ok' ? 'Server OK' : serverStatus === 'error' ? 'Server Error' : 'Checking…'}
          </span>
        </div>
        <button className="topbar__theme-btn" onClick={onThemeToggle} title="Toggle theme">
          {theme === 'dark' ? '☀' : '☾'}
        </button>
      </div>
    </header>
  )
}
