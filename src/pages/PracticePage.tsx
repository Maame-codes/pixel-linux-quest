import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { StepTrail } from '../components/StepTrail'
import { PRACTISABLE, pickPracticeTasks, type PracticeTask } from '../content/practice'
import { useProgress } from '../game/ProgressContext'
import { ShowMeLink } from '../game/ShowMeLink'
import { countTry, showMeView } from '../game/showMe'
import { unlockedCommands } from '../game/progress'
import { TerminalWithMap } from '../game/TerminalWithMap'
import { useShellSession, type TerminalLine } from '../game/useShellSession'
import { loadWeakSpots, mistakeCommand, practiceCleared, recordMistake, weakestCommands } from '../game/weakSpots'
import { createShellState, explainMistake, runCommand, shortenPath, type ShellState } from '../shell'
import { useActivity } from '../pwa/activity'
import styles from './PracticePage.module.css'

/** XP for clearing a whole practice round. */
export const PRACTICE_XP = 10

const WELCOME = 'Practice terminal. Nothing here affects your quest.'

/** The task's starting terminal, after any commands Pip "already ran". */
function startFor(task: PracticeTask, commands: string[], welcome: string): { state: ShellState; lines: TerminalLine[] } {
  let state = createShellState({ seedFs: task.seedFs(), cwd: task.startDir })
  for (const line of task.preRun ?? []) state = runCommand(state, line, { commands }).state
  return { state, lines: [{ id: 1, text: welcome, tone: 'info' }] }
}

type TaskRunnerProps = {
  task: PracticeTask
  commands: string[]
  /** Called once, when the task is cleared. `answerShown`: the player had pressed "Show me". */
  onCleared: (how: { answerShown: boolean }) => void
  /**
   * Count mistakes here as weak spots, and a cleared task as one mistake
   * fewer. On for the weak spots round, off for spaced review.
   */
  weakSpots?: boolean
  /** The first line in the terminal. */
  welcome?: string
  /** Pip's line once the task is cleared. */
  doneLine?: string
}

