import { useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { Page } from '../components/Page'
import { Panel } from '../components/Panel'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { QuestList } from '../components/QuestList'
import { QuizCard } from '../components/QuizCard'
import { SpeechBubble } from '../components/SpeechBubble'
import { getLevelsByWorld } from '../content/levels'
import {
  getSkipTest,
  SKIP_MAX_MISSED,
  SKIP_TASK_COMMANDS,
  type SkipQuestion,
  type SkipTask,
  type SkipTest,
} from '../content/skipTests'
import { getWorld } from '../content/worlds'
import { useProgress } from '../game/ProgressContext'
import { worldStatus } from '../game/progress'
import { skipItems, skipResult } from '../game/skipAhead'
import { TerminalWithMap } from '../game/TerminalWithMap'
import { useShellSession } from '../game/useShellSession'
import { createShellState, runCommand, shortenPath } from '../shell'
import styles from './SkipPage.module.css'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

type ItemProps<T> = {
  item: T
  /** Called once, when the item is answered: true when it was right. */
  onAnswered: (right: boolean) => void
}

/** One quiz question. The first choice counts. */
function QuestionItem({ item, onAnswered }: ItemProps<SkipQuestion>) {
  const [selected, setSelected] = useState<number | null>(null)
  return (
    <QuizCard
      question={item}
      selected={selected}
      locked={selected !== null}
      onSelect={(choice) => {
        if (selected !== null) return
        setSelected(choice)
        onAnswered(choice === item.correct)
      }}
    />
  )
}

/** One terminal task: a fresh terminal, no hints, and only a few commands to do it in. */
function TaskItem({ item, commands, onAnswered }: ItemProps<SkipTask> & { commands: string[] }) {
  const { task } = item
  const sessionOpts = useMemo(() => {
    let state = createShellState({ seedFs: task.seedFs(), cwd: task.startDir })
    for (const line of task.preRun ?? []) state = runCommand(state, line, { commands }).state
    return {
      commands,
      resume: { state, lines: [{ id: 1, text: 'Skip-ahead test. No hints here.', tone: 'info' as const }] },
    }
  }, [task, commands])
  const session = useShellSession(sessionOpts)
  const [left, setLeft] = useState(SKIP_TASK_COMMANDS)
  const [outcome, setOutcome] = useState<boolean | null>(null)

  function finish(right: boolean) {
    setOutcome(right)
    onAnswered(right)
  }

  function handleSubmit(input: string) {
    if (outcome !== null || !input.trim()) return
    const { result } = session.submit(input)
    if (task.check(result.state, result)) finish(true)
    else if (left <= 1) finish(false)
    setLeft((n) => n - 1)
  }

  const title = `${session.state.user}@${session.state.host}: ${shortenPath(session.state.cwd, session.state.home)}`
  const status =
    outcome === true
      ? 'Done. That is the one.'
      : outcome === false
        ? 'That one is marked as missed. No problem, carry on.'
        : `${plural(left, 'command')} left for this task.`

  return (
    <div className={styles.task}>
      <Panel className={styles.card}>
        <h2 className={styles.cardTitle}>TASK</h2>
        <QuestList items={[{ id: task.id, label: task.label, done: outcome === true }]} activeIndex={outcome === null ? 0 : -1} />
        <p className={styles.status} role="status">
          {status}
        </p>
        {outcome === null ? (
          <div className={styles.buttons}>
            <PixelButton variant="secondary" onClick={() => finish(false)}>
              I DO NOT KNOW THIS ONE
            </PixelButton>
          </div>
        ) : null}
      </Panel>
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
    </div>
  )
}

function Runner({ test, onFinished }: { test: SkipTest; onFinished: (outcomes: boolean[]) => void }) {
  const items = useMemo(() => skipItems(test), [test])
  const [index, setIndex] = useState(0)
  const outcomes = useRef<boolean[]>([])
  const [answered, setAnswered] = useState(false)
  const item = items[index]
  const isLast = index === items.length - 1

  function onAnswered(right: boolean) {
    outcomes.current[index] = right
    setAnswered(true)
  }

  function next() {
    if (isLast) {
      onFinished([...outcomes.current])
      return
    }
    setIndex((i) => i + 1)
    setAnswered(false)
  }

  return (
    <>
      <p className={styles.meta}>
        {item.kind === 'question' ? 'QUESTION' : 'TERMINAL TASK'} {index + 1} OF {items.length}
      </p>
      {item.kind === 'question' ? (
        <Panel className={styles.card}>
          <QuestionItem key={index} item={test.questions[item.index]} onAnswered={onAnswered} />
        </Panel>
      ) : (
        <TaskItem key={index} item={test.tasks[item.index]} commands={test.commands} onAnswered={onAnswered} />
      )}
      <div className={styles.buttons}>
        <PixelButton onClick={next} disabled={!answered}>
          {isLast ? 'SEE RESULT' : 'NEXT'}
        </PixelButton>
      </div>
    </>
  )
}

/** Skip ahead: a short test that unlocks World 2 or World 3 for players who already know the earlier worlds. */
export function SkipPage() {
  const { world: param } = useParams<{ world: string }>()
  const target = Number(param)
  const test = getSkipTest(target)
  const world = getWorld(target)
  const { progress, skipTo } = useProgress()
  // Whether the world was locked when the page opened: passing the test unlocks it.
  const [wasLocked] = useState(() => worldStatus(progress, target) === 'locked')
  const [stage, setStage] = useState<'intro' | 'run' | 'result'>('intro')
  const [outcomes, setOutcomes] = useState<boolean[]>([])
  const [round, setRound] = useState(0)

  if (!test || !world) {
    return (
      <Page>
        <h1 className={styles.title}>SKIP AHEAD</h1>
        <Panel className={styles.card}>
          <p className={styles.lead}>There is no skip-ahead test for that world.</p>
          <div className={styles.buttons}>
            <PixelButton to="/map">BACK TO MAP</PixelButton>
          </div>
        </Panel>
      </Page>
    )
  }

  const worldLabel = `World ${world.num}, ${world.name}`
  const firstLevel = getLevelsByWorld(target)[0]

  if (!wasLocked) {
    return (
      <Page>
        <h1 className={styles.title}>SKIP AHEAD TO WORLD {world.num}</h1>
        <Panel className={styles.card}>
          <p className={styles.lead}>{worldLabel} is already open. No test needed.</p>
          <div className={styles.buttons}>
            <PixelButton to="/map">BACK TO MAP</PixelButton>
          </div>
        </Panel>
      </Page>
    )
  }

  const total = test.questions.length + test.tasks.length
  const skipped = target === 2 ? 'World 1' : `Worlds 1 to ${target - 1}`

  function finish(results: boolean[]) {
    setOutcomes(results)
    setStage('result')
    if (test && skipResult(test, results).passed) skipTo(target)
  }

  function again() {
    setRound((r) => r + 1)
    setOutcomes([])
    setStage('run')
  }

  const result = stage === 'result' ? skipResult(test, outcomes) : null

  return (
    <Page>
      <div className={styles.head}>
        <h1 className={styles.title}>SKIP AHEAD TO WORLD {world.num}</h1>
        <Link to="/map" className={styles.back}>
          &lt; BACK TO MAP
        </Link>
      </div>

      {stage === 'intro' ? (
        <>
          <Panel className={styles.card}>
            <p className={styles.lead}>
              Already know some Linux? Pass this short test and {worldLabel} opens straight away.
            </p>
            <ul className={styles.list}>
              <li>
                {plural(test.questions.length, 'quiz question')}
                {test.tasks.length > 0 ? ` and ${plural(test.tasks.length, 'terminal task')}` : ''} about {skipped}.
              </li>
              <li>
                You pass with {total - SKIP_MAX_MISSED} out of {total} or better.
              </li>
              {test.tasks.length > 0 ? (
                <li>Each terminal task gives you {SKIP_TASK_COMMANDS} commands, with no hints.</li>
              ) : null}
              <li>No penalty if you do not pass, and you can try as often as you like.</li>
              <li>
                Skipping gives no XP and no badges. The levels in {skipped} stay open, so you can earn those whenever
                you want.
              </li>
            </ul>
            <div className={styles.buttons}>
              <PixelButton onClick={() => setStage('run')}>START THE TEST</PixelButton>
            </div>
          </Panel>
          <div className={styles.pipRow}>
            <Pip size={72} mood="happy" />
            <SpeechBubble label="PIP SAYS">
              New to Linux? Then start at Level 1 instead. It is short, and nothing here will be a mystery after it.
            </SpeechBubble>
          </div>
        </>
      ) : null}

      {stage === 'run' ? <Runner key={round} test={test} onFinished={finish} /> : null}

      {result ? (
        <>
          <div className={result.passed ? `${styles.result} ${styles.passed}` : styles.result} role="status">
            <h2 className={styles.resultTitle}>{result.passed ? `WORLD ${world.num} UNLOCKED!` : 'NOT THIS TIME'}</h2>
            <p className={styles.resultText}>
              You got {result.right} out of {result.total}.{' '}
              {result.passed
                ? `${world.name} is open. The levels in ${skipped} stay open too, with their XP and badges waiting for you.`
                : `You need ${result.total - SKIP_MAX_MISSED} to skip ahead. Nothing is lost: have another go whenever you like.`}
            </p>
            <div className={styles.buttons}>
              {result.passed && firstLevel ? (
                <PixelButton to={`/level/${firstLevel.id}`}>GO TO WORLD {world.num}</PixelButton>
              ) : (
                <PixelButton onClick={again}>TRY AGAIN</PixelButton>
              )}
              <PixelButton to="/map" variant="secondary">
                BACK TO MAP
              </PixelButton>
            </div>
          </div>

          {result.review.length > 0 ? (
            <Panel className={styles.card}>
              <h2 className={styles.cardTitle}>TOPICS TO REVIEW</h2>
              <p className={styles.status}>These levels teach what you missed. Each one is a short lesson and a test.</p>
              <ul className={styles.review}>
                {result.review.map((level) => (
                  <li key={level.id}>
                    <Link to={`/level/${level.id}`} className={styles.reviewLink}>
                      World {level.world}, Level {level.level}: {level.title}
                    </Link>
                    <span className={styles.reviewBlurb}>{level.blurb}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </>
      ) : null}
    </Page>
  )
}
