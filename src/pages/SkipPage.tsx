import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { QuizCard } from '../components/QuizCard'
import { SpeechBubble } from '../components/SpeechBubble'
import { StepTrail } from '../components/StepTrail'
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
import { useActivity } from '../pwa/activity'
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
      <div className={styles.goal}>
        <h2 className={styles.goalTitle}>Task</h2>
        <p className={outcome === true ? `${styles.goalText} ${styles.goalDone}` : styles.goalText}>
          {outcome === true ? <Icon name="check" size={24} /> : null}
          <span>{task.label}</span>
        </p>
        <div className={styles.goalFoot}>
          <p className={styles.status} role="status">
            {status}
          </p>
          {outcome === null ? (
            <PixelButton variant="secondary" onClick={() => finish(false)}>
              I do not know this one
            </PixelButton>
          ) : null}
        </div>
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
    </div>
  )
}

type RunnerProps = {
  test: SkipTest
  /** The colour of the world being skipped to, for the step counter. */
  colour: string
  onFinished: (outcomes: boolean[]) => void
}

function Runner({ test, colour, onFinished }: RunnerProps) {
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
      <StepTrail
        total={items.length}
        current={index}
        label={`${item.kind === 'question' ? 'Question' : 'Terminal task'} ${index + 1} of ${items.length}`}
        colour={colour}
      />
      {item.kind === 'question' ? (
        <div className={styles.question}>
          <QuestionItem key={index} item={test.questions[item.index]} onAnswered={onAnswered} />
        </div>
      ) : (
        <TaskItem key={index} item={test.tasks[item.index]} commands={test.commands} onAnswered={onAnswered} />
      )}
      <div className={styles.buttons}>
        <PixelButton onClick={next} disabled={!answered}>
          {isLast ? 'See result' : 'Next'}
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
  useActivity('skip', stage === 'run')
  const [outcomes, setOutcomes] = useState<boolean[]>([])
  const [round, setRound] = useState(0)

  if (!test || !world) {
    return (
      <Page>
        <PageHead title="Skip ahead" line="There is no skip-ahead test for that world." />
        <div className={styles.buttons}>
          <PixelButton to="/map">Back to map</PixelButton>
        </div>
      </Page>
    )
  }

  const worldLabel = `World ${world.num}, ${world.name}`
  const firstLevel = getLevelsByWorld(target)[0]
  const worldIcon = <Icon name={world.icon} size={48} className={styles.worldIcon} />
  // The world's colour, as the bar on top of the panels.
  const bar = { '--world': world.color } as CSSProperties

  if (!wasLocked) {
    return (
      <Page>
        <PageHead
          title={`Skip ahead to World ${world.num}`}
          icon={worldIcon}
          line={`${worldLabel} is already open. No test needed.`}
        />
        <div className={styles.buttons}>
          <PixelButton to="/map">Back to map</PixelButton>
        </div>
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
      <PageHead
        title={`Skip ahead to World ${world.num}`}
        icon={worldIcon}
        line={stage === 'intro' ? `Already know some Linux? Pass this short test and ${worldLabel} opens straight away.` : undefined}
        aside={stage === 'result' ? null : <Link to="/map" className={styles.plainLink}>Back to map</Link>}
      />

      {stage === 'intro' ? (
        <>
          <section className={styles.panel} style={bar} aria-labelledby="skip-how">
            <h2 id="skip-how" className={styles.panelTitle}>
              How the test works
            </h2>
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
              <PixelButton onClick={() => setStage('run')}>Start the test</PixelButton>
            </div>
          </section>
          <div className={styles.pipRow}>
            <Pip size={64} mood="happy" className="pip-bob" />
            <SpeechBubble label="Pip says">
              New to Linux? Then start at Level 1 instead. It is short, and nothing here will be a mystery after it.
            </SpeechBubble>
          </div>
        </>
      ) : null}

      {stage === 'run' ? <Runner key={round} test={test} colour={world.color} onFinished={finish} /> : null}

      {result ? (
        <>
          <div
            className={`${styles.panel} ${result.passed ? styles.passed : styles.missed}`}
            role="status"
          >
            <h2 className={styles.resultTitle}>
              {result.passed ? <Icon name="star" size={36} /> : null}
              {result.passed ? `World ${world.num} unlocked!` : 'Not this time'}
            </h2>
            <p className={styles.resultText}>
              You got {result.right} out of {result.total}.{' '}
              {result.passed
                ? `${world.name} is open. The levels in ${skipped} stay open too, with their XP and badges waiting for you.`
                : `You need ${result.total - SKIP_MAX_MISSED} to skip ahead. Nothing is lost: have another go whenever you like.`}
            </p>
            <div className={styles.buttons}>
              {result.passed && firstLevel ? (
                <PixelButton to={`/level/${firstLevel.id}`}>Go to World {world.num}</PixelButton>
              ) : (
                <PixelButton onClick={again}>Try again</PixelButton>
              )}
              <Link to="/map" className={styles.plainLink}>
                Back to map
              </Link>
            </div>
          </div>

          {result.review.length > 0 ? (
            <section className={styles.topics} aria-labelledby="skip-topics">
              <h2 id="skip-topics" className={styles.topicsTitle}>
                Topics to review
              </h2>
              <p className={styles.status}>These levels teach what you missed. Each one is a short lesson and a test.</p>
              <ul className={styles.review}>
                {result.review.map((level) => {
                  const from = getWorld(level.world)
                  return (
                    <li key={level.id} style={{ '--world': from?.color ?? 'var(--slate)' } as CSSProperties}>
                      {from ? <Icon name={from.icon} size={36} /> : null}
                      <span className={styles.reviewWords}>
                        <Link to={`/level/${level.id}`} className={styles.reviewLink}>
                          World {level.world}, Level {level.level}: {level.title}
                        </Link>
                        <span className={styles.reviewBlurb}>{level.blurb}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}
    </Page>
  )
}
