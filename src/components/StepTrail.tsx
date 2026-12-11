import { Fragment, type CSSProperties } from 'react'

import styles from './StepTrail.module.css'

type StepTrailProps = {
  /** How many steps there are. */
  total: number
  /** The step the player is on, from 0. Past the end (or -1) when none is. `'break'` on the knowledge break. */
  current: number | 'break'
  /** Which steps are done. Left out, the steps before the current one are. */
  done?: readonly boolean[]
  /** The words beside the trail, like "The lesson, 1 of 4". */
  label: string
  /** Keep the label for screen readers only (the knowledge break page has its own heading). */
  hideLabel?: boolean
  /**
   * A knowledge break sits after this many steps: a yellow "Knowledge break"
   * chip between that step and the next. Left out, the trail has no chip.
   */
  breakAfter?: number
  /** The colour of the current square: the world's colour. */
  colour?: string
  className?: string
}

/** The little picture on the chip: a comic page of three panels. */
function ComicIcon() {
  return (
    <svg className={styles.chipIcon} viewBox="0 0 8 7" width="16" height="14" shapeRendering="crispEdges" aria-hidden="true">
      <rect width="8" height="7" fill="#f4f4f4" />
      <rect x="1" y="1" width="6" height="2" fill="#ef7d57" />
      <rect x="1" y="4" width="3" height="2" fill="#41a6f6" />
      <rect x="5" y="4" width="2" height="2" fill="#3b5dc9" />
    </svg>
  )
}

/**
 * The step counter of a level: a mini trail of numbered squares joined by a
 * dashed line. The label says the same in words, so the squares are hidden
 * from screen readers.
 */
export function StepTrail({
  total,
  current,
  done,
  label,
  hideLabel = false,
  breakAfter,
  colour = 'var(--sky)',
  className,
}: StepTrailProps) {
  const onBreak = current === 'break'
  const isDone = (i: number) => (done ? Boolean(done[i]) : onBreak ? i < (breakAfter ?? 0) : i < current)
  const hasChip = breakAfter !== undefined && breakAfter >= 0 && breakAfter <= total
  // The break is passed once the step after it is the current one, or done.
  const chipDone = hasChip && !onBreak && (isDone(breakAfter) || (typeof current === 'number' && current >= breakAfter))
  const chip = (
    <li
      className={[styles.step, styles.chipStep, onBreak ? styles.chipNow : '', chipDone ? styles.done : ''].filter(Boolean).join(' ')}
      data-step={onBreak ? 'current' : chipDone ? 'done' : 'todo'}
      data-break="true"
    >
      <span className={styles.chip}>
        <ComicIcon />
        Knowledge break
      </span>
    </li>
  )
  return (
    <div
      className={[styles.trail, total > 7 ? styles.many : '', className].filter(Boolean).join(' ')}
      style={{ '--step': colour } as CSSProperties}
    >
      <ol className={styles.steps} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <Fragment key={i}>
            {hasChip && breakAfter === i ? chip : null}
            <li
              className={[styles.step, i === current ? styles.now : '', isDone(i) && i !== current ? styles.done : '']
                .filter(Boolean)
                .join(' ')}
              data-step={i === current ? 'current' : isDone(i) ? 'done' : 'todo'}
            >
              <span className={styles.square}>{i + 1}</span>
            </li>
          </Fragment>
        ))}
        {hasChip && breakAfter === total ? chip : null}
      </ol>
      <p className={hideLabel ? 'sr-only' : styles.label}>{label}</p>
    </div>
  )
}
