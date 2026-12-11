import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { PixelButton } from '../components/PixelButton'
import { StepTrail } from '../components/StepTrail'
import { getComic } from '../content/comics'
import { getWorld } from '../content/worlds'
import type { ChallengeTest, Level } from '../content/types'
import { useActivity } from '../pwa/activity'
import { ChallengePlayer } from './ChallengePlayer'
import { KnowledgeBreak } from './KnowledgeBreak'
import { LessonPages } from './LessonPages'
import { clearLevelPlace, loadStep, saveStep } from './levelPlace'
import { LevelShell } from './LevelShell'
import { useProgress } from './ProgressContext'
import { jumpTo } from './scrollPlace'
import { nextName, resumeStep, stepLabel, stepsOf, trailPlace } from './taskSteps'
import { worldCardData, worldFinishedBy, type WorldCardData } from './worldCard'
import { WorldCompleteCard } from './WorldCompleteCard'
import styles from './TaskLevel.module.css'

type TaskLevelProps = {
  level: Level & { test: ChallengeTest }
  nextHref: string | null
}

/** The key a task's terminal and lesson page are remembered under for the visit. */
export const taskKey = (levelId: string, task: number) => `${levelId}#task-${task + 1}`

/**
 * A level built to the Lesson standard: 5 to 6 tasks (read, then do and
 * answer by doing in a terminal of the task's own), a knowledge break in the
 * middle, and a final challenge with no hints, then the recap.
 */
export function TaskLevel({ level, nextHref }: TaskLevelProps) {
  const { progress, completeLevel, markBreakSeen, markTasksDone } = useProgress()
  const tasks = level.tasks ?? []
  const comic = getComic(level.knowledgeBreak)
  const steps = stepsOf(level, comic !== undefined)
  // Where to start: the step remembered for this visit, or after the tasks already finished (saved).
  const [index, setIndexState] = useState(() => {
    const kept = loadStep(level.id)
    if (kept !== null && kept >= 0 && kept < steps.length) return kept
    return resumeStep(steps, Math.min(progress.tasksDone[level.id] ?? 0, tasks.length))
  })
  const setIndex = (to: number) => {
    saveStep(level.id, to)
    setIndexState(to)
  }
  const step = steps[index]

  // Every step starts at the top of the page.
  const first = useRef(true)
  useLayoutEffect(() => {
    if (first.current) first.current = false
    else jumpTo({ x: 0, y: 0 })
  }, [index])

  useEffect(() => {
    if (step.kind === 'break' && comic) markBreakSeen(comic.id)
  }, [step.kind, comic, markBreakSeen])

  const colour = getWorld(level.world)?.color
  const [worldCard, setWorldCard] = useState<WorldCardData | null>(null)
  const [cleared, setCleared] = useState(false)
  useActivity('level', !cleared)
  const onCleared = () => {
    const world = worldFinishedBy(progress.completed, level.id)
    completeLevel(level.id)
    clearLevelPlace(level.id)
    setCleared(true)
    if (world !== null) setWorldCard(worldCardData(world, new Date()))
  }

  if (step.kind === 'break') {
    // stepsOf only gives a break when the comic exists.
    if (!comic) return null
    return (
      <LevelShell level={level} plain>
        <KnowledgeBreak
          comic={comic}
          levelNumber={level.level}
          levelTitle={level.title}
          steps={tasks.length + 1}
          stepsBefore={level.breakAfterTask ?? 0}
          next={nextName(steps, index, tasks)}
          onDone={() => setIndex(index + 1)}
        />
      </LevelShell>
    )
  }

  const trail = (
    <StepTrail
      total={tasks.length + 1}
      current={trailPlace(step, tasks.length)}
      breakAfter={comic ? level.breakAfterTask : undefined}
      label={stepLabel(step, tasks)}
      colour={colour}
      className={styles.trail}
    />
  )

  if (step.kind === 'final') {
    return (
      <LevelShell level={level}>
        {worldCard ? <WorldCompleteCard data={worldCard} /> : null}
        {trail}
        <ChallengePlayer
          key="final"
          test={level.test}
          levelId={level.id}
          world={level.world}
          xp={level.xp}
          recap={level.recap}
          clearMessage={`Nice work, you cleared ${level.title}.`}
          nextHref={nextHref}
          onCompleted={onCleared}
          colour={colour}
          title="Final challenge"
          restartLabel="Restart the challenge"
          hideTrail
        />
      </LevelShell>
    )
  }

  const task = tasks[step.task]
  if (step.kind === 'read') {
    return (
      <LevelShell level={level}>
        {trail}
        <LessonPages
          key={`read-${step.task}`}
          pages={task.pages}
          levelId={taskKey(level.id, step.task)}
          colour={colour}
          finishLabel="Start practice"
          onFinish={() => setIndex(index + 1)}
          plainCount
        />
      </LevelShell>
    )
  }

  const after = nextName(steps, index, tasks)
  return (
    <LevelShell level={level}>
      {trail}
      <ChallengePlayer
        key={`practice-${step.task}`}
        test={task.practice}
        levelId={taskKey(level.id, step.task)}
        world={level.world}
        colour={colour}
        title="Practice"
        restartLabel="Start this task again"
        doneLine="Task done. Nice work!"
        hideTrail
        onReviewLesson={() => setIndex(index - 1)}
        onCompleted={() => markTasksDone(level.id, step.task + 1)}
        clearBanner={
          <section className={styles.done} role="status" aria-label="Task done">
            <div>
              <p className={styles.doneTitle}>
                Task {step.task + 1} of {tasks.length + 1} done
              </p>
              <p className={styles.doneText}>Next: {after}.</p>
            </div>
            <PixelButton onClick={() => setIndex(index + 1)}>Next</PixelButton>
          </section>
        }
      />
    </LevelShell>
  )
}
