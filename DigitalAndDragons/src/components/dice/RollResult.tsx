import { Html } from '@react-three/drei'

import type { SpecialRoll } from './diceConfig'

type RollResultProps = {
  value: number
  position: [number, number, number]
  special?: SpecialRoll
  onDone: () => void
}

// The number that pops up above a die, floats up and fades out (see .roll-result in App.css)
const RollResult = ({ value, position, special, onDone }: RollResultProps) => {
  return (
    <Html position={position} center>
      <div className={special ? `roll-result roll-result-${special}` : 'roll-result'} onAnimationEnd={onDone}>{value}</div>
    </Html>
  )
}

export default RollResult
