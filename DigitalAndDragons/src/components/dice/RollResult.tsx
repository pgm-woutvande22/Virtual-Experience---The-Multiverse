import { Html } from '@react-three/drei'

type RollResultProps = {
  value: number
  position: [number, number, number]
  onDone: () => void
}

// The number that pops up above a die, floats up and fades out (see .roll-result in App.css)
const RollResult = ({ value, position, onDone }: RollResultProps) => {
  return (
    <Html position={position} center>
      <div className="roll-result" onAnimationEnd={onDone}>{value}</div>
    </Html>
  )
}

export default RollResult
