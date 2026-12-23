import DiceThrow from '../dice/DiceThrow'
import { finishThrow, useCombatStore } from './combatStore'

// The dice of the fight, thrown by combatStore
const CombatDice = () => {
  const throwData = useCombatStore(state => state.throwData)
  if (!throwData) return null

  return (
    <DiceThrow
      key={throwData.id}
      throwData={throwData}
      onComplete={values => finishThrow(throwData.id, values)}
    />
  )
}

export default CombatDice
