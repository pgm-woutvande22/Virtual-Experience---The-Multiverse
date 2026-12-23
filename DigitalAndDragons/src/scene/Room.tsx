import { RigidBody } from '@react-three/rapier'
import { useEffect, useId, useMemo } from 'react'

import { blockSquare, type Square } from '../components/minis/gridStore'
import { SQUARE_SIZE } from './Table'

const WALL_HEIGHT = 1.4 // low enough to look and throw dice over
const WALL_COLORS = ['#6d6878', '#625d6d'] // take turns, so you can see the separate blocks

type RoomProps = {
  position: [number, number, number] // middle of the room, on the table
  // The room seen from above, every character is one square: # is a wall, anything else is floor.
  // Use an odd number of rows and columns, so it lines up with the grid
  layout: string[]
}

const Room = ({ position, layout }: RoomProps) => {
  const [x, y, z] = position

  const walls = useMemo(() => layout.flatMap((row, rowIndex) =>
    [...row].flatMap((character, column): { square: Square, color: string }[] => character === '#'
      ? [{
          square: [
            x + (column - (row.length - 1) / 2) * SQUARE_SIZE,
            z + (rowIndex - (layout.length - 1) / 2) * SQUARE_SIZE,
          ],
          color: WALL_COLORS[(rowIndex + column) % 2],
        }]
      : [])), [layout, x, z])

  // minis can't walk through the walls
  const id = useId()
  useEffect(() => {
    const unblock = walls.map(({ square }, i) => blockSquare(`${id}-${i}`, square))
    return () => unblock.forEach(free => free())
  }, [walls, id])

  return (
    <RigidBody type="fixed" colliders="cuboid" friction={0.8}>
      {walls.map(({ square, color }) => (
        <mesh key={square.join()} position={[square[0], y + WALL_HEIGHT / 2, square[1]]} castShadow receiveShadow>
          <boxGeometry args={[SQUARE_SIZE, WALL_HEIGHT, SQUARE_SIZE]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </RigidBody>
  )
}

export default Room
