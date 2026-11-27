import './index.css'

import { Canvas } from '@react-three/fiber'
import { Perf } from 'r3f-perf'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('root')!).render(
  <StrictMode>

    <Canvas>
      <Perf />
      <mesh>
        <torusKnotGeometry />
        <meshNormalMaterial />
      </mesh>
    </Canvas>
  </StrictMode>,
)
