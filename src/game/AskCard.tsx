import { useId, useState } from 'react'

import { PixelButton } from '../components/PixelButton'
import type { Ask } from '../content/types'
import styles from './PredictCard.module.css'
import own from './AskCard.module.css'

type AskCardProps = {
  ask: Ask
  /** Called with whether the checked option was the right one. */
  onAnswer: (right: boolean) => void
}

/**
 * Answer by doing: a question whose answer is on the screen once the learner
 * has run the right command. The terminal stays usable. A wrong answer costs
 * nothing: Pip says where to look, and the learner picks again.
 */
export function AskCard({ ask, onAnswer }: AskCardProps) {
  const promptId = useId()
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState<number | null>(null)

  const check = () => {
    if (picked === null) return
    const right = picked === ask.correct
    setWrong(right ? null : picked)
    onAnswer(right)
  }

  return (
    <section className={styles.card} aria-labelledby={promptId} data-testid="ask-card">
      <p className={styles.label}>Answer by doing</p>
      <p id={promptId} className={styles.prompt}>
        {ask.question}
      </p>
      <div role="radiogroup" aria-labelledby={promptId} className={styles.options}>
        {ask.options.map((option, i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={i === picked}
            className={i === picked ? `${styles.option} ${styles.chosen}` : styles.option}
            onClick={() => {
              setPicked(i)
              if (wrong !== null && i !== wrong) setWrong(null)
            }}
          >
            <span className={styles.letter}>{String.fromCharCode(65 + i)}</span>
            <span>{option}</span>
          </button>
        ))}
      </div>
      <div className={own.row}>
        <PixelButton variant="secondary" onClick={check} disabled={picked === null}>
          Check answer
        </PixelButton>
        <p className={styles.note} role="status">
          {wrong !== null
            ? `Not ${ask.options[wrong]}. ${ask.nudge || 'Read what is on the screen again.'}`
            : 'Run a command to find out, then pick. A wrong answer costs nothing.'}
        </p>
      </div>
    </section>
  )
}

/** Pip's line after the right answer: where it was on screen, and what it means. */
export function AskResult({ answer, text }: { answer: string; text: string }) {
  return (
    <section className={`${styles.card} ${styles.right}`} role="status" aria-label="Your answer">
      <p className={styles.label}>Your answer</p>
      <p className={styles.prompt}>Right: {answer}</p>
      <p className={styles.note}>{text}</p>
    </section>
  )
}
