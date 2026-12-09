import type { ReactNode } from 'react'

import styles from './PageHead.module.css'

type PageHeadProps = {
  /** The page's one heading. */
  title: string
  /** One short line beside it, if the page needs one. */
  line?: ReactNode
  /** An action or a count on the right, like an outlined Reset button. */
  aside?: ReactNode
  /** An icon in front of the heading, like a world icon. */
  icon?: ReactNode
}

/** The top of a page: one heading, one short line, and room for one thing on the right. */
export function PageHead({ title, line, aside, icon }: PageHeadProps) {
  return (
    <div className={styles.head}>
      <div className={styles.words}>
        {icon}
        <h1 className={styles.title}>{title}</h1>
        {line ? <p className={styles.line}>{line}</p> : null}
      </div>
      {aside ? <div className={`${styles.aside} no-print`}>{aside}</div> : null}
    </div>
  )
}
