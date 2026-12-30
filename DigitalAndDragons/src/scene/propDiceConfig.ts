import type { DieType } from '../components/dice/diceConfig'

export type PropDie = {
  type: DieType // D4, D6, D8, D12 or D20
  position: [x: number, z: number] // same x and z as the minis: odd numbers are the middle of a square
  value?: number // the number on top (default 1)
  turn?: number // degrees, turns it around while it stays flat on the table (default 0)
  hue?: number // colour from 0 to 1: 0 red, 0.17 yellow, 0.33 green, 0.6 blue, 0.8 purple (default 0)
  scale?: number // 1 is the size of the dice you throw (default 1)
  blocks?: boolean // false: minis can walk through it (default true)
}

// Dice that just lie on the table as decoration. Add, remove or move them here and save to see the result.
// The table goes from -20 to 20. x: left to right, z: away from you to towards you (at the start of the game)
export const PROP_DICE: PropDie[] = [
  { type: 'D20', position: [-13, 24], value: 20, turn: 20, scale: 1.2 },
  { type: 'D6', position: [-12, 21], value: 4, turn: 35 },
  { type: 'D8', position: [-9, 23], value: 7, turn: -60 },
  { type: 'D4', position: [-10, 25], value: 4 },
  { type: 'D6', position: [-10, 20], value: 6, turn: -45 },
  { type: 'D20', position: [-18, -23], value: 20, hue: 0.69, scale: 2 },
  { type: 'D6', position: [-7, 21], value: 3, turn: -120 },
]
