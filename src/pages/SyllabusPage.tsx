import { Icon } from '../components/Icon'
import { Markdown } from '../components/Markdown'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { PixelButton } from '../components/PixelButton'
import { LINUX_TRACK } from '../content/tracks'
import {
  aboutMinutes,
  READING_WORDS_PER_MINUTE,
  SECONDS_PER_OBJECTIVE,
  SECONDS_PER_QUIZ_QUESTION,
  SECONDS_PER_SPOT_CASE,
  syllabus,
  TEST_KIND_TEXT,
  type SyllabusLevel,
  type SyllabusWorld,
  type TestKind,
} from '../game/syllabus'
import styles from './SyllabusPage.module.css'

const STEP_WORD: Record<TestKind, string> = {
  quiz: 'question',
  spot: 'case',
  challenge: 'objective',
  boss: 'objective',
  tasks: 'terminal step',
}

function count(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

function LevelRow({ entry }: { entry: SyllabusLevel }) {
  const { level, commands, kind, steps, minutes } = entry
  return (
    <li className={styles.level} data-level={level.id}>
      <div className={styles.levelHead}>
        <h3 className={styles.levelTitle}>
          Level {level.level}: {level.title}
        </h3>
        <span className={styles.time}>{aboutMinutes(minutes)}</span>
      </div>
      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt className={styles.label}>You learn</dt>
          <dd className={styles.value}>
            <Markdown source={level.recap.map((point) => `- ${point}`).join('\n')} />
          </dd>
        </div>
        <div className={styles.fact}>
          <dt className={styles.label}>Commands taught</dt>
          <dd className={styles.value}>
            {commands.length > 0 ? (
              <ul className={styles.commands}>
                {commands.map((command) => (
                  <li key={command}>
                    <code className={styles.code}>{command}</code>
                  </li>
                ))}
              </ul>
            ) : (
              <span className={styles.none}>No new commands</span>
            )}
          </dd>
        </div>
        <div className={styles.fact}>
          <dt className={styles.label}>Test</dt>
          <dd className={styles.value}>
            {TEST_KIND_TEXT[kind]}, {count(steps, STEP_WORD[kind])}
          </dd>
        </div>
      </dl>
    </li>
  )
}

function WorldSection({ entry }: { entry: SyllabusWorld }) {
  const { world, levels, minutes } = entry
  const open = levels.length > 0
  return (
    <section
      className={styles.world}
      style={{ borderTopColor: world.color }}
      aria-labelledby={`syllabus-world-${world.num}`}
      data-open={open}
    >
      <div className={styles.worldHead}>
        <Icon name={world.icon} size={36} />
        <h2 id={`syllabus-world-${world.num}`} className={styles.worldTitle}>
          World {world.num}: {world.name}
        </h2>
        <span className={styles.worldMeta}>
          {open ? `${count(levels.length, 'level')}. ${aboutMinutes(minutes)}` : 'Coming later'}
        </span>
      </div>
      {open ? (
        <>
          <p className={styles.topic}>{world.topic}</p>
          <ol className={styles.list}>
            {levels.map((level) => (
              <LevelRow key={level.level.id} entry={level} />
            ))}
          </ol>
        </>
      ) : null}
    </section>
  )
}

/** Syllabus: every world and level of the course, read-only and the same for everyone. */
export function SyllabusPage() {
  const { worlds, levelCount, minutes } = syllabus()
  const open = worlds.filter((w) => w.levels.length > 0).length

  return (
    <Page>
      <PageHead
        title="Syllabus"
        line={`Every world and level of the ${LINUX_TRACK.name} course: what you learn, the commands it teaches and about how long it takes.`}
      />

      <section className={styles.summary} aria-labelledby="syllabus-time">
        <p className={styles.total}>
          {count(levelCount, 'level')} in {count(open, 'world')} today. {aboutMinutes(minutes)} in all.
        </p>
        <h2 id="syllabus-time" className={styles.summaryTitle}>
          How the time is estimated
        </h2>
        <p className={styles.text}>
          Every time on this page is an estimate, not a measurement. One formula is used for every level: the words in
          its lesson pages, read at {READING_WORDS_PER_MINUTE} words a minute, plus {SECONDS_PER_QUIZ_QUESTION} seconds
          for each quiz question, {SECONDS_PER_SPOT_CASE} seconds for each spot the mistake case and{' '}
          {SECONDS_PER_OBJECTIVE} seconds for each terminal objective (in a level made of tasks, every step typed or
          answered in its terminals), and one minute for a knowledge break (the short
          comic in some levels), rounded up to a whole minute. A world's time is
          its levels added up.
        </p>
        <p className={styles.text}>
          These speeds are assumptions. Nobody was timed, so you may well be faster or slower.
        </p>
      </section>

      {worlds.map((entry) => (
        <WorldSection key={entry.world.num} entry={entry} />
      ))}

      <div className={styles.buttons}>
        <PixelButton to="/map" variant="secondary">
          Go to the map
        </PixelButton>
      </div>
    </Page>
  )
}
