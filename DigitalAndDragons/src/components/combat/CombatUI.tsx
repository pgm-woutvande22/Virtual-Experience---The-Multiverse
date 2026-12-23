import './CombatUI.css'

import { useEffect } from 'react'

import { PLAYER_HEALTH } from './combatConfig'
import { act, useCombatStore } from './combatStore'

// The panel at the bottom of the screen during a fight: health, what's happening and one button
const CombatUI = () => {
  const { phase, enemy, playerHealth, enemyHealth, message, action } = useCombatStore()

  // space does the same as clicking the button
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat || event.target instanceof HTMLInputElement) return
      event.preventDefault() // don't also click the button when it has focus
      act()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (phase === 'explore' || !enemy) return null

  return (
    <div className="combat">
      <div className="combat-fighters">
        <HealthBar name="You" health={playerHealth} max={PLAYER_HEALTH} active={phase === 'playerTurn'} />
        <HealthBar name={enemy.name} health={enemyHealth} max={enemy.maxHealth} active={phase === 'enemyTurn'} enemy />
      </div>

      <p className="combat-message" aria-live="polite">{message}</p>

      {/* the button keeps its space while it's hidden, so the panel doesn't jump */}
      <button className="combat-action" onClick={act} style={{ visibility: action ? 'visible' : 'hidden' }}>
        {action ?? 'Wait'}
        <span className="combat-key">space</span>
      </button>
    </div>
  )
}

type HealthBarProps = {
  name: string
  health: number
  max: number
  active: boolean // is it their turn
  enemy?: boolean
}

const HealthBar = ({ name, health, max, active, enemy = false }: HealthBarProps) => (
  <div className={`health ${enemy ? 'health-enemy' : ''} ${active ? 'health-active' : ''}`}>
    <div className="health-label">
      <span>{name}</span>
      <span>{`${health}/${max}`}</span>
    </div>
    <div className="health-track">
      <div className="health-fill" style={{ width: `${(health / max) * 100}%` }} />
    </div>
  </div>
)

export default CombatUI
