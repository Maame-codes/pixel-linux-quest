import { useMemo } from 'react'

import type { SpotCase, SpotTest } from '../content/types'
import { QuizPlayer } from './QuizPlayer'
import { spotAsQuiz, spotTranscript } from './spot'
import styles from './SpotPlayer.module.css'

type SpotPlayerProps = {
  test: SpotTest
  xp: number
  recap?: string[]
  clearMessage: string
  nextHref: string | null
  onReviewLesson: () => void
  onCompleted: () => void
  colour?: string
  /** In a level: the place in the test is remembered for the visit. */
  levelId?: string
}

/** What the person wanted, then the terminal session in which it went wrong. Read only. */
export function SpotSession({ spot }: { spot: SpotCase }) {
  const lines = useMemo(() => spotTranscript(spot), [spot])
  return (
    <div className={styles.session}>
      <p className={styles.goal}>{spot.goal}</p>
      <div className={styles.screen} role="group" aria-label="What the terminal showed">
        {lines.map((line, i) => (
          <div key={i} className={`${styles.line} ${styles[line.tone]}`}>
            {line.text}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Spot the mistake: one terminal session per step, and "What went wrong?" under it. */
export function SpotPlayer({ test, ...rest }: SpotPlayerProps) {
  const quiz = useMemo(() => spotAsQuiz(test), [test])
  return (
    <QuizPlayer
      {...rest}
      test={quiz}
      heading="Spot the mistake"
      itemWord="Mistake"
      above={(index) => <SpotSession spot={test.cases[index]} />}
      pipLine="Find the line where a command complains, and read it slowly. The commands around it can hold a clue too."
    />
  )
}
