import { useId, useMemo, useRef, useState } from 'react'

import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { PixelButton } from '../components/PixelButton'
import { EXAMPLE_CHALLENGE, EXAMPLE_QUIZ } from '../content/builderExamples'
import { LEVELS } from '../content/levels'
import { WORLDS } from '../content/worlds'
import {
  buildLevelFile,
  buildTestFile,
  checkDraft,
  emptyDraft,
  leftToDo,
  namesFor,
  type LevelDraft,
} from '../game/levelBuilder'
import { BuiltFile } from './builder/BuiltFile'
import { ChallengeFields } from './builder/ChallengeFields'
import { Field, TextList } from './builder/Field'
import { QuizFields } from './builder/QuizFields'
import { useActivity } from '../pwa/activity'
import styles from './BuilderPage.module.css'

const TAKEN_IDS = LEVELS.map((level) => level.id)
const FOLDER = 'src/content/levels/'

/** The level builder: fill in a level, get a level file and a test file to paste into the project. */
export function BuilderPage() {
  const [draft, setDraft] = useState<LevelDraft>(emptyDraft)
  const [built, setBuilt] = useState(false)
  // Unsaved input is in progress: a new version of the site waits for it.
  const [blank] = useState(() => JSON.stringify(emptyDraft()))
  useActivity('builder', JSON.stringify(draft) !== blank)
  const filesHeading = useRef<HTMLHeadingElement>(null)
  const id = useId()

  const set = (patch: Partial<LevelDraft>) => setDraft((old) => ({ ...old, ...patch }))
  const load = (next: LevelDraft) => {
    setDraft(structuredClone(next))
    setBuilt(false)
  }

  const problems = useMemo(() => checkDraft(draft, { takenIds: TAKEN_IDS, worlds: WORLDS.length }), [draft])
  const notes = leftToDo(draft)
  const names = namesFor(draft.id)

  const build = () => {
    setBuilt(true)
    // Wait for the files to be on the page, then take the reader to them.
    window.setTimeout(() => {
      filesHeading.current?.focus()
      filesHeading.current?.scrollIntoView?.({ block: 'start' })
    }, 0)
  }

  return (
    <Page>
      <PageHead
        title="Level builder"
        line="For contributors: fill in a level and get a level file and a test file to paste into the project. Nothing you type here is saved or sent anywhere."
      />

      <section className={styles.section} aria-labelledby={`${id}-about`}>
        <h2 id={`${id}-about`} className={styles.heading}>
          What it does, and what it cannot do
        </h2>
        <ul className={styles.plain}>
          <li>It writes a quiz level, or a terminal challenge with simple objectives, in the project&apos;s own format.</li>
          <li>
            It checks the content rules it can check: no em dashes, 5 or 10 quiz questions, 2 to 4 lesson pages and
            recap points, and for a challenge it plays your answers in Pip&apos;s terminal.
          </li>
          <li>
            It cannot tell whether a Linux fact is true or whether the text is your own. Both are rules, and both are
            up to you.
          </li>
          <li>
            It cannot write spot the mistake levels, boss levels, missions that can fail or predict questions. Those
            are written by hand.
          </li>
          <li>
            An objective is checked with one of six ready-made checks. For anything else the file gets a line marked
            TODO for you to finish.
          </li>
          <li>
            Starting files hold one line of text each, belong to pip and have the usual permissions. Change the file
            by hand for more.
          </li>
          <li>Leaving or reloading this page empties the form, so copy your files first.</li>
        </ul>
        <div className={styles.actions}>
          <PixelButton variant="secondary" onClick={() => load(EXAMPLE_QUIZ)}>
            Load the example quiz
          </PixelButton>
          <PixelButton variant="secondary" onClick={() => load(EXAMPLE_CHALLENGE)}>
            Load the example challenge
          </PixelButton>
          <PixelButton variant="secondary" onClick={() => load(emptyDraft())}>
            Start again
          </PixelButton>
        </div>
      </section>

      <form className={styles.form} onSubmit={(e) => e.preventDefault()} aria-label="Level builder form">
        <section className={styles.section} aria-labelledby={`${id}-level`}>
          <h2 id={`${id}-level`} className={styles.heading}>
            The level
          </h2>
          <div className={styles.stack}>
            <Field label="Title" value={draft.title} onChange={(title) => set({ title })} placeholder="Dig a Folder" />
            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor={`${id}-world`} className={styles.label}>
                  World
                </label>
                <select
                  id={`${id}-world`}
                  className={styles.input}
                  value={draft.world}
                  onChange={(e) => set({ world: e.target.value })}
                >
                  <option value="">Choose a world</option>
                  {WORLDS.map((world) => (
                    <option key={world.num} value={String(world.num)}>
                      {world.num}. {world.name}
                    </option>
                  ))}
                </select>
              </div>
              <Field label="Level number" value={draft.level} short onChange={(level) => set({ level })} placeholder="4" />
              <Field label="XP" value={draft.xp} short onChange={(xp) => set({ xp })} placeholder="50" />
            </div>
            <Field
              label="Id"
              value={draft.id}
              mono
              onChange={(value) => set({ id: value })}
              placeholder="w2-l4-dig-a-folder"
              hint="w and the world, l and the level number, then the name in small letters with hyphens. An id never changes once the level is released."
            />
            <Field
              label="Blurb"
              value={draft.blurb}
              onChange={(blurb) => set({ blurb })}
              hint="One line for the map."
            />
          </div>
        </section>

        <section className={styles.section} aria-labelledby={`${id}-lesson`}>
          <h2 id={`${id}-lesson`} className={styles.heading}>
            Lesson pages
          </h2>
          <p className={styles.note}>
            2 to 4 short pages, one idea per page. Markdown: **bold** for a new word, `backticks` for commands, and
            lines that start with a hyphen for a list.
          </p>
          <TextList
            name="Lesson page"
            items={draft.lessonPages}
            onChange={(lessonPages) => set({ lessonPages })}
            max={4}
            rows={4}
            addLabel="Add a lesson page"
          />
        </section>

        <section className={styles.section} aria-labelledby={`${id}-recap`}>
          <h2 id={`${id}-recap`} className={styles.heading}>
            Recap points
          </h2>
          <p className={styles.note}>
            2 to 4 short points for the You learned card. Each is one sentence that ends with a full stop, written
            again in other words, not copied from a lesson page.
          </p>
          <TextList
            name="Recap point"
            items={draft.recap}
            onChange={(recap) => set({ recap })}
            max={4}
            rows={2}
            addLabel="Add a recap point"
          />
        </section>

        <section className={styles.section} aria-labelledby={`${id}-test`}>
          <h2 id={`${id}-test`} className={styles.heading}>
            The test
          </h2>
          <fieldset className={styles.kinds}>
            <legend className={styles.label}>Kind of test</legend>
            <label className={styles.tick}>
              <input type="radio" name={`${id}-kind`} checked={draft.kind === 'quiz'} onChange={() => set({ kind: 'quiz' })} />
              <span>Quiz</span>
            </label>
            <label className={styles.tick}>
              <input
                type="radio"
                name={`${id}-kind`}
                checked={draft.kind === 'challenge'}
                onChange={() => set({ kind: 'challenge' })}
              />
              <span>Terminal challenge</span>
            </label>
          </fieldset>
          {draft.kind === 'quiz' ? (
            <QuizFields questions={draft.questions} onChange={(questions) => set({ questions })} />
          ) : (
            <ChallengeFields draft={draft} onChange={set} />
          )}
        </section>
      </form>

      <section className={styles.section} aria-labelledby={`${id}-problems`}>
        <h2 id={`${id}-problems`} className={styles.heading}>
          Problems to fix
        </h2>
        {problems.length === 0 ? (
          <p className={styles.good}>No problems found. The checks on this page are all happy.</p>
        ) : (
          <>
            <p className={styles.note}>
              {problems.length === 1 ? '1 problem' : `${problems.length} problems`}. The list follows what you type.
            </p>
            <ul className={styles.problems}>
              {problems.map((problem, i) => (
                <li key={`${i}-${problem}`}>{problem}</li>
              ))}
            </ul>
          </>
        )}
        <div className={styles.actions}>
          <PixelButton onClick={build}>Build the files</PixelButton>
        </div>
      </section>

      {built ? (
        <section className={styles.section} aria-labelledby={`${id}-files`}>
          <h2 id={`${id}-files`} className={styles.heading} tabIndex={-1} ref={filesHeading}>
            Your files
          </h2>
          {problems.length > 0 ? (
            <p className={styles.warning}>
              There {problems.length === 1 ? 'is still 1 problem' : `are still ${problems.length} problems`} to fix.
              These files are not ready for a pull request yet.
            </p>
          ) : null}
          {notes.length > 0 ? (
            <ul className={styles.problems} aria-label="Left for you to do by hand">
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
          <BuiltFile
            name="Level file"
            path={FOLDER + (names?.levelFile ?? 'your-level.ts')}
            text={buildLevelFile(draft)}
          />
          <BuiltFile
            name="Test file"
            path={FOLDER + (names?.testFile ?? 'your-level.test.ts')}
            text={buildTestFile(draft)}
          />
          <h3 className={styles.subheading}>After you paste them</h3>
          <ol className={styles.plain}>
            <li>
              Save both files in <code className={styles.path}>{FOLDER}</code>.
            </li>
            <li>
              Add the level to the <code className={styles.path}>LEVELS</code> list in{' '}
              <code className={styles.path}>{FOLDER}index.ts</code>, and check{' '}
              <code className={styles.path}>levelCount</code> for its world in{' '}
              <code className={styles.path}>src/content/worlds.ts</code>.
            </li>
            <li>
              If the level is the first to use a command, add at least 2 practice tasks for that command in{' '}
              <code className={styles.path}>src/content/practice.ts</code>.
            </li>
            <li>
              Run <code className={styles.path}>npm run test</code> and{' '}
              <code className={styles.path}>npm run build</code>. Some tests count the levels of a world and need the
              new number.
            </li>
          </ol>
        </section>
      ) : null}
    </Page>
  )
}
