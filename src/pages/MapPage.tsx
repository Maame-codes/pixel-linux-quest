import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SkyBand } from '../components/SkyBand'
import { SpeechBubble } from '../components/SpeechBubble'
import { PRACTISABLE } from '../content/practice'
import { certificateEarned } from '../game/certificate'
import { useProgress } from '../game/ProgressContext'
import { unlockedCommands } from '../game/progress'
import { dueCommands, syncReview } from '../game/review'
import { loadWeakSpots, PRACTICE_THRESHOLD, weakestCommands, weakTotal } from '../game/weakSpots'
import {
  currentWorld,
  mapPipLine,
  worldPanel,
  worldTrail,
  type PanelLevel,
  type TrailStop,
  type WorldPanelData,
} from '../game/worldTrail'
import styles from './MapPage.module.css'

const GREY = '#94b0c2'

/** One world on the trail: what stands above its tile, the tile, its name and its state. */
function TrailTile({ stop, selected, onSelect }: { stop: TrailStop; selected: boolean; onSelect: () => void }) {
  const { world, state, stateText } = stop
  const locked = state === 'locked'
  return (
    <li
      className={[styles.stop, styles[state], stop.reached ? styles.reached : ''].filter(Boolean).join(' ')}
      style={{ '--world': world.color } as CSSProperties}
      data-state={state}
    >
      <button
        type="button"
        className={selected ? `${styles.tileButton} ${styles.selected}` : styles.tileButton}
        aria-pressed={selected}
        onClick={onSelect}
      >
        <span className={styles.marker} aria-hidden="true">
          {state === 'cleared' ? <Icon name="flag" size={36} /> : null}
          {state === 'here' ? <Pip size={40} title="" className="pip-bob" /> : null}
          {locked ? <Icon name="lock" size={24} /> : null}
        </span>
        <span className={styles.tile}>
          <Icon name={world.icon} size={60} mono={locked ? GREY : undefined} />
        </span>
        <span className={styles.name}>
          <span className="sr-only">World {world.num}: </span>
          {world.name}
        </span>
        <span className={styles.state}>{stateText}</span>
      </button>
    </li>
  )
}

const LEVEL_ICON = { done: 'check', next: 'star', locked: 'lock' } as const
const LEVEL_WORD = { done: 'Done', next: 'Next', locked: 'Locked' } as const

function LevelRow({ row }: { row: PanelLevel }) {
  const title = `${row.number}. ${row.level.title}`
  return (
    <li className={`${styles.level} ${styles[`level-${row.state}`]}`} data-state={row.state}>
      <Icon name={LEVEL_ICON[row.state]} size={24} />
      {row.href ? (
        <Link to={row.href} className={styles.levelLink}>
          {title}
        </Link>
      ) : (
        <span className={styles.levelName}>{title}</span>
      )}
      <span className={styles.levelState}>{LEVEL_WORD[row.state]}</span>
    </li>
  )
}

/** The panel of the selected world: what it is and its one button, then its levels. */
function WorldPanel({ data }: { data: WorldPanelData }) {
  const { world } = data
  return (
    <section
      className={styles.panel}
      style={{ borderTopColor: world.color }}
      aria-labelledby="world-panel-title"
      data-world={world.num}
    >
      <div className={styles.about}>
        <div className={styles.aboutHead}>
          <Icon name={world.icon} size={72} />
          <div>
            <p className={styles.summary}>{data.summary}</p>
            <h2 id="world-panel-title" className={styles.worldName}>
              {world.name}
            </h2>
          </div>
        </div>
        <p className={styles.topic}>{world.topic}</p>
        {data.lockedNote ? <p className={styles.lockedNote}>{data.lockedNote}</p> : null}
        <div className={styles.actions}>
          {data.action ? <PixelButton to={data.action.href}>{data.action.label}</PixelButton> : null}
          {data.skipHref ? (
            <Link to={data.skipHref} className={styles.skip} aria-label={`Skip ahead to ${world.name}`}>
              Skip ahead
            </Link>
          ) : null}
        </div>
      </div>

      {data.levels.length > 0 ? (
        <ol className={styles.levels} aria-label={`Levels of ${world.name}`}>
          {data.levels.map((row) => (
            <LevelRow key={row.level.id} row={row} />
          ))}
        </ol>
      ) : (
        <p className={styles.soon}>Coming soon. Its levels will show up here.</p>
      )}
    </section>
  )
}

