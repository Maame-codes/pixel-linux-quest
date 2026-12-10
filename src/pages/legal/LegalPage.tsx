import { Link } from 'react-router-dom'

import { Page } from '../../components/Page'
import { PageHead } from '../../components/PageHead'
import { DRAFT_NOTE, WRITTEN_ON, type LegalPage as LegalPageData, type LegalSection } from '../../content/legal'
import { REPO_URL } from '../../site'
import styles from './LegalPage.module.css'

function Section({ pageId, section }: { pageId: string; section: LegalSection }) {
  const headingId = `${pageId}-${section.id}`
  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.heading}>
        {section.heading}
      </h2>
      {section.paragraphs?.map((text) => (
        <p key={text} className={styles.text}>
          {text}
        </p>
      ))}
      {section.points ? (
        <ul className={styles.points}>
          {section.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      ) : null}
      {section.after ? <p className={styles.text}>{section.after}</p> : null}
      {section.repoLink ? (
        <p className={styles.linkLine}>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
            The project on GitHub
            <span className="sr-only"> (opens GitHub in a new tab)</span>
          </a>
        </p>
      ) : null}
    </section>
  )
}

/** A plain text page (Privacy, Terms): a draft note, short sections, a link to the other page. */
export function LegalPage({ page }: { page: LegalPageData }) {
  return (
    <Page>
      <PageHead title={page.title} line={page.line} />

      <p className={styles.note} role="note">
        {DRAFT_NOTE}
      </p>

      <div className={styles.sections}>
        {page.sections.map((section) => (
          <Section key={section.id} pageId={page.id} section={section} />
        ))}
      </div>

      <p className={styles.end}>
        <span>{WRITTEN_ON}</span>
        <Link to={page.other.to}>{page.other.label}</Link>
      </p>
    </Page>
  )
}