/** One practice task: a fresh terminal, one objective, Pip's hint. */
export function TaskRunner({
  task,
  commands,
  onCleared,
  weakSpots = true,
  welcome = WELCOME,
  doneLine = 'Got it! That one is getting easier.',
}: TaskRunnerProps) {
  const sessionOpts = useMemo(
    () => ({ commands, resume: startFor(task, commands, welcome) }),
    [task, commands, welcome],
  )
  const session = useShellSession(sessionOpts)
  const [done, setDone] = useState(false)
  const [mistake, setMistake] = useState<string | null>(null)
  const [showAnswer, setShowAnswer] = useState(false)
  // Failed tries on this task: "Show me" is offered after a few.
  const [tries, setTries] = useState(0)

  function handleSubmit(input: string) {
    if (done) return
    const { result, before } = session.submit(input)
    const explanation = explainMistake(input, result, before, { unlocked: commands })
    setMistake(explanation)
    if (weakSpots) {
      const weak = mistakeCommand(input, result, explanation !== null, commands)
      if (weak) recordMistake(weak)
    }
    const cleared = task.check(result.state, result)
    setTries((n) => countTry(n, input, cleared))
    if (cleared) {
      setDone(true)
      if (weakSpots) practiceCleared(task.command)
      onCleared({ answerShown: showAnswer })
    }
  }

  const title = `${session.state.user}@${session.state.host}: ${shortenPath(session.state.cwd, session.state.home)}`
  const pipLine = done ? doneLine : (mistake ?? task.hint)

  return (
    <div className={styles.task}>
      <div className={styles.goal}>
        <h2 className={styles.goalTitle}>Task</h2>
        <p className={done ? `${styles.goalText} ${styles.goalDone}` : styles.goalText}>
          {done ? <Icon name="check" size={24} label="Done:" /> : null}
          <span>{task.label}</span>
        </p>
      </div>
      <TerminalWithMap
        lines={session.lines}
        prompt={session.prompt}
        title={title}
        state={session.state}
        onSubmit={handleSubmit}
        commands={commands}
        onPrint={session.print}
        onClearScreen={session.clearScreen}
      />
      <div className={styles.pipRow}>
        <Pip size={64} mood={done ? 'cheer' : 'happy'} className="pip-bob" />
        <div className={styles.bubble}>
          <div className={styles.bubbleText}>
            <span className={styles.label}>Pip says</span>
            <span className={styles.body} aria-live="polite">
              {pipLine}
            </span>
            <ShowMeLink
              view={done ? { kind: 'hidden' } : showMeView(task, tries, showAnswer)}
              onAsk={() => setShowAnswer(true)}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

/** Nothing to do right now: Pip says so, and the one action is the way back. */
export function EmptyRound({ children }: { children: ReactNode }) {
  return (
    <>
      <div className={styles.pipRow}>
        <Pip size={64} className="pip-bob" />
        <SpeechBubble label="Pip says">{children}</SpeechBubble>
      </div>
      <div className={styles.buttons}>
        <PixelButton to="/map">Back to map</PixelButton>
      </div>
    </>
  )
}

/** The round is finished: a quiet panel under a green bar, with the way back to the map. */
export function RoundClear({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.clear} role="status">
      <div className={styles.clearWords}>
        <p className={styles.clearTitle}>
          <Icon name="star" size={36} />
          {title}
        </p>
        <p className={styles.clearText}>{children}</p>
      </div>
      <PixelButton to="/map">Back to map</PixelButton>
    </div>
  )
}

export function PracticePage() {
  const { progress, addBonusXp } = useProgress()
  // The commands and the round are chosen once, when the page opens.
  const [commands] = useState(() => unlockedCommands(progress))
  const [tasks] = useState<PracticeTask[]>(() => {
    const eligible = commands.filter((c) => PRACTISABLE.includes(c))
    return pickPracticeTasks(weakestCommands(loadWeakSpots(), eligible), eligible)
  })
  const [index, setIndex] = useState(0)
  const clearedRef = useRef(0)
  const [cleared, setCleared] = useState(0)

  const roundDone = tasks.length > 0 && cleared >= tasks.length
  useActivity('practice', tasks.length > 0 && !roundDone)

  function onCleared() {
    clearedRef.current += 1
    setCleared(clearedRef.current)
    if (clearedRef.current === tasks.length) addBonusXp(PRACTICE_XP)
  }

  if (tasks.length === 0) {
    return (
      <Page>
        <PageHead title="Weak spots" />
        <EmptyRound>No weak spots to practice right now. Keep exploring, Pip is proud of you.</EmptyRound>
      </Page>
    )
  }

  const task = tasks[index]
  const taskDone = cleared > index

  return (
    <Page>
      <PageHead
        title="Practice your weak spots"
        line={`Quick tasks for the commands that tripped you up. No XP lost for mistakes, and ${PRACTICE_XP} XP for finishing the round.`}
        aside={roundDone ? null : <Link to="/map" className={styles.plainLink}>Back to map</Link>}
      />

      {roundDone ? (
        <RoundClear title={`Round clear! +${PRACTICE_XP} XP`}>
          Those commands should feel a little more familiar now.
        </RoundClear>
      ) : null}

      <StepTrail
        total={tasks.length}
        current={roundDone ? -1 : index}
        done={tasks.map((_, i) => i < cleared)}
        label={`Task ${Math.min(index + 1, tasks.length)} of ${tasks.length}`}
      />

      <TaskRunner key={task.id} task={task} commands={commands} onCleared={onCleared} />

      {taskDone && index < tasks.length - 1 ? (
        <div className={styles.buttons}>
          <PixelButton onClick={() => setIndex((i) => i + 1)}>Next task</PixelButton>
        </div>
      ) : null}
    </Page>
  )
}
