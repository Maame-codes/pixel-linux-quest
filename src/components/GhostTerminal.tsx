import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import {
  finalGhostFrame,
  ghostFrame,
  ghostPrompt,
  ghostSummary,
  ghostTimes,
  INVITED_COMMAND,
  visitorReply,
  type VisitorReply,
} from '../game/ghostPlayer'
import styles from './GhostTerminal.module.css'

/** How often the clock is read while the ghost types. */
const TICK_MS = 40

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

type GhostTerminalProps = {
  /** Where "Start the quest" goes. */
  startHref: string
}

/**
 * The title screen's small terminal. A ghost player types a command and the
 * engine's output appears, then the visitor is invited to type ls. It never
 * takes the focus, and screen readers get the result as one sentence.
 */
export function GhostTerminal({ startHref }: GhostTerminalProps) {
  const inputId = useId()
  const prompt = useMemo(ghostPrompt, [])
  const summary = useMemo(ghostSummary, [])
  const end = ghostTimes().end
  // Under reduced motion the ghost has already finished: a still result.
  const [elapsed, setElapsed] = useState(() => (prefersReducedMotion() ? end : 0))
  const [value, setValue] = useState('')
  const [reply, setReply] = useState<VisitorReply>({ kind: 'empty' })

  const done = elapsed >= end
  useEffect(() => {
    if (done) return
    const started = Date.now()
    const timer = window.setInterval(() => setElapsed(Date.now() - started), TICK_MS)
    return () => window.clearInterval(timer)
  }, [done])

  const frame = done ? finalGhostFrame() : ghostFrame(elapsed)
  const skip = () => setElapsed(end)

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    skip()
    const next = visitorReply(value)
    if (next.kind === 'empty') return
    setReply(next)
    setValue('')
  }

  return (
    <section className={styles.terminal} aria-label="Try the terminal">
      <div className={styles.bar} aria-hidden="true">
        <span className={`${styles.dot} ${styles.dotRed}`} />
        <span className={`${styles.dot} ${styles.dotYellow}`} />
        <span className={`${styles.dot} ${styles.dotGreen}`} />
        <span className={styles.barTitle}>try it</span>
      </div>
      <div className={styles.screen}>
        <p className="sr-only">{summary}</p>
        <div className={styles.ghost} aria-hidden="true" data-ghost="">
          <div className={styles.line}>
            <span className={styles.prompt}>{prompt}</span> {frame.typed}
            {done ? null : <span className={styles.cursor} />}
          </div>
          {frame.output.map((text, i) => (
            <div key={i} className={`${styles.line} ${styles.out}`}>
              {text}
            </div>
          ))}
        </div>

        <div className={styles.reply} aria-live="polite">
          {reply.kind === 'empty' ? null : (
            <div className={styles.line}>
              <span className={styles.prompt}>{prompt}</span> {reply.input}
            </div>
          )}
          {reply.kind === 'listed'
            ? reply.output.map((text, i) => (
                <div key={i} className={`${styles.line} ${styles.out}`}>
                  {text}
                </div>
              ))
            : null}
          {reply.kind === 'listed' ? (
            <>
              <p className={styles.pip}>
                You just ran your first Linux command! <code className={styles.code}>{INVITED_COMMAND}</code> lists
                what is in a folder.
              </p>
              <p className={styles.start}>
                <Link to={startHref}>Start the quest</Link>
              </p>
            </>
          ) : null}
          {reply.kind === 'nudge' ? <p className={styles.pip}>{reply.nudge}</p> : null}
        </div>

        <form className={styles.form} onSubmit={onSubmit}>
          <label htmlFor={inputId} className={frame.invite ? styles.invite : 'sr-only'}>
            {reply.kind === 'listed' ? 'Type it again if you like:' : 'Your turn. Type'}{' '}
            {reply.kind === 'listed' ? null : (
              <>
                <code className={styles.code}>{INVITED_COMMAND}</code> and press Enter:
              </>
            )}
          </label>
          <div className={styles.inputRow}>
            <span className={styles.prompt} aria-hidden="true">
              {prompt}
            </span>
            <input
              id={inputId}
              className={styles.input}
              type="text"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onFocus={skip}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="go"
            />
            <button type="submit" className={styles.run}>
              Run
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
