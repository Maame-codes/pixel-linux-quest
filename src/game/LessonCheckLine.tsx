import type { Level } from '../content/types'
import { lastCheckedLine, reportMistakeUrl } from './lessonCheck'
import styles from './LessonCheckLine.module.css'

type LessonCheckLineProps = { level: Level }

/**
 * The quiet line at the bottom of a level: when its commands were last run
 * on a real Linux system (only for a level that has a date), and the link to
 * report a mistake in it.
 */
export function LessonCheckLine({ level }: LessonCheckLineProps) {
  const checked = lastCheckedLine(level)
  return (
    <p className={styles.line}>
      {checked ? <span className={styles.checked}>{checked}</span> : null}
      <a className={styles.link} href={reportMistakeUrl(level)} target="_blank" rel="noopener noreferrer">
        Report a mistake{' '}
        <span className="sr-only">in this level (opens GitHub in a new tab)</span>
      </a>
    </p>
  )
}
