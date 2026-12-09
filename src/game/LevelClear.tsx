import { Link } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { PixelButton } from '../components/PixelButton'
import { RecapCard } from './RecapCard'
import styles from './LevelClear.module.css'

type LevelClearProps = {
  xp: number
  message: string
  onReplay: () => void
  /** Route to the next level, or null if this is the last unlocked level. */
  nextHref: string | null
  /** The level's "You learned" points, shown under the banner. */
  recap?: string[]
}

export function LevelClear({ xp, message, onReplay, nextHref, recap }: LevelClearProps) {
  return (
    <>
      <div className={styles.banner} role="status">
        <div className={styles.text}>
          <span className={styles.title}>
            <Icon name="star" size={36} />
            Level clear! +{xp} XP
          </span>
          <span className={styles.message}>{message}</span>
        </div>
        <div className={styles.actions}>
          <PixelButton variant="secondary" onClick={onReplay}>
            Replay
          </PixelButton>
          {nextHref ? (
            <PixelButton to={nextHref}>Next level</PixelButton>
          ) : (
            <PixelButton to="/map">Back to map</PixelButton>
          )}
        </div>
      </div>
      {recap && recap.length > 0 ? (
        <RecapCard recap={recap} footer={<Link to="/recap">See all your recaps</Link>} />
      ) : null}
    </>
  )
}
