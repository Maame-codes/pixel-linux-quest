import { Link } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { useProgress } from '../game/ProgressContext'
import { nextPlayableLevel } from '../game/progress'
import { RecapCard } from '../game/RecapCard'
import { recapsByWorld } from '../game/recaps'
import styles from './RecapPage.module.css'

/** Recaps: the "You learned" points of every cleared level, grouped by world. */
export function RecapPage() {
  const { progress } = useProgress()
  const worlds = recapsByWorld(progress)
  const cleared = worlds.reduce((n, w) => n + w.cleared, 0)
  const total = worlds.reduce((n, w) => n + w.entries.length, 0)
  const next = nextPlayableLevel(progress)

  return (
    <Page>
      <PageHead
        title="What you learned"
        line="A short recap of every level you have cleared."
        aside={
          <span>
            {cleared} / {total} recaps
          </span>
        }
      />

      {cleared === 0 ? (
        <div className={styles.pipRow}>
          <Pip size={72} mood="happy" className="pip-bob" />
          <SpeechBubble label="Pip says">
            Nothing here yet. Clear your first level and its recap lands on this page.
          </SpeechBubble>
        </div>
      ) : null}

      {worlds.map(({ world, entries, cleared: worldCleared }) => (
        <section
          key={world.num}
          className={styles.world}
          style={{ borderTopColor: world.color }}
          aria-labelledby={`recap-world-${world.num}`}
        >
          <div className={styles.worldHead}>
            <Icon name={world.icon} size={36} />
            <h2 id={`recap-world-${world.num}`} className={styles.worldTitle}>
              World {world.num}: {world.name}
            </h2>
            <span className={styles.worldMeta}>
              {worldCleared} of {entries.length} cleared
            </span>
          </div>
          <div className={styles.list}>
            {entries.map(({ level, recap }) =>
              recap ? (
                <div key={level.id} className={styles.entry}>
                  <RecapCard
                    as="h3"
                    heading={`Level ${level.level}: ${level.title}`}
                    recap={recap}
                    footer={<Link to={`/level/${level.id}`}>Play this level again</Link>}
                  />
                </div>
              ) : (
                <div key={level.id} className={`${styles.entry} ${styles.locked}`}>
                  <Icon name="lock" size={24} />
                  <h3 className={styles.lockedTitle}>
                    Level {level.level}: {level.title}
                  </h3>
                  <p className={styles.lockedText}>Clear this level to see its recap.</p>
                </div>
              ),
            )}
          </div>
        </section>
      ))}

      <div className={styles.buttons}>
        {next ? <PixelButton to={`/level/${next}`}>{cleared > 0 ? 'Continue' : 'Start level 1'}</PixelButton> : null}
        <Link to="/map" className={styles.back}>
          Back to map
        </Link>
      </div>
    </Page>
  )
}
