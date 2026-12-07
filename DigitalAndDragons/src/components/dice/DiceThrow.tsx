import { useEffect, useState } from 'react'

import type { DieLaunch, DiePhysics, DieThrow } from './diceConfig'
import Die from './Die'

export type ThrowData = {
  id: number // a new id for every throw, so all dice are rebuilt fresh
  dice: DieLaunch[]
}

type DiceThrowProps = {
  throwData: ThrowData
  physics?: Partial<DiePhysics>
  throwSettings?: Partial<DieThrow>
  onComplete?: (results: number[], total: number) => void // called once every die has landed
}

// Throws a set of dice at the same time and adds up the result once they've all landed
const DiceThrow = ({ throwData, physics, throwSettings, onComplete }: DiceThrowProps) => {
  // result of each die, by index (a die can land again after being hit, then its result is replaced)
  const [results, setResults] = useState<Record<number, number>>({})

  const values = Object.values(results)
  const allLanded = values.length === throwData.dice.length
  const total = values.reduce((sum, value) => sum + value, 0)

  useEffect(() => {
    if (!allLanded) return
    console.log(`Threw ${throwData.dice.map(d => d.type).join(' + ')}: ${values.join(' + ')} = ${total}`)
    onComplete?.(values, total)
    // only report when the results change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results])

  return (
    <>
      {throwData.dice.map((launch, i) => (
        <Die
          key={`${throwData.id}-${i}`}
          type={launch.type}
          launch={launch}
          physics={physics}
          throwSettings={throwSettings}
          onResult={value => setResults(current => ({ ...current, [i]: value }))}
        />
      ))}
    </>
  )
}

export default DiceThrow
