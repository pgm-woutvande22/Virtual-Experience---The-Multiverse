import { Physics } from '@react-three/rapier'
import { button, useControls } from 'leva'
import { Fragment } from 'react'

import CombatDice from '../components/combat/CombatDice'
import { useCombatStore, winFight } from '../components/combat/combatStore'
import DiceDebug from '../components/dice/DiceDebug'
import DicePops from '../components/dice/DicePops'
import EnemyMini from '../components/minis/EnemyMini'
import Mini from '../components/minis/Mini'
import { SETTINGS } from '../settings'
import FollowCamera from './FollowCamera'
import PropDice from './PropDice'
import Room from './Room'
import Table, { TABLE_TOP_Y } from './Table'

// The goblin's room seen from above, the opening is on the player's side
const GOBLIN_ROOM = [
  '#####',
  '#...#',
  '#...#',
  '#...#',
  '##.##',
]

const Experience = () => {
  // higher than Earth's -9.81 because the dice are ~2 units (= 2 metres) big: this keeps them from feeling floaty
  const { gravity, debug } = useControls('Physics', {
    gravity: { value: -30, min: -80, max: -1, step: 1 },
    debug: true,
  }, { collapsed: true })

  useControls('Combat', { 'win fight': button(winFight) })

  const game = useCombatStore(state => state.game)

  return (
    <>
      <FollowCamera />
      <ambientLight />
      <directionalLight position={[3, 5, 2]} />
      {/* updatePriority: move everything before the camera follows, otherwise it's always one frame behind */}
      <Physics gravity={[0, gravity, 0]} debug={SETTINGS.debugTools && debug} updatePriority={-1}>
        <DiceDebug />
        <CombatDice />
        {/* the key puts every mini and prop die back at its start when the game restarts */}
        <Fragment key={game}>
          {/* squares are 2x2, so odd x and z values are the middle of a square */}
          <Mini position={[5, TABLE_TOP_Y, 1]} />
          <EnemyMini name="Goblin" color="#3f9b3a" range={1} position={[9, TABLE_TOP_Y, -7]} />
          <PropDice />
        </Fragment>
        <Room layout={GOBLIN_ROOM} position={[9, TABLE_TOP_Y, -7]} />
        <Table />
      </Physics>
      <DicePops />
    </>
  )
}

export default Experience
