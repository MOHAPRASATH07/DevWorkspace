import ChaosPanel from '../components/ChaosPanel.jsx'

export default function Settings() {
  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h2>Settings</h2>
          <p className="page-subtitle">Global configuration for DevWorkspace</p>
        </div>
      </div>

      <div className="settings-sections">
        <section className="settings-card">
          <h3 className="settings-card-title">🔥 Global Chaos Mode</h3>
          <p className="settings-card-desc">
            Applies to all endpoints that don't have their own chaos config.
            Per-endpoint chaos config always takes priority.
          </p>
          <ChaosPanel endpointId={null} />
        </section>
      </div>
    </div>
  )
}
