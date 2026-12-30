import './App.css'

import { Canvas } from '@react-three/fiber'
import { Leva } from 'leva'
import { Perf } from 'r3f-perf'
import { Suspense } from 'react'

import CombatUI from './components/combat/CombatUI'
import Experience from './scene/Experience'
import PropDiceMenu from './scene/PropDiceMenu'
import { SETTINGS } from './settings'

function App() {
  return (
    <>
      <Leva hidden={!SETTINGS.debugTools} />
      <Canvas>
        {SETTINGS.debugTools && <Perf position="top-left" />}
        <Suspense fallback={null}>
          <Experience></Experience>
        </Suspense>
      </Canvas>
      <CombatUI />
      {SETTINGS.debugTools && <PropDiceMenu />}
    </>
  )
}

export default App
