import { useEffect, useRef, useState, type ReactNode } from 'react'

import { Panel } from '../components/Panel'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { QuizCard } from '../components/QuizCard'
import { SpeechBubble } from '../components/SpeechBubble'
import { StepTrail } from '../components/StepTrail'
import type { QuizTest } from '../content/types'
import { LevelClear } from './LevelClear'
import { clearQuizPlace, loadQuizPlace, saveQuizPlace } from './levelPlace'
import { QUIZ_PASS_PERCENT, quizPassed } from './quizScore'
import { useStepTop } from './useStepTop'
import styles from './QuizPlayer.module.css'

type QuizPlayerProps = {
  test: QuizTest
  xp: number
  /** The level's "You learned" points, shown with LEVEL CLEAR. */
  recap?: string[]
  clearMessage: string
  nextHref: string | null
  onReviewLesson: () => void
  onCompleted: () => void
  /** The label in the corner of the card. */
  heading?: string
  /** What one step is called in "Question 2 / 5". */
  itemWord?: string
  /** Something to read above a question (spot the mistake shows a terminal session here). */
  above?: (index: number) => ReactNode
  /** Pip's line under the card. */
  pipLine?: string
  /** The world's colour, for the current square of the step trail. */
  colour?: string
  /** In a level: the question and the answers so far are remembered for the visit. */
  levelId?: string
}

export function QuizPlayer({
  test,
  xp,
  recap,
  clearMessage,
  nextHref,
  onReviewLesson,
  onCompleted,
  heading = 'Quiz',
  itemWord = 'Question',
  above,
  pipLine = 'Pick the answer you think is right. I’ll tell you how it went!',
  colour,
  levelId,
}: QuizPlayerProps) {
  const questions = test.questions
  // Back from another page (the settings, say): carry on at the same question.
  const [place] = useState(() => (levelId ? loadQuizPlace(levelId, questions.length) : null))
  const [answers, setAnswers] = useState<(number | null)[]>(place?.answers ?? questions.map(() => null))
  const [index, setIndex] = useState(place?.index ?? 0)
  const [showResults, setShowResults] = useState(false)
  const completedRef = useRef(false)
  useEffect(() => {
    if (!levelId) return
    if (showResults) clearQuizPlace(levelId)
    else saveQuizPlace(levelId, { answers, index })
  }, [levelId, answers, index, showResults])
  // The next question, and the result, start in view.
  const top = useStepTop<HTMLDivElement>(showResults ? 'results' : index)

  const current = questions[index]
  const selected = answers[index]
  const locked = selected !== null
  const isLast = index === questions.length - 1

  const score = answers.reduce<number>(
    (n, a, i) => (a === questions[i].correct ? n + 1 : n),
    0,
  )
  const passed = quizPassed(score, questions.length)

  function choose(option: number) {
    if (answers[index] !== null) return
    setAnswers((prev) => {
      const next = [...prev]
      next[index] = option
      return next
    })
  }

  function advance() {
    if (isLast) {
      setShowResults(true)
      if (passed && !completedRef.current) {
        completedRef.current = true
        onCompleted()
      }
    } else {
      setIndex((i) => i + 1)
    }
  }

  function retry() {
    setAnswers(questions.map(() => null))
    setIndex(0)
    setShowResults(false)
  }

  if (showResults) {
    return (
      <div className={styles.wrap} ref={top}>
        {passed ? (
          <LevelClear xp={xp} message={clearMessage} onReplay={retry} nextHref={nextHref} recap={recap} />
        ) : (
          <Panel className={styles.results}>
            <h2 className={styles.resultsTitle}>
              You scored {score} / {questions.length}
            </h2>
            <p className={styles.resultsText}>
              You need {QUIZ_PASS_PERCENT}% or more to clear this level. Review the lesson, then try
              again.
            </p>
            <div className={styles.actions}>
              <PixelButton variant="secondary" onClick={onReviewLesson}>
                Review lesson
              </PixelButton>
              <PixelButton onClick={retry}>Try again</PixelButton>
            </div>
          </Panel>
        )}
      </div>
    )
  }

  return (
    <div className={styles.wrap} ref={top}>
      <h2 className="sr-only">{heading}</h2>
      <StepTrail
        total={questions.length}
        current={index}
        label={`${heading}: ${itemWord.toLowerCase()} ${index + 1} of ${questions.length}`}
        colour={colour}
      />

      <div className={styles.panel}>
        {above?.(index)}
        <QuizCard question={current} selected={selected} locked={locked} onSelect={choose} />

        <div className={styles.actions}>
          <PixelButton variant="secondary" onClick={onReviewLesson}>
            Review lesson
          </PixelButton>
          <PixelButton onClick={advance} disabled={!locked}>
            {isLast ? 'See results' : 'Next'}
          </PixelButton>
        </div>
      </div>

      <div className={styles.pipRow}>
        <Pip size={64} mood="think" className="pip-bob" />
        <SpeechBubble label="Pip says">{pipLine}</SpeechBubble>
      </div>
    </div>
  )
}
