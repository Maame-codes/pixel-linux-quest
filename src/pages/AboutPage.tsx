import { Link } from 'react-router-dom'

import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { ABOUT, ABOUT_LINE, type AboutLink, type AboutSection } from '../content/about'
import styles from './AboutPage.module.css'

function LinkRow({ link }: { link: AboutLink }) {
  return (
    <li className={styles.linkRow}>
      {'to' in link ? (
        <Link className={styles.link} to={link.to}>
          {link.label}
        </Link>
      ) : (
        <a className={styles.link} href={link.href} target="_blank" rel="noopener noreferrer">
          {link.label}
          <span className="sr-only"> (opens GitHub in a new tab)</span>
        </a>
      )}
      <span className={styles.note}>{link.note}</span>
    </li>
  )
}

function Section({ section }: { section: AboutSection }) {
  const headingId = `about-${section.id}`
  return (
    <section className={styles.section} aria-labelledby={headingId} data-section={section.id}>
      <h2 id={headingId} className={styles.title}>
        {section.title}
      </h2>
      {section.paragraphs.map((text) => (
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
      {section.links ? (
        <ul className={styles.links} aria-label={`Links: ${section.title}`}>
          {section.links.map((link) => (
            <LinkRow key={link.label} link={link} />
          ))}
        </ul>
      ) : null}
    </section>
  )
}

/** About: who makes the site, how facts are checked, how it is built and how to take part. */
export function AboutPage() {
  return (
    <Page>
      <PageHead title="About" line={ABOUT_LINE} />
      {ABOUT.map((section) => (
        <Section key={section.id} section={section} />
      ))}
    </Page>
  )
}
