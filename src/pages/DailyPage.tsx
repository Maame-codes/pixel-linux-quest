import { useEffect, useMemo, useState } from 'react'

import { Page } from '../components/Page'
import { PixelButton } from '../components/PixelButton'
import { DAILY_COMMANDS } from '../content/dailyPuzzles'
import type { ChallengeTest } from '../content/types'
import { ChallengePlayer } from '../game/ChallengePlayer'
import {
  currentStreak,
  dailyTask,
  formatDay,
  loadDaily,
  recordSolve,
  saveDaily,
  solvedOn,
  utcDay,
} from '../game/daily'
import { onSavedDataChanged } from '../game/savedData'
import { dailyShareText } from '../game/share'
import { ShareButton } from '../game/ShareButton'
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
      commands: DAILY_COMMANDS,
      preRun: task.preRun,
      objectives: [task],
    }),
    [task],
  )
  const [record, setRecord] = useState(loadDaily)
  useEffect(() => onSavedDataChanged(() => setRecord(loadDaily())), [])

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
    <>
      <div className={styles.solved} role="status">
        <div>
          <p className={styles.solvedTitle}>SOLVED! STREAK: {days(streak)}</p>
          <p className={styles.solvedText}>Come back tomorrow for a new puzzle.</p>
        </div>
        <PixelButton to="/map">BACK TO MAP</PixelButton>
      </div>
      <section className={styles.card} aria-labelledby="daily-card-title">
        <h2 id="daily-card-title" className={styles.cardTitle}>
          YOUR RESULT
        </h2>
        <dl className={styles.cardFacts}>
          <div className={styles.cardFact}>
            <dt className={styles.cardLabel}>DATE</dt>
            <dd className={styles.cardValue}>{formatDay(today)}</dd>
          </div>
          <div className={styles.cardFact}>
            <dt className={styles.cardLabel}>RESULT</dt>
            <dd className={styles.cardValue}>SOLVED</dd>
          </div>
          <div className={styles.cardFact}>
            <dt className={styles.cardLabel}>STREAK</dt>
            <dd className={styles.cardValue}>{days(streak)}</dd>
          </div>
        </dl>
        <p className={styles.cardText}>Share your result. It does not give the puzzle away.</p>
        <div className={styles.cardButtons}>
          <ShareButton text={dailyShareText(formatDay(today), streak)} variant="primary" />
        </div>
      </section>
    </>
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
        world={2}
        clearBanner={<p className={styles.again}>Nice work! RESTART LEVEL plays it again. Today already counts for your streak.</p>}
        onCompleted={onCompleted}
      />
    </Page>
  )
}
