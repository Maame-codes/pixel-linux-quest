import { useId } from 'react'

import type { Predict } from '../content/types'
import styles from './PredictCard.module.css'

/** What Pip says after the command ran, about the guess made before it. */
export type PredictVerdict = {
  predict: Predict
  /** The option the player picked. */
  guess: number
  /** The line on screen that shows the answer ('' when there is none). */
  line: string
}

type PredictCardProps = {
  predict: Predict
  /** The option picked so far, or null. */
  guess: number | null
  onGuess: (option: number) => void
}

/**
 * Predict, then run: Pip's question before a command. Three choices, any of
 * them is fine: nothing is graded and nothing blocks the terminal.
 */
export function PredictCard({ predict, guess, onGuess }: PredictCardProps) {
  const promptId = useId()
  return (
    <section className={styles.card} aria-labelledby={promptId}>
      <p className={styles.label}>PIP ASKS: PREDICT, THEN RUN</p>
      <p id={promptId} className={styles.prompt}>
        {predict.prompt}
      </p>
      <div role="radiogroup" aria-labelledby={promptId} className={styles.options}>
        {predict.options.map((option, i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={i === guess}
            className={i === guess ? `${styles.option} ${styles.chosen}` : styles.option}
            onClick={() => onGuess(i)}
          >
            <span className={styles.letter}>{String.fromCharCode(65 + i)}</span>
            <span>{option}</span>
          </button>
        ))}
      </div>
      <p className={styles.note} role="status">
        {guess === null
          ? 'Just a guess. It is not marked, and any answer is fine.'
          : 'Guess saved. Now run the command and see what happens.'}
      </p>
    </section>
  )
}

/** Pip's answer once the command has run: right or not, the line that shows it, and why. */
export function PredictResult({ verdict }: { verdict: PredictVerdict }) {
  const { predict, guess, line } = verdict
  const right = guess === predict.correct
  return (
    <section className={right ? `${styles.card} ${styles.right}` : styles.card} role="status" aria-label="Your prediction">
      <p className={styles.label}>YOUR PREDICTION</p>
      <p className={styles.prompt}>
        {right ? 'You guessed it!' : 'Not this time, and that is fine. Guessing first is what makes it stick.'}
      </p>
      <p className={styles.note}>
        You said: {predict.options[guess]}
        {right ? '' : `. What happened: ${predict.options[predict.correct]}`}.
      </p>
      {line ? (
        <p className={styles.note}>
          Look at this line: <code className={styles.line}>{line}</code>
        </p>
      ) : null}
      <p className={styles.note}>{predict.explain}</p>
    </section>
  )
}
