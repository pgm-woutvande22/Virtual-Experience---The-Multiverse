import { create } from 'zustand'

import { PROP_DICE, type PropDie } from './propDiceConfig'

type PropDiceStore = {
  dice: PropDie[]
  selected: number | null // which die the menu is editing
  saved: PropDie[] // the list in propDiceConfig.ts, to see if there's something to save
}

// The prop dice on the table. Starts with the list from propDiceConfig.ts, PropDiceMenu changes it
export const usePropDiceStore = create<PropDiceStore>(() => ({ dice: PROP_DICE, selected: null, saved: PROP_DICE }))

export const selectDie = (selected: number | null) => usePropDiceStore.setState({ selected })

export const addDie = (die: PropDie) =>
  usePropDiceStore.setState(({ dice }) => ({ dice: [...dice, die], selected: dice.length }))

export const changeDie = (index: number, change: Partial<PropDie>) =>
  usePropDiceStore.setState(({ dice }) => ({
    dice: dice.map((die, i) => i === index ? { ...die, ...change } : die),
  }))

export const removeDie = (index: number) =>
  usePropDiceStore.setState(({ dice }) => ({ dice: dice.filter((_, i) => i !== index), selected: null }))

// Writes the list to propDiceConfig.ts, see vite-plugins/savePropDice.ts
export const saveDice = async () => {
  const { dice } = usePropDiceStore.getState()
  const response = await fetch('/__save-prop-dice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dice),
  })
  if (!response.ok || await response.text() !== 'ok') throw new Error('Saving failed')
  usePropDiceStore.setState({ saved: dice })
}

// Changing propDiceConfig.ts by hand updates the table without a refresh
if (import.meta.hot) {
  import.meta.hot.accept('./propDiceConfig', (config) => {
    if (config) usePropDiceStore.setState({ dice: config.PROP_DICE, saved: config.PROP_DICE })
  })
}
