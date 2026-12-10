import type { LessonSource } from '../content/types'
import styles from './LessonSources.module.css'

type LessonSourcesProps = { sources: LessonSource[] }

/**
 * "Read more": the primary sources of a lesson (manual pages and official
 * manuals), so the learner can check it against the real documentation.
 * Each title says where the link goes. Nothing is drawn for an empty list.
 */
export function LessonSources({ sources }: LessonSourcesProps) {
  if (sources.length === 0) return null
  return (
    <section className={styles.wrap} aria-labelledby="lesson-sources">
      <h3 id="lesson-sources" className={styles.title}>
        Read more
      </h3>
      <p className={styles.note}>Check this lesson against the real documentation. It is written for experts, so take what you need.</p>
      <ul className={styles.list}>
        {sources.map((source) => (
          <li key={source.url} className={styles.item}>
            <a className={styles.link} href={source.url} target="_blank" rel="noopener noreferrer">
              {source.title}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
