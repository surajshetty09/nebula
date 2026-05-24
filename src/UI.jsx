import './UI.css'

const META = {
  galaxy:    { label: 'Galaxy',    icon: '✦', hint: 'Hover to bend gravity' },
  vortex:    { label: 'Vortex',    icon: '◎', hint: 'Move to spin particles' },
  web:       { label: 'Web',       icon: '⬡', hint: 'Nearby particles connect' },
  ripple:    { label: 'Ripple',    icon: '◌', hint: 'Mouse creates ripples' },
  fireworks: { label: 'Fireworks', icon: '✸', hint: 'Click to launch a burst' },
}

export default function UI({ mode, setMode, modes }) {
  return (
    <>
      <div className="title">
        <h1>NEBULA</h1>
        <p>Interactive Particle Playground</p>
      </div>

      <nav className="controls" aria-label="Mode selector">
        {modes.map(m => (
          <button
            key={m}
            className={`mode-btn ${mode === m ? 'active' : ''}`}
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
          >
            <span className="mode-icon">{META[m].icon}</span>
            <span className="mode-label">{META[m].label}</span>
          </button>
        ))}
      </nav>

      <div className="hint" key={mode}>
        {META[mode].hint}
      </div>
    </>
  )
}
