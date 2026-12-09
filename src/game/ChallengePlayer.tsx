import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { formatClock } from '../arcade/breakTimer'
import { useSetting } from '../arcade/settings'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { QuestList } from '../components/QuestList'
import { StepTrail } from '../components/StepTrail'
import { explainMistake, lookupCommand, shortenPath } from '../shell'
import type { ChallengeTest } from '../content/types'
import { useShellSession } from './useShellSession'
import { LevelClear } from './LevelClear'
import { clearSnapshot, loadSnapshot, saveSnapshot } from './levelSnapshots'
import { PredictCard, PredictResult, type PredictVerdict } from './PredictCard'
import { TerminalWithMap } from './TerminalWithMap'
import { mistakeCommand, recordMistake } from './weakSpots'
import styles from './ChallengePlayer.module.css'

const WELCOME = 'Welcome to Pip’s pocket terminal. Type help to see what you can do.'

/** In boss levels and on recall objectives, SHOW ANSWER appears after this many tries. */
export const TRIES_BEFORE_ANSWER = 3

type ChallengePlayerProps = {
  test: ChallengeTest
  /** Keeps an unfinished run in memory if the learner leaves and comes back. */
  levelId?: string
  /** The level's world, so Pip can say when a command unlocks. */
  world: number
  /** XP for the level. Leave out where there is none (the daily puzzle): no XP chip, no LEVEL CLEAR. */
  xp?: number
  clearMessage?: string
  nextHref?: string | null
  /** Leave out where there is no lesson: no REVIEW LESSON button. */
  onReviewLesson?: () => void
  /** Shown instead of LEVEL CLEAR once every objective is complete. */
  clearBanner?: ReactNode
  /** The level's "You learned" points, shown with LEVEL CLEAR. */
  recap?: string[]
  /** Fired once, the first time every objective is complete. */
  onCompleted: () => void
  /** The world's colour, for the current square of the step trail. */
  colour?: string
}

