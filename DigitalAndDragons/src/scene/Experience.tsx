import { OrbitControls } from '@react-three/drei'
import { Physics } from '@react-three/rapier'

import DiceDebug from '../components/dice/DiceDebug'
import Table from './Table'

const Experience = () => {
  return (
    <>
      <OrbitControls />
      <ambientLight />
      <directionalLight position={[3, 5, 2]} />
      <Physics debug>
        <DiceDebug />
        <Table />
      </Physics>
    </>
  )
}

export default Experience
