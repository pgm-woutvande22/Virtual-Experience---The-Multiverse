import type { DieType } from '../dice/diceConfig'

export type Attack = {
  hitOn: number // this number or higher on the D20 is a hit
  damageDie: DieType
  damageBonus: number // added to the damage die
}

export const PLAYER_HEALTH = 20

export const PLAYER_ATTACK: Attack = { hitOn: 8, damageDie: 'D6', damageBonus: 2 }
export const ENEMY_ATTACK: Attack = { hitOn: 11, damageDie: 'D6', damageBonus: 0 }

// Pauses in milliseconds, so people have time to read what happened
export const READ_TIME = 1800
export const ENEMY_THINK_TIME = 1000 // before the enemy throws
export const ROLL_TIMEOUT = 9000 // throw again if the dice still haven't landed (e.g. they fell off the table)

// Dice colours, as a hue from 0 to 1 (see diceMaterial.ts)
export const PLAYER_HUE = 0.6
export const ENEMY_HUE = 0

// The dice are thrown from just in front of the camera towards the fight
export const THROW_DISTANCE = 12 // how far from the fight they start, also when you're zoomed out further
export const THROW_HEIGHT = 7 // above the table
