import type { CSSProperties } from 'react'

import styles from './StepTrail.module.css'

type StepTrailProps = {
  /** How many steps there are. */
  total: number
  /** The step the player is on, from 0. Past the end (or -1) when none is. */
  current: number
  /** Which steps are done. Left out, the steps before the current one are. */
  done?: readonly boolean[]
  /** The words beside the trail, like "The lesson, 1 of 4". */
  label: string
  /** The colour of the current square: the world's colour. */
  colour?: string
  className?: string
}

/**
 * The step counter of a level: a mini trail of numbered squares joined by a
 * dashed line. The label says the same in words, so the squares are hidden
 * from screen readers.
 */
export function StepTrail({ total, current, done, label, colour = 'var(--sky)', className }: StepTrailProps) {
  const isDone = (i: number) => (done ? Boolean(done[i]) : i < current)
  return (
    <div
      className={[styles.trail, total > 7 ? styles.many : '', className].filter(Boolean).join(' ')}
      style={{ '--step': colour } as CSSProperties}
    >
      <ol className={styles.steps} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <li
            key={i}
            className={[styles.step, i === current ? styles.now : '', isDone(i) && i !== current ? styles.done : '']
              .filter(Boolean)
              .join(' ')}
            data-step={i === current ? 'current' : isDone(i) ? 'done' : 'todo'}
          >
            <span className={styles.square}>{i + 1}</span>
          </li>
        ))}
      </ol>
      <p className={styles.label}>{label}</p>
    </div>
  )
}
