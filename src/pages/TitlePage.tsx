import { useEffect, type CSSProperties } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { GhostTerminal } from '../components/GhostTerminal'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/iconData'
import { LandingHeader } from '../components/LandingHeader'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SiteFooter } from '../components/SiteFooter'
import { SkyBand } from '../components/SkyBand'
import { SpeechBubble } from '../components/SpeechBubble'
import { journeyLine, journeyStops, landingNumbers, startAction, type JourneyStop, type StartAction } from '../game/landing'
import { useProgress } from '../game/ProgressContext'
import { CONTRIBUTING_URL } from '../site'
import styles from './TitlePage.module.css'

const GREY = '#566c86'

const STEPS: readonly { icon: IconName; title: string; text: string }[] = [
  { icon: 'book', title: 'Read a short lesson', text: 'A few friendly pages with Pip. One idea at a time.' },
  {
    icon: 'terminal',
    title: 'Type real commands',
    text: 'A pretend terminal that behaves like Linux. You cannot break anything.',
  },
  { icon: 'medal', title: 'Earn badges', text: 'Clear levels, collect badges and unlock hats for Pip.' },
]

const TICKS = ['Nothing to install', 'You cannot break anything', 'Works on a phone', 'Free and open source']

/** One world on the trail: its tile, the line on to the next, and what it teaches. */
function Stop({ stop, start }: { stop: JourneyStop; start: StartAction }) {
  const { world, open } = stop
  return (
    <li
      className={[styles.stop, open ? '' : styles.closed, stop.lineOpen ? styles.lineOpen : ''].filter(Boolean).join(' ')}
      style={{ '--world': world.color } as CSSProperties}
    >
      <span className={styles.tile} aria-hidden="true">
        <Icon name={world.icon} size={48} mono={open ? undefined : GREY} />
      </span>
      <div className={styles.stopText}>
        <p className={styles.meta}>
          {stop.meta}
          {stop.here ? (
            <>
              <Pip size={36} title="" className={`pip-bob ${styles.herePip}`} />
              <span className="sr-only"> (you are here)</span>
            </>
          ) : null}
        </p>
        <h3 className={styles.worldName}>{world.name}</h3>
        <p className={styles.topic}>{world.topic}</p>
        {stop.here ? (
          <PixelButton to={start.to} variant="secondary" className={styles.startHere}>
            {start.returning ? 'Continue here' : 'Start here'}
          </PixelButton>
        ) : null}
      </div>
    </li>
  )
}

/** The first page: what the site is, a terminal to try, and the trail of worlds. */
export function TitlePage() {
  const { progress } = useProgress()
  const start = startAction(progress)
  const stops = journeyStops(progress)

  // Arriving at /#how-it-works or /#worlds (the top bar's links): go to that section.
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [hash])

  return (
    <div className={styles.page}>
      <LandingHeader />
      <main>
        <SkyBand className={styles.hero}>
          <div className={styles.split}>
            <div className={styles.pitch}>
              <h1 className={styles.headline}>
                Learn Linux <span className={styles.fun}>the fun way.</span>
              </h1>
              <p className={styles.lead}>
                Learn the Linux command line by doing, right in your browser. Short lessons, a terminal you cannot
                break, and a penguin on your side.
              </p>
              <PixelButton to={start.to} className={styles.start}>
                {start.label}
              </PixelButton>
              {start.detail ? <p className={styles.detail}>{start.detail}</p> : null}
              <p className={styles.small}>Free. No install. Just you, Pip and the shell.</p>
            </div>
            <div className={styles.tryIt}>
              <GhostTerminal startHref={start.to} />
              <div className={styles.pipSays}>
                <Pip size={64} className="pip-bob" />
                <SpeechBubble label="Pip says">Type a command. Go on, nothing here can break.</SpeechBubble>
              </div>
            </div>
          </div>
        </SkyBand>

        <section className={styles.numbers} aria-label="The site in numbers">
          <dl className={styles.numberList}>
            {landingNumbers().map((n) => (
              <div key={n.label} className={styles.number}>
                <dt className={styles.numberLabel}>{n.label}</dt>
                <dd className={styles.numberValue}>{n.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="how-it-works" className={styles.section} aria-labelledby="how-title">
          <div className={styles.wide}>
            <h2 id="how-title" className={styles.sectionTitle}>
              How it works
            </h2>
            <ol className={styles.steps}>
              {STEPS.map((step, i) => (
                <li key={step.title} className={styles.step}>
                  <Icon name={step.icon} size={60} />
                  <h3 className={styles.stepTitle}>
                    {i + 1}. {step.title}
                  </h3>
                  <p className={styles.stepText}>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="worlds" className={`${styles.section} ${styles.alt}`} aria-labelledby="journey-title">
          <div className={styles.narrow}>
            <div className={styles.journeyHead}>
              <h2 id="journey-title" className={styles.sectionTitle}>
                Your journey
              </h2>
              <p className={styles.journeyLine}>{journeyLine()}</p>
            </div>
            <ol className={styles.trail}>
              {stops.map((stop) => (
                <Stop key={stop.world.num} stop={stop} start={start} />
              ))}
              <li className={`${styles.stop} ${styles.closed} ${styles.beyond}`}>
                <span className={`${styles.tile} ${styles.beyondTile}`} aria-hidden="true">
                  +
                </span>
                <div className={styles.stopText}>
                  <h3 className={styles.worldName}>Beyond the castle</h3>
                  <p className={styles.topic}>Intermediate and Professional Linux, then a DevOps Engineer roadmap.</p>
                  <p className={styles.topic}>
                    <Link to="/roadmap" className={styles.textLink}>
                      See the roadmap
                    </Link>
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section className={styles.ticks} aria-label="Good to know">
          <ul className={styles.tickList}>
            {TICKS.map((tick) => (
              <li key={tick} className={styles.tick}>
                <Icon name="check" size={24} />
                {tick}
              </li>
            ))}
          </ul>
        </section>

        <section className={`${styles.section} ${styles.alt}`} aria-labelledby="open-title">
          <div className={`${styles.wide} ${styles.open}`}>
            <div>
              <h2 id="open-title" className={styles.sectionTitle}>
                Open source, and growing
              </h2>
              <p className={styles.openText}>
                Built in the open. Know Linux? You can write a level without writing code.
              </p>
            </div>
            <div className={styles.openButtons}>
              <PixelButton to="/about" variant="secondary">
                About the project
              </PixelButton>
              <PixelButton href={CONTRIBUTING_URL} variant="secondary">
                Contribute
              </PixelButton>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
