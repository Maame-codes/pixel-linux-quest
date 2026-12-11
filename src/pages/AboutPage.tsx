import { Link } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { LandingHeader } from '../components/LandingHeader'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SiteFooter } from '../components/SiteFooter'
import { SkyBand } from '../components/SkyBand'
import {
  ABOUT_HEADLINE,
  ABOUT_LABEL,
  ABOUT_LEAD,
  BELIEFS,
  INVOLVED,
  MADE,
  READY,
  STORY,
  WHY,
  type AboutLink,
} from '../content/about'
import { startAction } from '../game/landing'
import { useProgress } from '../game/ProgressContext'
import styles from './AboutPage.module.css'

/** A row of plain links under a section. */
function Links({ links, label }: { links: readonly AboutLink[]; label: string }) {
  return (
    <ul className={styles.links} aria-label={label}>
      {links.map((link) => (
        <li key={link.label}>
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
        </li>
      ))}
    </ul>
  )
}

/** About: why the site exists, what it believes, how it is made and how to take part. */
export function AboutPage() {
  const { progress } = useProgress()
  const start = startAction(progress)
  return (
    <div className={styles.page}>
      <LandingHeader />
      <main>
        <SkyBand className={styles.hero}>
          <div className={styles.heroRow}>
            <Pip size={112} className="pip-bob" />
            <div>
              <p className={styles.label}>{ABOUT_LABEL}</p>
              <h1 className={styles.headline}>{ABOUT_HEADLINE}</h1>
              <p className={styles.lead}>{ABOUT_LEAD}</p>
            </div>
          </div>
        </SkyBand>

        <section className={styles.section} aria-labelledby="about-why">
          <div className={styles.column}>
            <h2 id="about-why" className={styles.title}>
              {WHY.title}
            </h2>
            {WHY.paragraphs.map((text) => (
              <p key={text} className={styles.text}>
                {text}
              </p>
            ))}
          </div>
        </section>

        <section className={`${styles.section} ${styles.alt}`} aria-labelledby="about-believe">
          <div className={styles.wide}>
            <h2 id="about-believe" className={styles.title}>
              {BELIEFS.title}
            </h2>
            <ul className={styles.beliefs}>
              {BELIEFS.items.map((item) => (
                <li key={item.title} className={styles.belief}>
                  <Icon name={item.icon} size={60} />
                  <h3 className={styles.beliefTitle}>{item.title}</h3>
                  <p className={styles.small}>{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className={styles.section}>
          <div className={`${styles.column} ${styles.two}`}>
            <section aria-labelledby="about-made">
              <h2 id="about-made" className={styles.title}>
                {MADE.title}
              </h2>
              {MADE.paragraphs.map((text) => (
                <p key={text} className={styles.text}>
                  {text}
                </p>
              ))}
              <Links links={MADE.links} label="More about how it is made" />
            </section>
            <section aria-labelledby="about-story">
              <h2 id="about-story" className={styles.title}>
                {STORY.title}
              </h2>
              <ol className={styles.story}>
                {STORY.steps.map((step) => (
                  <li key={step.when} className={step.done ? `${styles.step} ${styles.done}` : styles.step}>
                    <h3 className={styles.when}>{step.when}</h3>
                    <p className={styles.small}>{step.text}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>

        <section className={`${styles.section} ${styles.alt}`} aria-labelledby="about-involved">
          <div className={styles.column}>
            <div className={styles.involved}>
              <div>
                <h2 id="about-involved" className={styles.title}>
                  {INVOLVED.title}
                </h2>
                <p className={styles.small}>{INVOLVED.text}</p>
              </div>
              <div className={styles.buttons}>
                {INVOLVED.buttons.map((button) => (
                  <PixelButton key={button.label} href={button.href} variant="secondary">
                    {button.label}
                  </PixelButton>
                ))}
              </div>
            </div>
            <Links links={INVOLVED.links} label="More ways to take part" />
          </div>
        </section>

        <section className={`${styles.section} ${styles.ready}`} aria-labelledby="about-ready">
          <h2 id="about-ready" className={styles.title}>
            {READY}
          </h2>
          <PixelButton to={start.to} className={styles.start}>
            {start.label}
          </PixelButton>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
