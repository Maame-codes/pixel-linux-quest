import { useEffect, useRef, useState } from 'react'

import { Page } from '../components/Page'
import { Panel } from '../components/Panel'
import { PixelButton } from '../components/PixelButton'
import type { PracticeTask } from '../content/practice'
import { useProgress } from '../game/ProgressContext'
import { unlockedCommands } from '../game/progress'
import { daysUntilNext, dueCommands, pickReviewTasks, recordReview, REVIEW_DAYS, syncReview } from '../game/review'
import { onSavedDataChanged } from '../game/savedData'
import { TaskRunner } from './PracticePage'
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

  if (tasks.length === 0) {
    return (
      <Page>
        <h1 className={styles.title}>REVIEW</h1>
        <Panel className={styles.card}>
          <p className={styles.lead}>
            Nothing to review right now.{' '}
            {round.nextInDays === null
              ? `Clear a terminal level, and its commands come back here for a quick task after ${SCHEDULE}.`
              : round.nextInDays === 1
                ? 'Your next review is ready within a day.'
                : `Your next review is ready in about ${round.nextInDays} days.`}
          </p>
          <div className={styles.buttons}>
            <PixelButton to="/map">BACK TO MAP</PixelButton>
          </div>
        </Panel>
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
      <div className={styles.head}>
        <h1 className={styles.title}>REVIEW</h1>
        <span className={styles.meta}>
          TASK {Math.min(index + 1, tasks.length)} OF {tasks.length}
        </span>
      </div>
      <p className={styles.lead}>
        Commands you learned a while ago, back for one quick task each. Every command returns after {SCHEDULE}, because
        coming back after a gap helps you remember.
      </p>

      {roundDone ? (
        <div className={styles.clear} role="status">
          <div>
            <p className={styles.clearTitle}>REVIEW DONE!</p>
            <p className={styles.clearText}>
              {round.waiting > 0
                ? `Nicely remembered. ${round.waiting} more ${round.waiting === 1 ? 'command is' : 'commands are'} waiting on the map.`
                : 'Nicely remembered. These commands come back later, a little further apart each time.'}
            </p>
          </div>
          <div className={styles.buttons}>
            <PixelButton to="/map">BACK TO MAP</PixelButton>
          </div>
        </div>
      ) : null}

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
          <PixelButton onClick={() => setIndex((i) => i + 1)}>NEXT TASK</PixelButton>
        </div>
      ) : null}
    </Page>
  )
}
