import { useProgress } from '../game/ProgressContext'
import { completedCount, earnedXp } from '../game/progress'
import { Icon } from './Icon'
import styles from './XpStar.module.css'

/** The star in the top bar: the player's level (levels cleared) and XP. */
export function XpStar({ className }: { className?: string }) {
  const { progress } = useProgress()
  const level = completedCount(progress)
  const xp = earnedXp(progress)
  return (
    <p className={className ? `${styles.xp} ${className}` : styles.xp}>
      <Icon name="star" size={24} />
      <span className="sr-only">
        Level {level}, {xp} XP
      </span>
      <span aria-hidden="true">
        Lvl {level} · {xp} XP
      </span>
    </p>
  )
}
