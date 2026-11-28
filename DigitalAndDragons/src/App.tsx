import './App.css'

import { Canvas } from '@react-three/fiber'
import { Perf } from 'r3f-perf'
import { Suspense } from 'react'

import Experience from './scene/Experience'

function App() {
  return (
    <>
      <Canvas>
        <Perf />
        <Suspense fallback={null}>
          <Experience></Experience>
        </Suspense>
      </Canvas>
    </>
  )
}

export default App
