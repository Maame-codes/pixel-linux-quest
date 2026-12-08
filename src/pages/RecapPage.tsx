import { Link } from 'react-router-dom'

import { Page } from '../components/Page'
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
      <div className={styles.head}>
        <h1 className={styles.title}>WHAT YOU LEARNED</h1>
        <span className={styles.meta}>
          {cleared} / {total} recaps
        </span>
      </div>
      <p className={styles.lead}>
        A short recap of every level you have cleared. A level adds its recap here when you clear it.
      </p>

      {cleared === 0 ? (
        <div className={styles.pipRow}>
          <Pip size={72} mood="happy" />
          <SpeechBubble label="PIP SAYS">
            Nothing here yet. Clear your first level and its recap lands on this page.
          </SpeechBubble>
        </div>
      ) : null}

      {worlds.map(({ world, entries, cleared: worldCleared }) => (
        <section key={world.num} className={styles.world} aria-labelledby={`recap-world-${world.num}`}>
          <div className={styles.worldHead}>
            <h2 id={`recap-world-${world.num}`} className={styles.worldTitle}>
              WORLD {world.num}: {world.name.toUpperCase()}
            </h2>
            <span className={styles.worldMeta}>
              {worldCleared} of {entries.length} cleared
            </span>
          </div>
          <div className={styles.grid}>
            {entries.map(({ level, recap }) =>
              recap ? (
                <RecapCard
                  key={level.id}
                  as="h3"
                  heading={`LEVEL ${level.level}: ${level.title.toUpperCase()}`}
                  recap={recap}
                  footer={<Link to={`/level/${level.id}`}>Play this level again</Link>}
                />
              ) : (
                <div key={level.id} className={styles.locked}>
                  <h3 className={styles.lockedTitle}>
                    LEVEL {level.level}: {level.title.toUpperCase()}
                  </h3>
                  <p className={styles.lockedText}>Clear this level to see its recap.</p>
                </div>
              ),
            )}
          </div>
        </section>
      ))}

      <div className={styles.buttons}>
        {next ? <PixelButton to={`/level/${next}`}>{cleared > 0 ? 'CONTINUE' : 'START LEVEL 1'}</PixelButton> : null}
        <PixelButton to="/map" variant="secondary">
          BACK TO MAP
        </PixelButton>
      </div>
    </Page>
  )
}
