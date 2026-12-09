import { useState } from 'react'
import { useParams } from 'react-router-dom'

import { Page } from '../components/Page'
import { Panel } from '../components/Panel'
import { PixelButton } from '../components/PixelButton'
import { getLevel, LEVEL_ORDER } from '../content/levels'
import type { Level } from '../content/types'
import { ChallengePlayer } from '../game/ChallengePlayer'
import { LessonPages } from '../game/LessonPages'
import { LevelShell } from '../game/LevelShell'
import { loadSnapshot } from '../game/levelSnapshots'
import { useProgress } from '../game/ProgressContext'
import { QuizPlayer } from '../game/QuizPlayer'
import { SpotPlayer } from '../game/SpotPlayer'
import { worldCardData, worldFinishedBy, type WorldCardData } from '../game/worldCard'
import { WorldCompleteCard } from '../game/WorldCompleteCard'
import styles from './PlaceholderPage.module.css'

const FINISH_LABEL = { challenge: 'START QUEST', quiz: 'TAKE THE QUIZ', spot: 'SPOT THE MISTAKE' } as const

function nextHrefFor(id: string): string | null {
  const idx = LEVEL_ORDER.indexOf(id)
  if (idx < 0 || idx >= LEVEL_ORDER.length - 1) return null
  return `/level/${LEVEL_ORDER[idx + 1]}`
}

function LevelRunner({ level }: { level: Level }) {
  const { progress, completeLevel } = useProgress()
  // Straight back to the test if the learner left a challenge part way through.
  const [phase, setPhase] = useState<'lesson' | 'test'>(() => (loadSnapshot(level.id) ? 'test' : 'lesson'))
  const nextHref = nextHrefFor(level.id)
  const clearMessage = `Nice work, you cleared ${level.title}.`
  // Set when clearing this level finishes its world: the WORLD COMPLETE card.
  const [worldCard, setWorldCard] = useState<WorldCardData | null>(null)
  const onCompleted = () => {
    const world = worldFinishedBy(progress.completed, level.id)
    completeLevel(level.id)
    if (world !== null) setWorldCard(worldCardData(world, new Date()))
  }

  return (
    <LevelShell level={level}>
      {worldCard && phase === 'test' ? <WorldCompleteCard data={worldCard} /> : null}
      {phase === 'lesson' ? (
        <LessonPages
          pages={level.lessonPages}
          levelId={level.id}
          finishLabel={FINISH_LABEL[level.test.kind]}
          onFinish={() => setPhase('test')}
        />
      ) : level.test.kind === 'challenge' ? (
        <ChallengePlayer
          test={level.test}
          levelId={level.id}
          world={level.world}
          xp={level.xp}
          recap={level.recap}
          clearMessage={clearMessage}
          nextHref={nextHref}
          onReviewLesson={() => setPhase('lesson')}
          onCompleted={onCompleted}
        />
      ) : level.test.kind === 'spot' ? (
        <SpotPlayer
          test={level.test}
          xp={level.xp}
          recap={level.recap}
          clearMessage={clearMessage}
          nextHref={nextHref}
          onReviewLesson={() => setPhase('lesson')}
          onCompleted={onCompleted}
        />
      ) : (
        <QuizPlayer
          test={level.test}
          xp={level.xp}
          recap={level.recap}
          clearMessage={clearMessage}
          nextHref={nextHref}
          onReviewLesson={() => setPhase('lesson')}
          onCompleted={onCompleted}
        />
      )}
    </LevelShell>
  )
}

export function LevelPage() {
  const { id } = useParams<{ id: string }>()
  const level = id ? getLevel(id) : undefined

  if (!level) {
    return (
      <Page>
        <div className={styles.head}>
          <h1 className={styles.title}>LEVEL NOT FOUND</h1>
          <span className={styles.meta}>{id ?? 'unknown'}</span>
        </div>
        <Panel>
          <p className={styles.lead}>That level does not exist yet.</p>
          <div className={styles.links}>
            <PixelButton to="/map" variant="secondary">
              &lt; BACK TO MAP
            </PixelButton>
          </div>
        </Panel>
      </Page>
    )
  }

  return <LevelRunner key={level.id} level={level} />
}
