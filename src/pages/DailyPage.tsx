import { useEffect, useMemo, useState } from 'react'

import { Page } from '../components/Page'
import { PixelButton } from '../components/PixelButton'
import type { ChallengeTest } from '../content/types'
import { ChallengePlayer } from '../game/ChallengePlayer'
import {
  currentStreak,
  dailyCommands,
  dailyTask,
  dailyWorld,
  formatDay,
  loadDaily,
  NO_STREAK,
  recordSolve,
  saveDaily,
  solvedOn,
  utcDay,
} from '../game/daily'
import { onSavedDataCleared } from '../game/savedData'
import styles from './DailyPage.module.css'

const days = (n: number) => `${n} ${n === 1 ? 'DAY' : 'DAYS'}`

/** The Daily Terminal: today's puzzle (UTC), the same for everyone, and a streak kept in this browser. */
export function DailyPage() {
  // The day is fixed when the page opens, so the puzzle does not change under the player at midnight.
  const [today] = useState(() => utcDay(new Date()))
  const task = useMemo(() => dailyTask(today), [today])
  const test = useMemo<ChallengeTest>(
    () => ({
      kind: 'challenge',
      seedFs: task.seedFs(),
      startDir: task.startDir,
      commands: dailyCommands(task),
      preRun: task.preRun,
      objectives: [task],
    }),
    [task],
  )
  const [record, setRecord] = useState(loadDaily)
  useEffect(() => onSavedDataCleared(() => setRecord(NO_STREAK)), [])

  const solved = solvedOn(record, today)
  const streak = currentStreak(record, today)
  // A streak that was there and ran out: say so kindly.
  const lapsed = !solved && streak === 0 && record.streak > 0

  function onCompleted() {
    const next = recordSolve(loadDaily(), today)
    saveDaily(next)
    setRecord(next)
  }

  const banner = (
    <div className={styles.solved} role="status">
      <div>
        <p className={styles.solvedTitle}>SOLVED! STREAK: {days(streak)}</p>
        <p className={styles.solvedText}>Come back tomorrow for a new puzzle.</p>
      </div>
      <PixelButton to="/map">BACK TO MAP</PixelButton>
    </div>
  )

  return (
    <Page>
      <div className={styles.head}>
        <h1 className={styles.title}>DAILY TERMINAL</h1>
        <span className={styles.meta}>{formatDay(today)} UTC</span>
      </div>
      <p className={styles.lead}>
        One short terminal puzzle a day, the same for everyone. Solve it on days in a row to grow your streak.
      </p>

      {solved ? (
        banner
      ) : (
        <div className={styles.streak}>
          <span className={styles.streakChip}>STREAK: {days(streak)}</span>
          <span className={styles.streakText}>
            {lapsed
              ? 'Your streak reset after a missed day. Today is a fresh start!'
              : streak === 0
                ? 'Solve today’s puzzle to start a streak.'
                : 'Solve today’s puzzle to keep it going.'}
          </span>
        </div>
      )}

      <ChallengePlayer
        key={today}
        test={test}
        levelId={`daily-${today}`}
        world={dailyWorld(task)}
        clearBanner={<p className={styles.again}>Nice work! RESTART LEVEL plays it again. Today already counts for your streak.</p>}
        onCompleted={onCompleted}
      />
    </Page>
  )
}
