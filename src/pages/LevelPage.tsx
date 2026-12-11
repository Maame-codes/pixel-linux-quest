import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'

import { Page } from '../components/Page'
import { PixelButton } from '../components/PixelButton'
import { getComic } from '../content/comics'
import { getLevel, LEVEL_ORDER } from '../content/levels'
import { getWorld } from '../content/worlds'
import type { Level } from '../content/types'
import { ChallengePlayer } from '../game/ChallengePlayer'
import { KnowledgeBreak } from '../game/KnowledgeBreak'
import { LessonPages } from '../game/LessonPages'
import { LevelShell } from '../game/LevelShell'
import { clearLevelPlace, loadPhase, savePhase, type LevelPhase } from '../game/levelPlace'
import { loadSnapshot } from '../game/levelSnapshots'
import { useProgress } from '../game/ProgressContext'
import { QuizPlayer } from '../game/QuizPlayer'
import { SpotPlayer } from '../game/SpotPlayer'
import { TaskLevel } from '../game/TaskLevel'
import { worldCardData, worldFinishedBy, type WorldCardData } from '../game/worldCard'
import { WorldCompleteCard } from '../game/WorldCompleteCard'
import { jumpTo } from '../game/scrollPlace'
import { useActivity } from '../pwa/activity'
import styles from './PlaceholderPage.module.css'

/** What the knowledge break says comes next. */
const NEXT_AFTER_BREAK = { challenge: 'the quest', quiz: 'the quiz', spot: 'spot the mistake' } as const

const FINISH_LABEL = { challenge: 'Start quest', quiz: 'Take the quiz', spot: 'Spot the mistake' } as const

function nextHrefFor(id: string): string | null {
  const idx = LEVEL_ORDER.indexOf(id)
  if (idx < 0 || idx >= LEVEL_ORDER.length - 1) return null
  return `/level/${LEVEL_ORDER[idx + 1]}`
}

function LevelRunner({ level }: { level: Level }) {
  const { progress, completeLevel, markBreakSeen } = useProgress()
  const comic = getComic(level.knowledgeBreak)
  // Straight back to the test if the learner left a challenge part way through.
  const [phase, setPhaseState] = useState<LevelPhase>(() => loadPhase(level.id) ?? (loadSnapshot(level.id) ? 'test' : 'lesson'))
  // Remembered for the visit, so coming back (from the settings page, say) opens the same step.
  const setPhase = (to: LevelPhase) => {
    savePhase(level.id, to)
    setPhaseState(to)
  }
  // The knowledge break comes once, between the lesson and the test. Going
  // back to review the lesson from the test does not show it again.
  const [breakPassed, setBreakPassed] = useState(phase === 'test')
  const afterLesson = () => setPhase(comic && !breakPassed ? 'break' : 'test')
  const afterBreak = () => {
    setBreakPassed(true)
    setPhase('test')
  }
  useEffect(() => {
    if (phase === 'break' && comic) markBreakSeen(comic.id)
  }, [phase, comic, markBreakSeen])
  const nextHref = nextHrefFor(level.id)
  // Going from the lesson to the test (or back) is a new step: start it at the top.
  const firstPhase = useRef(true)
  useLayoutEffect(() => {
    if (firstPhase.current) firstPhase.current = false
    else jumpTo({ x: 0, y: 0 })
  }, [phase])
  const colour = getWorld(level.world)?.color
  const clearMessage = `Nice work, you cleared ${level.title}.`
  // Set when clearing this level finishes its world: the WORLD COMPLETE card.
  const [worldCard, setWorldCard] = useState<WorldCardData | null>(null)
  // In progress until the level is cleared, so a new version of the site waits (src/pwa/autoUpdate.ts).
  const [cleared, setCleared] = useState(false)
  useActivity('level', !cleared)
  const onCompleted = () => {
    const world = worldFinishedBy(progress.completed, level.id)
    completeLevel(level.id)
    clearLevelPlace(level.id)
    setCleared(true)
    if (world !== null) setWorldCard(worldCardData(world, new Date()))
  }

  return (
    <LevelShell level={level} plain={phase === 'break' && comic !== undefined}>
      {worldCard && phase === 'test' ? <WorldCompleteCard data={worldCard} /> : null}
      {phase === 'lesson' ? (
        <LessonPages
          pages={level.lessonPages}
          levelId={level.id}
          colour={colour}
          finishLabel={FINISH_LABEL[level.test.kind]}
          onFinish={afterLesson}
        />
      ) : phase === 'break' && comic ? (
        <KnowledgeBreak
          comic={comic}
          levelNumber={level.level}
          levelTitle={level.title}
          steps={2}
          stepsBefore={1}
          next={NEXT_AFTER_BREAK[level.test.kind]}
          onDone={afterBreak}
        />
      ) : level.test.kind === 'challenge' ? (
        <ChallengePlayer
          test={level.test}
          colour={colour}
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
          levelId={level.id}
          colour={colour}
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
          levelId={level.id}
          colour={colour}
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
        <h1 className={styles.title}>Level not found</h1>
        <p className={styles.lead}>
          There is no level called <code className={styles.meta}>{id ?? 'unknown'}</code>. It may not exist yet.
        </p>
        <div className={styles.links}>
          <PixelButton to="/map">Back to map</PixelButton>
        </div>
      </Page>
    )
  }

  // A level built to the Lesson standard: tasks, then a final challenge.
  if (level.tasks && level.test.kind === 'challenge') {
    return <TaskLevel key={level.id} level={{ ...level, test: level.test }} nextHref={nextHrefFor(level.id)} />
  }

  return <LevelRunner key={level.id} level={level} />
}
