const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '⊞' },
  { id: 'endpoints', label: 'Endpoints', icon: '⬡' },
  { id: 'history',   label: 'History',   icon: '◷' },
  { id: 'timeline',  label: 'Timeline',  icon: '⋮' },
  { id: 'search',    label: 'Search',    icon: '⌕' },
  { id: 'diff',      label: 'Diff',      icon: '⇄' },
  { id: 'settings',  label: 'Settings',  icon: '⚙' },
]

export default function Sidebar({ activePage, onNavigate, collapsed }) {
  return (
    <aside className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}`}>
      <nav className="sidebar__nav">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            className={`sidebar__item${activePage === item.id ? ' sidebar__item--active' : ''}`}
            onClick={() => onNavigate(item.id)}
            title={item.label}
          >
            <span className="sidebar__icon">{item.icon}</span>
            {!collapsed && <span className="sidebar__label">{item.label}</span>}
          </button>
        ))}
      </nav>
    </aside>
  )
}
