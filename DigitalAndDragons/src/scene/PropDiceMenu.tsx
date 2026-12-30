import './PropDiceMenu.css'

import { type KeyboardEvent, useState } from 'react'

import { DICE, type DieType } from '../components/dice/diceConfig'
import { useGridStore } from '../components/minis/gridStore'
import { addDie, changeDie, removeDie, saveDice, selectDie, usePropDiceStore } from './propDiceStore'
import { SQUARE_SIZE } from './Table'

const DIE_TYPES = Object.keys(DICE) as DieType[]

// Debug menu to place the decoration dice, shown when debugTools is on in settings.ts
const PropDiceMenu = () => {
  const { dice, selected, saved } = usePropDiceStore()
  const player = useGridStore(state => state.playerSquare)
  const [status, setStatus] = useState('')

  const die = selected === null ? undefined : dice[selected]
  const change = (values: Parameters<typeof changeDie>[1]) => {
    if (selected !== null) changeDie(selected, values)
  }

  // next to the player, on the side of the middle of the table
  const add = () => {
    const [x, z] = player ?? [1, 1]
    addDie({ type: 'D20', position: [x + (x > 0 ? -2 : 2) * SQUARE_SIZE, z], value: 20, hue: 0.8 })
  }

  const save = async () => {
    try {
      await saveDice()
      setStatus('Saved!')
    }
    catch {
      setStatus('Saving only works with npm run dev')
    }
    setTimeout(() => setStatus(''), 2500)
  }

  // don't walk or attack while typing in the menu
  const keepKeys = (event: KeyboardEvent) => {
    const isTyping = event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement
    if (isTyping || event.code === 'Space') event.stopPropagation()
  }

  return (
    <details className="props-menu" open onKeyDown={keepKeys}>
      <summary>Prop dice</summary>

      {player && <p className="props-hint">{`Your mini is at x ${player[0]}, z ${player[1]}`}</p>}

      <ul className="props-list">
        {dice.map(({ type, position }, i) => (
          <li key={i}>
            <button aria-pressed={i === selected} onClick={() => selectDie(i === selected ? null : i)}>
              <span>{type}</span>
              <span>{position.join(', ')}</span>
            </button>
          </li>
        ))}
      </ul>

      {die && selected !== null && (
        <div className="props-form" key={selected}>
          <label>
            type
            <select
              value={die.type}
              onChange={(event) => {
                const type = event.target.value as DieType
                change({ type, value: Math.min(die.value ?? 1, DICE[type].faces.length) })
              }}
            >
              {DIE_TYPES.map(type => <option key={type}>{type}</option>)}
            </select>
          </label>
          <NumberField label="x" value={die.position[0]} onChange={x => change({ position: [x, die.position[1]] })} />
          <NumberField label="z" value={die.position[1]} onChange={z => change({ position: [die.position[0], z] })} />
          <label>
            number on top
            <select value={die.value ?? 1} onChange={event => change({ value: Number(event.target.value) })}>
              {DICE[die.type].faces.map((_, i) => <option key={i}>{i + 1}</option>)}
            </select>
          </label>
          <NumberField label="turn" step={15} value={die.turn ?? 0} onChange={turn => change({ turn })} />
          <NumberField label="size" step={0.1} min={0.1} value={die.scale ?? 1} onChange={scale => change({ scale })} />
          <label>
            colour
            <input
              className="props-hue"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={die.hue ?? 0}
              onChange={event => change({ hue: Number(event.target.value) })}
            />
          </label>
          <label>
            blocks minis
            <input
              type="checkbox"
              checked={die.blocks ?? true}
              onChange={event => change({ blocks: event.target.checked })}
            />
          </label>
          <button onClick={() => removeDie(selected)}>Remove this die</button>
        </div>
      )}

      <div className="props-actions">
        <button onClick={add}>Add die</button>
        <button onClick={save} disabled={dice === saved}>Save</button>
      </div>
      <p className="props-hint" role="status">{status || (dice === saved ? '' : 'Not saved yet')}</p>
    </details>
  )
}

type NumberFieldProps = {
  label: string
  value: number
  step?: number
  min?: number
  onChange: (value: number) => void
}

const NumberField = ({ label, value, step = 1, min = -Infinity, onChange }: NumberFieldProps) => {
  // what you're typing, so you can empty the field or start with a minus
  const [draft, setDraft] = useState<string | null>(null)

  return (
    <label>
      {label}
      <input
        type="number"
        step={step}
        value={draft ?? value}
        onChange={(event) => {
          setDraft(event.target.value)
          const number = event.target.valueAsNumber
          if (Number.isFinite(number) && number >= min) onChange(number)
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  )
}

export default PropDiceMenu
