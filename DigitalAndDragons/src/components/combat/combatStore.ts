import { MathUtils, Vector3 } from 'three'
import { create } from 'zustand'

import { TABLE_HALF_SIZE, TABLE_TOP_Y } from '../../scene/Table'
import { DIE_THROW, type DieType } from '../dice/diceConfig'
import { createThrow } from '../dice/diceMath'
import type { ThrowData } from '../dice/DiceThrow'
import { type Square, useGridStore } from '../minis/gridStore'
import {
  type Attack,
  ENEMY_ATTACK,
  ENEMY_HUE,
  ENEMY_THINK_TIME,
  PLAYER_ATTACK,
  PLAYER_HEALTH,
  PLAYER_HUE,
  READ_TIME,
  ROLL_TIMEOUT,
  THROW_DISTANCE,
  THROW_HEIGHT,
} from './combatConfig'

type Fighter = 'player' | 'enemy'

export type Enemy = {
  id: string
  name: string
  square: Square
  maxHealth: number
}

type CombatStore = {
  phase: 'explore' | 'initiative' | 'playerTurn' | 'enemyTurn' | 'won' | 'lost'
  enemy: Enemy | null // who the player is fighting
  playerHealth: number
  enemyHealth: number
  message: string
  action: string | null // text on the button, null while the player has to wait
  throwData: ThrowData | null // the dice on the table
  defeated: string[] // ids of the enemies that are gone
  game: number // goes up when the game restarts, so the minis are rebuilt at their start
}

const NEW_GAME = {
  phase: 'explore',
  enemy: null,
  playerHealth: PLAYER_HEALTH,
  enemyHealth: 0,
  message: '',
  action: null,
  throwData: null,
  defeated: [],
} satisfies Partial<CombatStore>

// The state of the fight. How a fight goes:
// startCombat -> initiative -> playerTurn <-> enemyTurn -> won or lost
export const useCombatStore = create<CombatStore>(() => ({ ...NEW_GAME, game: 0 }))

const { getState: get, setState: set } = useCombatStore

// Only one thing is ever waiting to happen, so planning something new cancels the previous plan
let timer: ReturnType<typeof setTimeout> | undefined
const after = (time: number, next: () => void) => {
  clearTimeout(timer)
  timer = setTimeout(next, time)
}

// What to do with the current throw once it has landed, null when that has already happened
let onLanded: ((values: number[]) => void) | null = null

// Throws dice from the camera to the middle of the fight, between the two minis
const throwDice = (dice: { type: DieType, by: Fighter }[], landed: (values: number[]) => void) => {
  const { playerSquare, camera } = useGridStore.getState()
  const { enemy, throwData } = get()
  if (!playerSquare || !camera || !enemy) return

  const target = new Vector3(
    (playerSquare[0] + enemy.square[0]) / 2,
    TABLE_TOP_Y,
    (playerSquare[1] + enemy.square[1]) / 2,
  )

  // start on the camera's side of the fight, but always inside the walls around the table
  const origin = camera.position.clone().sub(target).setY(0).clampLength(0, THROW_DISTANCE).add(target)
  const limit = TABLE_HALF_SIZE - 2
  origin.x = MathUtils.clamp(origin.x, -limit, limit)
  origin.y = TABLE_TOP_Y + THROW_HEIGHT
  origin.z = MathUtils.clamp(origin.z, -limit, limit)

  const launches = createThrow(dice.map(die => die.type), DIE_THROW, origin.toArray(), target.toArray())

  onLanded = landed
  set({
    action: null,
    throwData: {
      id: (throwData?.id ?? 0) + 1,
      dice: launches.map((launch, i) => {
        const byPlayer = dice[i].by === 'player'
        return { ...launch, hue: byPlayer ? PLAYER_HUE : ENEMY_HUE, canBeSpecial: byPlayer }
      }),
    },
  })

  after(ROLL_TIMEOUT, () => throwDice(dice, landed))
}

// Called when all dice have landed. A die that gets bumped afterwards doesn't count again
export const finishThrow = (id: number, values: number[]) => {
  if (id !== get().throwData?.id || !onLanded) return

  const landed = onLanded
  onLanded = null
  landed(values)
}

export const startCombat = (enemy: Enemy) => {
  if (get().phase !== 'explore') return

  set({
    phase: 'initiative',
    enemy,
    playerHealth: PLAYER_HEALTH,
    enemyHealth: enemy.maxHealth,
    message: `A ${enemy.name} attacks! Highest roll goes first.`,
    action: 'Throw the die',
  })
}

