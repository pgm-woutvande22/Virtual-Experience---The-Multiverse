import './App.css'

import { Canvas } from '@react-three/fiber'
import { Perf } from 'r3f-perf'
import { Suspense } from 'react'

import CombatUI from './components/combat/CombatUI'
import Experience from './scene/Experience'

function App() {
  return (
    <>
      <Canvas>
        <Perf position="top-left" />
        <Suspense fallback={null}>
          <Experience></Experience>
        </Suspense>
      </Canvas>
      <CombatUI />
    </>
  )
}

export default App
