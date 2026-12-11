import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { PixelButton } from '../components/PixelButton'
import { StepTrail } from '../components/StepTrail'
import type { PracticeTask } from '../content/practice'
import { useProgress } from '../game/ProgressContext'
import { unlockedCommands } from '../game/progress'
import { daysUntilNext, dueCommands, pickReviewTasks, recordReview, REVIEW_DAYS, syncReview } from '../game/review'
import { onSavedDataChanged } from '../game/savedData'
import { EmptyRound, RoundClear, TaskRunner } from './PracticePage'
import { useActivity } from '../pwa/activity'
import styles from './PracticePage.module.css'

const SCHEDULE = `${REVIEW_DAYS.slice(0, -1).join(', ')} and ${REVIEW_DAYS.at(-1)} days`

type Round = {
  tasks: PracticeTask[]
  /** Commands still due after this round. */
  waiting: number
  /** Days until the next review, when nothing is due. */
  nextInDays: number | null
}

/** Spaced review: one quick task for each command whose review is due. Separate from weak spots. */
export function ReviewPage() {
  const { progress } = useProgress()
  const [commands] = useState(() => unlockedCommands(progress))
  // The round is chosen once, when the page opens.
  const [round, setRound] = useState<Round>(() => {
    const now = new Date()
    const record = syncReview(progress, now)
    const due = dueCommands(record, now)
    const tasks = pickReviewTasks(record, due)
    return { tasks, waiting: due.length - tasks.length, nextInDays: daysUntilNext(record, now) }
  })
  const [index, setIndex] = useState(0)
  const clearedRef = useRef(0)
  const [cleared, setCleared] = useState(0)

  // Saved data was cleared or replaced: there is nothing left of this round.
  useEffect(() => onSavedDataChanged(() => setRound({ tasks: [], waiting: 0, nextInDays: null })), [])

  const { tasks } = round
  useActivity('review', tasks.length > 0 && cleared < tasks.length)

  if (tasks.length === 0) {
    return (
      <Page>
        <PageHead title="Review" />
        <EmptyRound>
          Nothing to review right now.{' '}
          {round.nextInDays === null
            ? `Clear a terminal level, and its commands come back here for a quick task after ${SCHEDULE}.`
            : round.nextInDays === 1
              ? 'Your next review is ready within a day.'
              : `Your next review is ready in about ${round.nextInDays} days.`}
        </EmptyRound>
      </Page>
    )
  }

  const task = tasks[index]
  const taskDone = cleared > index
  const roundDone = cleared >= tasks.length

  function onCleared({ answerShown }: { answerShown: boolean }) {
    // A command the player needed the answer for comes back after the same wait again.
    recordReview(task.command, new Date(), !answerShown)
    clearedRef.current += 1
    setCleared(clearedRef.current)
  }

  return (
    <Page>
      <PageHead
        title="Review"
        line={`Commands you learned a while ago, back for one quick task each. Every command returns after ${SCHEDULE}, because coming back after a gap helps you remember.`}
        aside={roundDone ? null : <Link to="/map" className={styles.plainLink}>Back to map</Link>}
      />

      {roundDone ? (
        <RoundClear title="Review done!">
          {round.waiting > 0
            ? `Nicely remembered. ${round.waiting} more ${round.waiting === 1 ? 'command is' : 'commands are'} waiting on the map.`
            : 'Nicely remembered. These commands come back later, a little further apart each time.'}
        </RoundClear>
      ) : null}

      <StepTrail
        total={tasks.length}
        current={roundDone ? -1 : index}
        done={tasks.map((_, i) => i < cleared)}
        label={`Task ${Math.min(index + 1, tasks.length)} of ${tasks.length}`}
      />

      <TaskRunner
        key={task.id}
        task={task}
        commands={commands}
        onCleared={onCleared}
        weakSpots={false}
        welcome="Review terminal. Nothing here affects your quest."
        doneLine="Remembered! I will bring this one back again later."
      />

      {taskDone && index < tasks.length - 1 ? (
        <div className={styles.buttons}>
          <PixelButton onClick={() => setIndex((i) => i + 1)}>Next task</PixelButton>
        </div>
      ) : null}
    </Page>
  )
}
