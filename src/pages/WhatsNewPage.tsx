import { Link } from 'react-router-dom'

import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { WHATS_NEW } from '../content/whatsNew'
import { groupByDay } from '../game/whatsNew'
import styles from './WhatsNewPage.module.css'

/** What's new: the updates learners can see, newest first, under a heading per day. */
export function WhatsNewPage() {
  return (
    <Page>
      <PageHead title="What's new" line="What has been added to Pixel Linux Quest, newest first." />

      {groupByDay(WHATS_NEW).map((day) => (
        <section key={day.date} className={styles.day} aria-labelledby={`whats-new-${day.date}`}>
          <h2 id={`whats-new-${day.date}`} className={styles.date}>
            <time dateTime={day.date}>{day.heading}</time>
          </h2>
          <ul className={styles.list}>
            {day.entries.map((entry) => (
              <li key={entry.title} className={styles.entry}>
                <h3 className={styles.title}>{entry.title}</h3>
                <p className={styles.text}>{entry.text}</p>
                {entry.to && entry.toLabel ? (
                  <p className={styles.more}>
                    <Link to={entry.to}>{entry.toLabel}</Link>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Page>
  )
}
