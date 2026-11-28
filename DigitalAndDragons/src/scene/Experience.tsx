import { OrbitControls } from '@react-three/drei'
import { Physics } from '@react-three/rapier'

import Die from '../components/dice/Die'
import Table from './Table'

const Experience = () => {
  return (
    <>
      <OrbitControls />
      <Physics debug>
        <Die />
        <Table />
      </Physics>
    </>
  )
}

export default Experience
