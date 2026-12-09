import { useEffect, useMemo, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'

import { playTune } from '../arcade/sound'
import { Icon } from '../components/Icon'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { confettiLayout, seedFromText, type ConfettiPiece } from './confetti'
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

function pieceStyle(piece: ConfettiPiece): CSSProperties {
  return {
    left: `${piece.left}%`,
    top: piece.kind === 'rest' ? `${piece.top}px` : undefined,
    width: piece.size,
    height: piece.size,
    background: `var(--${piece.colour})`,
    animationDelay: `${piece.delayMs}ms`,
    animationDuration: `${piece.durationMs}ms`,
  }
}

export function LevelClear({ xp, message, onReplay, nextHref, recap }: LevelClearProps) {
  // The confetti comes from a seed, so a render never changes it.
  const pieces = useMemo(() => confettiLayout(seedFromText(`${xp} ${message}`)), [xp, message])

  // The happy tune, once, when the screen appears (only with sound on in settings).
  const played = useRef(false)
  useEffect(() => {
    if (played.current) return
    played.current = true
    playTune()
  }, [])

  return (
    <>
      <div className={styles.banner} role="status">
        {/* Decoration only: behind the text and buttons, never in their way. */}
        <div className={styles.confetti} aria-hidden="true" data-testid="confetti">
          {pieces.map((piece, i) => (
            <span key={i} className={piece.kind === 'rest' ? styles.rest : styles.fall} style={pieceStyle(piece)} />
          ))}
        </div>
        <div className={styles.cheer}>
          <span className={styles.dance}>
            <Pip size={64} mood="cheer" title="" />
          </span>
          <div className={styles.text}>
            <span className={styles.title}>
              <Icon name="star" size={36} />
              Level clear! +{xp} XP
            </span>
            <span className={styles.message}>{message}</span>
          </div>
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
