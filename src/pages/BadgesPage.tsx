import { Link } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { getWorld } from '../content/worlds'
import { useProgress } from '../game/ProgressContext'
import { badges, secretBadges } from '../game/progress'
import { WardrobePicker } from '../game/WardrobePicker'
import styles from './BadgesPage.module.css'

// The grey of a badge that is not earned yet, and the darker grey of a world still to come.
const GREY = '#94b0c2'
const DIM = '#566c86'

export function BadgesPage() {
  const { progress } = useProgress()
  const list = badges(progress)
  const secrets = secretBadges(progress)
  const earnedCount = list.filter((b) => b.earned).length + secrets.filter((b) => b.earned).length
  const totalCount = list.length + secrets.length

  return (
    <Page>
      <PageHead title="Badges" aside={`${earnedCount} of ${totalCount} earned`} />

      <ul className={styles.badges} aria-label="Badges">
        {list.map((badge) => {
          const world = getWorld(badge.world)
          const comingSoon = badge.total === 0
          // Only a badge that is really earned gets colour and the yellow border.
          const state = badge.earned ? 'earned' : comingSoon ? 'soon' : 'open'
          return (
            <li key={badge.world} className={`${styles.badge} ${styles[state]}`} data-state={state}>
              <span className={styles.tile}>
                {world ? (
                  <Icon name={world.icon} size={60} mono={badge.earned ? undefined : comingSoon ? DIM : GREY} />
                ) : null}
              </span>
              <h2 className={styles.name}>
                <span className="sr-only">World {badge.world}: </span>
                {badge.name}
              </h2>
              <span className={styles.status}>
                {badge.earned
                  ? 'Earned'
                  : comingSoon
                    ? 'Coming soon'
                    : `${badge.cleared} of ${badge.total} levels`}
              </span>
              {badge.earned ? (
                <Link to={`/card/${badge.world}`} className={styles.cardLink} aria-label={`View card for ${badge.name}`}>
                  View card
                </Link>
              ) : null}
            </li>
          )
        })}
        {secrets.map((secret) => (
          <li
            key={secret.id}
            className={`${styles.badge} ${secret.earned ? styles.earned : styles.secret}`}
            data-state={secret.earned ? 'earned' : 'secret'}
          >
            <span className={styles.tile}>
              {secret.earned ? <Icon name="star" size={60} /> : <span className={styles.mystery}>?</span>}
            </span>
            <h2 className={styles.name}>{secret.earned ? secret.name : 'Secret badge'}</h2>
            <span className={styles.status}>{secret.earned ? secret.how : 'Not found yet'}</span>
          </li>
        ))}
      </ul>

      <WardrobePicker />

      <p className={styles.more}>
        <Link to="/certificate">View your certificate</Link>
      </p>
    </Page>
  )
}
