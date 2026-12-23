import { OrbitControls } from '@react-three/drei'
import { Physics } from '@react-three/rapier'
import { useControls } from 'leva'

import DiceDebug from '../components/dice/DiceDebug'
import EnemyMini from '../components/minis/EnemyMini'
import Mini from '../components/minis/Mini'
import Table, { TABLE_TOP_Y } from './Table'

const Experience = () => {
  // higher than Earth's -9.81 because the dice are ~2 units (= 2 metres) big: this keeps them from feeling floaty
  const { gravity, debug } = useControls('Physics', {
    gravity: { value: -30, min: -80, max: -1, step: 1 },
    debug: true,
  }, { collapsed: true })

  return (
    <>
      <OrbitControls />
      <ambientLight />
      <directionalLight position={[3, 5, 2]} />
      <Physics gravity={[0, gravity, 0]} debug={debug}>
        <DiceDebug />
        {/* squares are 2x2, so odd x and z values are the middle of a square */}
        <Mini position={[5, TABLE_TOP_Y, 1]} />
        <EnemyMini name="Goblin" range={3} position={[9, TABLE_TOP_Y, -7]} />
        <Table />
      </Physics>
    </>
  )
}

export default Experience