const rollInitiative = () => {
  set({ message: 'Highest roll goes first...' })

  throwDice([{ type: 'D20', by: 'player' }, { type: 'D20', by: 'enemy' }], ([player, enemy]) => {
    const playerFirst = player >= enemy // the player wins a tie
    const name = get().enemy?.name
    set({ message: `You: ${player}  ${name}: ${enemy}. ${playerFirst ? 'You go' : `The ${name} goes`} first!` })
    after(READ_TIME, playerFirst ? startPlayerTurn : startEnemyTurn)
  })
}

const startPlayerTurn = () => set({
  phase: 'playerTurn',
  message: `Your turn! Roll ${PLAYER_ATTACK.hitOn} or higher to hit.`,
  action: 'Attack',
})

const startEnemyTurn = () => {
  set({ phase: 'enemyTurn', message: `The ${get().enemy?.name} attacks!`, action: null })
  after(ENEMY_THINK_TIME, () => rollAttack('enemy', ENEMY_ATTACK))
}

// D20 to see if it hits, then the damage die
const rollAttack = (by: Fighter, attack: Attack) => {
  const who = by === 'player' ? 'You' : `The ${get().enemy?.name}`
  const s = by === 'player' ? '' : 's' // you hit, the goblin hits
  set({ message: `${who} need${s} ${attack.hitOn} or higher...` })

  throwDice([{ type: 'D20', by }], ([roll]) => {
    // a 20 always hits for double damage, a 1 always misses
    const critical = roll === 20
    const hit = critical || (roll !== 1 && roll >= attack.hitOn)

    if (!hit) {
      set({ message: roll === 1 ? `A 1! ${who} trip${s} and miss${s && 'es'}!` : `${roll}... ${who} miss${s && 'es'}.` })
      after(READ_TIME, by === 'player' ? startEnemyTurn : startPlayerTurn)
      return
    }

    set({ message: critical ? `A 20! Critical hit, double damage!` : `${roll}! ${who} hit${s}!` })
    after(READ_TIME, () => rollDamage(by, attack, critical))
  })
}

const rollDamage = (by: Fighter, attack: Attack, critical: boolean) => {
  set({ message: 'How much damage?' })

  throwDice([{ type: attack.damageDie, by }], ([roll]) => {
    const damage = (roll + attack.damageBonus) * (critical ? 2 : 1)
    const bonus = attack.damageBonus ? ` + ${attack.damageBonus}` : ''
    const sum = critical ? `${bonus ? `(${roll}${bonus})` : roll} x 2 = ` : bonus && `${roll}${bonus} = `

    if (by === 'player') {
      const enemyHealth = Math.max(0, get().enemyHealth - damage)
      set({ enemyHealth, message: `${sum}${damage} damage!` })
      after(READ_TIME, enemyHealth === 0 ? win : startEnemyTurn)
    }
    else {
      const playerHealth = Math.max(0, get().playerHealth - damage)
      set({ playerHealth, message: `You take ${sum}${damage} damage!` })
      after(READ_TIME, playerHealth === 0 ? lose : startPlayerTurn)
    }
  })
}

const win = () => set(({ enemy, defeated }) => ({
  phase: 'won',
  message: `You defeated the ${enemy?.name}!`,
  action: 'Continue',
  throwData: null,
  defeated: enemy ? [...defeated, enemy.id] : defeated,
}))

// Debug: skip to the end of the fight
export const winFight = () => {
  const { phase } = get()
  if (phase === 'explore' || phase === 'won' || phase === 'lost') return

  clearTimeout(timer)
  onLanded = null
  set({ enemyHealth: 0 })
  win()
}

const lose = () => set(({ enemy }) => ({
  phase: 'lost',
  message: `The ${enemy?.name} was too strong...`,
  action: 'Try again',
  throwData: null,
}))

const restart = () => {
  clearTimeout(timer)
  onLanded = null
  useGridStore.setState({ playerSquare: null }) // forget the old spot, or the fight would start again right away
  set(({ game }) => ({ ...NEW_GAME, game: game + 1 }))
}

// The one button of the game: what it does depends on where we are in the fight
export const act = () => {
  const { phase, action } = get()
  if (!action) return

  if (phase === 'initiative') rollInitiative()
  else if (phase === 'playerTurn') rollAttack('player', PLAYER_ATTACK)
  else if (phase === 'won') set({ phase: 'explore', enemy: null, message: '', action: null })
  else if (phase === 'lost') restart()
}
