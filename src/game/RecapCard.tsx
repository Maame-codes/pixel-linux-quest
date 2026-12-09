import type { ReactNode } from 'react'

import { Markdown } from '../components/Markdown'
import styles from './RecapCard.module.css'

type RecapCardProps = {
  /** The level's "You learned" points (inline markdown). */
  recap: string[]
  /** The heading, "YOU LEARNED" on the level clear screen. */
  heading?: string
  /** Heading level, so the card fits the page outline around it. */
  as?: 'h2' | 'h3'
  /** Shown under the points, for example a link to every recap. */
  footer?: ReactNode
}

/** A level's short "You learned" summary, as a list. */
export function RecapCard({ recap, heading = 'You learned', as: Heading = 'h2', footer }: RecapCardProps) {
  return (
    <section className={styles.card}>
      <Heading className={styles.heading}>{heading}</Heading>
      <Markdown source={recap.map((point) => `- ${point}`).join('\n')} />
      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </section>
  )
}
