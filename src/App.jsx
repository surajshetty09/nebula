import { useState } from 'react'
import Canvas from './Canvas'
import UI from './UI'

const MODES = ['galaxy', 'vortex', 'web', 'ripple', 'fireworks']

export default function App() {
  const [mode, setMode] = useState('galaxy')

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <Canvas mode={mode} />
      <UI mode={mode} setMode={setMode} modes={MODES} />
    </div>
  )
}
