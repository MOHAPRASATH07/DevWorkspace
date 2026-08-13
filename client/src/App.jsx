import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar.jsx'
import Topbar from './components/Topbar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Endpoints from './pages/Endpoints.jsx'
import History from './pages/History.jsx'
import Timeline from './pages/Timeline.jsx'
import Search from './pages/Search.jsx'
import DiffViewer from './pages/DiffViewer.jsx'
import Settings from './pages/Settings.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { ToastProvider } from './context/ToastContext.jsx'

export default function App() {
  const [activePage, setActivePage]             = useState('dashboard')
  const [theme, setTheme]                       = useState('dark')
  const [themeLoaded, setThemeLoaded]           = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [focusEndpointId, setFocusEndpointId]   = useState(null)

  // Load persisted theme on mount
  useEffect(() => {
    fetch('/api/admin/settings')
      .then(r => r.json())
      .then(s => {
        if (s.theme === 'light' || s.theme === 'dark') setTheme(s.theme)
      })
      .catch(() => {})
      .finally(() => setThemeLoaded(true))
  }, [])

  useEffect(() => {
    const handler = (e) => setActivePage(e.detail)
    window.addEventListener('navigate', handler)
    return () => window.removeEventListener('navigate', handler)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)')
    const handler = (e) => setSidebarCollapsed(e.matches)
    setSidebarCollapsed(mq.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  function handleThemeToggle() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: next }),
    }).catch(() => {})
  }

  function handleNavigate(page) {
    if (page !== 'endpoints') setFocusEndpointId(null)
    setActivePage(page)
  }

  function renderPage() {
    switch (activePage) {
      case 'endpoints': return <Endpoints focusEndpointId={focusEndpointId} onFocusConsumed={() => setFocusEndpointId(null)} />
      case 'search':    return <Search onEndpointFocus={id => setFocusEndpointId(id)} />
      case 'history':   return <History />
      case 'timeline':  return <Timeline />
      case 'diff':      return <DiffViewer />
      case 'settings':  return <Settings />
      default:          return <Dashboard />
    }
  }

  // Don't render until theme is loaded to avoid flash
  if (!themeLoaded) return null

  return (
    <ToastProvider>
      <div className="app-shell">
        <Topbar theme={theme} onThemeToggle={handleThemeToggle} />
        <div className="app-body">
          <Sidebar
            activePage={activePage}
            onNavigate={handleNavigate}
            collapsed={sidebarCollapsed}
          />
          <main className="main-content">
            <ErrorBoundary>
              {renderPage()}
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
