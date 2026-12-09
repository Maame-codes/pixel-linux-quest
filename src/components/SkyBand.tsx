import type { ReactNode } from 'react'

import { Icon } from './Icon'
import styles from './SkyBand.module.css'

type SkyBandProps = {
  children: ReactNode
  /** The colour of the strip along the bottom: a world's colour, or blue. */
  colour?: string
  className?: string
}

// Where the stars sit, in percent of the band, and when each one twinkles.
const STARS: readonly (readonly [left: number, top: number, delay: number])[] = [
  [6, 38, 0],
  [14, 62, 1.2],
  [23, 14, 2.1],
  [35, 70, 0.6],
  [48, 22, 1.7],
  [57, 82, 2.6],
  [67, 44, 0.3],
  [79, 68, 1.4],
  [90, 16, 2.3],
  [96, 56, 0.9],
]

/**
 * A band of night sky: twinkling pixel stars, drifting pixel clouds and a
 * coloured strip along the bottom. The sky is decoration, hidden from screen
 * readers; what the band says is its children.
 */
export function SkyBand({ children, colour = 'var(--blue)', className }: SkyBandProps) {
  return (
    <div className={className ? `${styles.band} ${className}` : styles.band} style={{ borderBottomColor: colour }}>
      <div className={styles.sky} aria-hidden="true" data-sky="">
        {STARS.map(([left, top, delay], i) => (
          <span
            key={i}
            className={styles.star}
            style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${delay}s` }}
          />
        ))}
        <Icon name="cloud" size={72} className={`${styles.cloud} ${styles.cloudA}`} />
        <Icon name="cloud" size={60} className={`${styles.cloud} ${styles.cloudB}`} />
      </div>
      <div className={styles.inner}>{children}</div>
    </div>
  )
}
