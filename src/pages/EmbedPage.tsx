import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { Terminal } from '../components/Terminal'
import type { PracticeTask } from '../content/practice'
import { embedCommands, embedTask, nextEmbedTask } from '../game/embed'
import { useShellSession } from '../game/useShellSession'
import { availableCommands, complete, createShellState, explainMistake, runCommand, shortenPath } from '../shell'
import { SITE_URL } from '../site'
import styles from './EmbedPage.module.css'

type EmbedTaskProps = {
  task: PracticeTask
  /** The next task for the same command, if the pool has one. */
  another: PracticeTask | null
  onAnother: () => void
}

/**
 * One task and its terminal. Nothing typed here is saved or counted: no
 * progress, no weak spots, no review dates.
 */
function EmbedTask({ task, another, onAnother }: EmbedTaskProps) {
  const commands = useMemo(() => embedCommands(task), [task])
  const runnable = useMemo(() => availableCommands(commands), [commands])
  const sessionOpts = useMemo(() => {
    let state = createShellState({ seedFs: task.seedFs(), cwd: task.startDir })
    for (const line of task.preRun ?? []) state = runCommand(state, line, { commands }).state
    return { commands, resume: { state, lines: [] } }
  }, [task, commands])
  const session = useShellSession(sessionOpts)
  const [solved, setSolved] = useState(false)
  const [mistake, setMistake] = useState<string | null>(null)

  function handleSubmit(input: string) {
    const { result, before } = session.submit(input)
    // Once solved, the terminal stays open to play in.
    if (solved) return
    setMistake(explainMistake(input, result, before, { unlocked: commands }))
    if (task.check(result.state, result)) setSolved(true)
  }

  const title = `${session.state.user}@${session.state.host}: ${shortenPath(session.state.cwd, session.state.home)}`

  return (
    <>
      <p className={styles.task}>
        <span className={styles.label}>Task</span> {task.label}
      </p>
      <div className={styles.term}>
        <Terminal
          compact
          lines={session.lines}
          prompt={session.prompt}
          title={title}
          history={session.state.history}
          onSubmit={handleSubmit}
          onComplete={(before) => complete(before, session.state, runnable)}
          onPrint={session.print}
          onClearScreen={session.clearScreen}
        />
      </div>
      <div className={styles.status} role="status">
        {solved ? (
          <>
            <p className={styles.solved}>
              <Icon name="check" size={24} />
              Solved!
            </p>
            {another ? (
              <PixelButton variant="secondary" className={styles.another} onClick={onAnother}>
                Try another
              </PixelButton>
            ) : null}
          </>
        ) : (
          <p className={styles.hint}>{mistake ?? `Hint: ${task.hint}`}</p>
        )}
      </div>
    </>
  )
}

/**
 * The embeddable mini terminal: one practice task, made to sit in an iframe
 * on someone else's page. It has no site header, menu, footer or settings,
 * and it saves nothing in the browser.
 */
export function EmbedPage() {
  const { search } = useLocation()
  const [task, setTask] = useState<PracticeTask>(() => embedTask(search))
  const another = nextEmbedTask(task)
  // After "Try another" the reader carries on typing. Never on the first
  // load: an embed must not pull the focus away from the page around it.
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) document.getElementById('terminal-input')?.focus()
  }, [task])

  function tryAnother() {
    if (!another) return
    moved.current = true
    setTask(another)
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>
        <Pip size={24} title="" wear={null} />
        Try a Linux command
      </h1>
      <EmbedTask key={task.id} task={task} another={another} onAnother={tryAnother} />
      <p className={styles.more}>
        <a className={styles.moreLink} href={`${SITE_URL}/`} target="_blank" rel="noopener noreferrer">
          Learn more at Pixel Linux Quest
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </main>
  )
}