export function ChallengePlayer({
  test,
  levelId,
  world,
  xp,
  clearMessage = '',
  nextHref = null,
  onReviewLesson,
  clearBanner,
  recap,
  onCompleted,
  colour,
}: ChallengePlayerProps) {
  // An unfinished run from earlier in this visit, if the learner popped out.
  const [snapshot] = useState(() => (levelId ? loadSnapshot(levelId) : null))
  const sessionOpts = useMemo(
    () => ({
      commands: test.commands,
      seedFs: test.seedFs,
      startDir: test.startDir,
      preRun: test.preRun,
      welcome: WELCOME,
      resume: snapshot,
    }),
    [test, snapshot],
  )
  const session = useShellSession(sessionOpts)

  const objectives = test.objectives
  const fresh = () => objectives.map(() => false)
  const doneRef = useRef<boolean[]>(
    snapshot && snapshot.done.length === objectives.length ? snapshot.done : fresh(),
  )
  const completeRef = useRef(false)
  const [done, setDone] = useState<boolean[]>(doneRef.current)
  const [complete, setComplete] = useState(false)
  const [revealStep, setRevealStep] = useState<number | null>(null)
  // Pip's note on the last command, if it went wrong.
  const [mistake, setMistake] = useState<string | null>(null)
  // Set when the mission can no longer be won (an important file was deleted).
  const [failure, setFailure] = useState<string | null>(() =>
    snapshot && test.failure ? test.failure(snapshot.state) : null,
  )
  const [attempts, setAttempts] = useState<number[]>(() =>
    snapshot?.attempts?.length === objectives.length ? snapshot.attempts : objectives.map(() => 0),
  )

  // Predict, then run: the guess made for each objective, and Pip's answer
  // to the last one, shown until the next command.
  const [guesses, setGuesses] = useState<(number | null)[]>(() => objectives.map(() => null))
  const [verdict, setVerdict] = useState<PredictVerdict | null>(null)

  // Boss levels: a countdown, unless the player turned the timer off.
  const limitMs = test.boss ? test.boss.timeLimitSec * 1000 : null
  const [timerOn, setTimerOn] = useSetting('bossTimer')
  const [timeLeft, setTimeLeft] = useState<number>(() => snapshot?.timeLeftMs ?? limitMs ?? 0)
  const timed = limitMs !== null && timerOn
  const timeUp = timed && timeLeft <= 0 && !complete
  const clockRunning = timed && !complete && !failure && !timeUp

  useEffect(() => {
    if (!clockRunning) return
    const id = window.setInterval(() => {
      if (!document.hidden) setTimeLeft((t) => Math.max(0, t - 1000))
    }, 1000)
    return () => window.clearInterval(id)
  }, [clockRunning])

  // Keep the run in memory until it is finished.
  useEffect(() => {
    if (!levelId) return
    if (complete) clearSnapshot(levelId)
    else {
      saveSnapshot(levelId, {
        state: session.state,
        lines: session.lines,
        done,
        attempts,
        timeLeftMs: limitMs !== null ? timeLeft : undefined,
      })
    }
  }, [levelId, complete, session.state, session.lines, done, attempts, timeLeft, limitMs])

  const activeIndex = done.findIndex((d) => !d)
  const currentStep = activeIndex === -1 ? objectives.length : activeIndex
  const current = objectives[currentStep]
  const stopped = Boolean(failure) || timeUp

  function handleSubmit(input: string) {
    if (stopped) return
    const { result, before } = session.submit(input)
    const explanation = explainMistake(input, result, before, { unlocked: test.commands, world })
    setMistake(explanation)
    const weak = mistakeCommand(input, result, explanation !== null, test.commands)
    if (weak) recordMistake(weak)

    const next = doneRef.current.map((d, i) => d || objectives[i].check(result.state, result))
    // A try that did not finish the current objective counts towards SHOW ANSWER.
    if (input.trim() !== '' && currentStep < objectives.length && !next[currentStep]) {
      setAttempts((a) => a.map((n, i) => (i === currentStep ? n + 1 : n)))
    }
    // The command for a predicted objective just ran: Pip answers the guess.
    const asked = currentStep < objectives.length ? objectives[currentStep].predict : undefined
    const guess = guesses[currentStep] ?? null
    setVerdict(
      asked && guess !== null && next[currentStep] && !doneRef.current[currentStep]
        ? { predict: asked, guess, line: asked.proof(result.state, result) }
        : null,
    )
    doneRef.current = next
    setDone(next)

    const failed = test.failure?.(result.state) ?? null
    if (failed) {
      setFailure(failed)
      return
    }
    if (next.every(Boolean) && !completeRef.current) {
      completeRef.current = true
      setComplete(true)
      onCompleted()
    }
  }

  function restart() {
    session.reset()
    doneRef.current = fresh()
    completeRef.current = false
    setDone(doneRef.current)
    setComplete(false)
    setRevealStep(null)
    setMistake(null)
    setFailure(null)
    setAttempts(objectives.map(() => 0))
    setTimeLeft(limitMs ?? 0)
    setGuesses(objectives.map(() => null))
    setVerdict(null)
  }

  // Pip's question for the current objective, until its command has run.
  const asking = !complete && !stopped && current?.predict ? current.predict : null

  const gated = Boolean(test.boss) || Boolean(current?.recall)
  const tries = attempts[currentStep] ?? 0
  const answerReady = !gated || tries >= TRIES_BEFORE_ANSWER
  const showAnswer = !complete && answerReady && revealStep === currentStep
  const answer = current?.answer ?? ''

  let pipLine: string
  if (complete) pipLine = 'Quest complete. Nice work, explorer!'
  else if (failure) pipLine = failure
  else if (timeUp) pipLine = 'The fire spread before you finished. No harm done: try again as often as you like.'
  else pipLine = mistake ?? current?.hint ?? ''

  const promptTitle = `${session.state.user}@${session.state.host}: ${shortenPath(
    session.state.cwd,
    session.state.home,
  )}`

  const questItems = objectives.map((o, i) => ({ id: o.id, label: o.label, done: done[i] }))

  return (
    <div className={styles.wrap}>
      {objectives.length > 1 ? (
        <StepTrail
          total={objectives.length}
          current={complete ? -1 : currentStep}
          done={done}
          label={
            complete
              ? `The quest, all ${objectives.length} steps done`
              : `The quest, step ${currentStep + 1} of ${objectives.length}`
          }
          colour={colour}
        />
      ) : null}

      {complete
        ? (clearBanner ??
          (xp !== undefined ? (
            <LevelClear xp={xp} message={clearMessage} onReplay={restart} nextHref={nextHref} recap={recap} />
          ) : null))
        : null}

      {test.boss ? (
        <div className={styles.bossBar}>
          <span className={styles.bossChip}>Boss level</span>
          {timed ? (
            <span className={styles.clock} role="timer" aria-label={`Time left: ${formatClock(timeLeft)}`}>
              {formatClock(timeLeft)}
            </span>
          ) : (
            <span className={styles.noClock}>No timer. Take your time.</span>
          )}
          <PixelButton variant="secondary" onClick={() => setTimerOn(!timerOn)}>
            {timerOn ? 'Timer: On' : 'Timer: Off'}
          </PixelButton>
        </div>
      ) : null}

      {failure ? (
        <div className={styles.stopBanner} role="alert">
          <div>
            <p className={styles.stopTitle}>Mission failed</p>
            <p className={styles.stopText}>{failure}</p>
          </div>
          <PixelButton onClick={restart}>Restart level</PixelButton>
        </div>
      ) : null}

      {timeUp && !failure ? (
        <div className={styles.stopBanner} role="alert">
          <div>
            <p className={styles.stopTitle}>Time&apos;s up</p>
            <p className={styles.stopText}>No penalty. Try again as often as you like, or turn the timer off.</p>
          </div>
          <div className={styles.stopButtons}>
            <PixelButton onClick={restart}>Try again</PixelButton>
            <PixelButton variant="secondary" onClick={() => setTimerOn(false)}>
              Turn timer off
            </PixelButton>
          </div>
        </div>
      ) : null}

      <div className={styles.columns}>
        <div className={styles.side}>
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <h2 className={styles.cardTitle}>Quest</h2>
              {xp !== undefined ? <span className={styles.xpChip}>+{xp} XP</span> : null}
            </div>
            <QuestList items={questItems} activeIndex={complete ? -1 : currentStep} />
            <PixelButton variant="secondary" onClick={restart} className={styles.restart}>
              Restart level
            </PixelButton>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHead}>
              <h2 className={styles.cardTitle}>Commands</h2>
              {onReviewLesson ? (
                <PixelButton variant="secondary" onClick={onReviewLesson}>
                  Review lesson
                </PixelButton>
              ) : null}
            </div>
            <ul className={styles.cmdList}>
              {test.commands.map((name) => {
                const cmd = lookupCommand(name)
                return (
                  <li key={name} className={styles.cmdRow}>
                    <code className={styles.cmdCode}>{cmd?.usage ?? name}</code>
                    <span className={styles.cmdText}>{cmd?.summary ?? ''}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <div className={styles.main}>
          {verdict ? <PredictResult verdict={verdict} /> : null}
          {asking ? (
            <PredictCard
              key={currentStep}
              predict={asking}
              guess={guesses[currentStep] ?? null}
              onGuess={(option) => setGuesses((g) => g.map((old, i) => (i === currentStep ? option : old)))}
            />
          ) : null}
          <TerminalWithMap
            lines={session.lines}
            prompt={session.prompt}
            title={promptTitle}
            state={session.state}
            onSubmit={handleSubmit}
            commands={test.commands}
            onPrint={session.print}
            onClearScreen={session.clearScreen}
            disabled={stopped}
          />

          <div className={styles.pipRow}>
            <Pip size={64} mood={complete ? 'cheer' : 'happy'} className="pip-bob" />
            <div className={styles.hint}>
              <div className={styles.hintText}>
                <span className={styles.hintLabel}>Pip says</span>
                <span className={styles.hintBody} aria-live="polite">
                  {pipLine}
                </span>
                {showAnswer ? <code className={styles.answer}>{answer}</code> : null}
                {!complete && !stopped && answer && !answerReady ? (
                  <span className={styles.tries}>
                    Show answer after {TRIES_BEFORE_ANSWER} tries ({tries}/{TRIES_BEFORE_ANSWER})
                  </span>
                ) : null}
              </div>
              {!complete && !stopped && answer && answerReady ? (
                <PixelButton variant="secondary" onClick={() => setRevealStep(currentStep)}>
                  Show answer
                </PixelButton>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