export function MapPage() {
  const { progress } = useProgress()

  const trail = worldTrail(progress)
  const here = currentWorld(progress)
  // The current world is selected until the player picks another tile.
  const [picked, setPicked] = useState<number | null>(null)
  const selected = trail.find((stop) => stop.world.num === (picked ?? here)) ?? trail[0]

  // Weak spots: mistakes with commands the player has unlocked and can practise.
  const eligible = unlockedCommands(progress).filter((c) => PRACTISABLE.includes(c))
  const weakCounts = loadWeakSpots()
  const showPractice = weakTotal(weakCounts, eligible) >= PRACTICE_THRESHOLD
  const weakNames = weakestCommands(weakCounts, eligible).slice(0, 3)

  // Spaced review: commands learned 1, 3 or 7 days ago that are due for a quick task.
  const now = new Date()
  const reviewDue = dueCommands(syncReview(progress, now), now)
  const certificate = certificateEarned(progress)

  return (
    <Page
      band={
        <SkyBand>
          <h1 className={styles.heading}>Your journey</h1>
          <ol className={styles.trail} aria-label="Worlds">
            {trail.map((stop) => (
              <TrailTile
                key={stop.world.num}
                stop={stop}
                selected={stop.world.num === selected.world.num}
                onSelect={() => setPicked(stop.world.num)}
              />
            ))}
          </ol>
        </SkyBand>
      }
    >
      <WorldPanel data={worldPanel(progress, selected.world)} />

      {certificate || reviewDue.length > 0 || showPractice ? (
        <ul className={styles.notices} aria-label="For you">
          {certificate ? (
            <li className={styles.notice}>
              <div className={styles.noticeText}>
                <h2 className={styles.noticeTitle}>Your certificate is ready</h2>
                <p className={styles.noticeBody}>
                  You finished every world. Put your name on your certificate of completion, then save or share it.
                </p>
              </div>
              <PixelButton to="/certificate" variant="secondary">
                Get certificate
              </PixelButton>
            </li>
          ) : null}

          {reviewDue.length > 0 ? (
            <li className={styles.notice}>
              <div className={styles.noticeText}>
                <h2 className={styles.noticeTitle}>Review due</h2>
                <p className={styles.noticeBody}>
                  {reviewDue.length === 1
                    ? `One command you learned is ready for a quick review: ${reviewDue[0]}.`
                    : `${reviewDue.length} commands you learned are ready for a quick review: ${reviewDue.slice(0, 3).join(', ')}${reviewDue.length > 3 ? ' and more' : ''}.`}{' '}
                  One short task each.
                </p>
              </div>
              <PixelButton to="/review" variant="secondary">
                Start review
              </PixelButton>
            </li>
          ) : null}

          {showPractice ? (
            <li className={styles.notice}>
              <div className={styles.noticeText}>
                <h2 className={styles.noticeTitle}>Practice your weak spots</h2>
                <p className={styles.noticeBody}>
                  A few commands tripped you up: {weakNames.join(', ')}. A quick round of short tasks will help them
                  stick.
                </p>
              </div>
              <PixelButton to="/practice" variant="secondary">
                Start practice
              </PixelButton>
            </li>
          ) : null}
        </ul>
      ) : null}

      <div className={styles.pipRow}>
        <Pip size={56} className="pip-bob" />
        <SpeechBubble label="Pip says">{mapPipLine(progress)}</SpeechBubble>
      </div>
    </Page>
  )
}
