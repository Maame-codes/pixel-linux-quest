import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'

import { Markdown } from '../components/Markdown'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { PixelButton } from '../components/PixelButton'
import { WorldTag } from '../components/WorldTag'
import {
  bootKey,
  bootPrinted,
  embedFacts,
  embedSnippet,
  EMBED_COMMANDS,
  lessonFacts,
  LICENCE_NOTE,
  matchKey,
  matchMeanings,
  releasedWorlds,
  SAVE_CODE_NOTES,
  SAVE_CODE_STEPS,
  WORKSHEET,
  WORKSHEET_CREDIT,
  WORKSHEET_WORLD,
} from '../content/teachers'
import { EMBED_PATH } from '../game/embed'
import { REPO_URL } from '../site'
import styles from './TeachersPage.module.css'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** Section 1: the facts a teacher needs before a lesson, and the worlds that are open. */
function InALesson() {
  return (
    <section className={`${styles.panel} no-print`} aria-labelledby="teach-lesson">
      <h2 id="teach-lesson" className={styles.title}>
        Using the site in a lesson
      </h2>
      <div className={styles.list}>
        {lessonFacts().map((fact) => (
          <div key={fact.id} className={styles.row}>
            <h3 className={styles.rowTitle}>{fact.title}</h3>
            <div className={styles.rowBody}>
              <Markdown source={fact.body} />
              {fact.id === 'content' ? (
                <ul className={styles.worlds}>
                  {releasedWorlds().map((w) => (
                    <li key={w.world} className={styles.world}>
                      <WorldTag world={w.world} />
                      <span className={styles.count}>{w.levels} levels</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Section 2: the iframe snippet with Copy, and how to choose the task. */
function EmbedHowTo() {
  const id = useId()
  const snippet = embedSnippet()
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!status) return
    const t = window.setTimeout(() => setStatus(''), 4000)
    return () => window.clearTimeout(t)
  }, [status])

  const onCopy = async () => {
    setStatus((await copyText(snippet)) ? 'Copied.' : 'Could not copy. Select the text in the box and copy it yourself.')
  }

  return (
    <section className={`${styles.panel} no-print`} aria-labelledby="teach-embed">
      <h2 id="teach-embed" className={styles.title}>
        Put a mini terminal in your class page
      </h2>
      <div className={styles.block}>
        <label htmlFor={id} className={styles.label}>
          Paste this into a page that accepts HTML:
        </label>
        <textarea
          id={id}
          className={styles.code}
          readOnly
          wrap="off"
          rows={snippet.split('\n').length}
          spellCheck={false}
          value={snippet}
        />
        <div className={styles.copyRow}>
          <PixelButton variant="secondary" onClick={() => void onCopy()}>
            Copy the snippet
          </PixelButton>
          <a className={styles.link} href={EMBED_PATH} target="_blank" rel="noopener noreferrer">
            See the mini terminal
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <p className={styles.status} role="status">
            {status}
          </p>
        </div>
      </div>
      <ul className={styles.points}>
        {embedFacts().map((fact) => (
          <li key={fact}>
            <Markdown source={fact} />
          </li>
        ))}
      </ul>
      <div className={styles.block}>
        <h3 id="teach-commands" className={styles.rowTitle}>
          Commands you can choose
        </h3>
        <ul className={styles.commands} aria-labelledby="teach-commands">
          {EMBED_COMMANDS.map((command) => (
            <li key={command} className={styles.command}>
              {command}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Section 3: moving progress with a save code, step by step. */
function SaveCodes() {
  return (
    <section className={`${styles.panel} no-print`} aria-labelledby="teach-save">
      <h2 id="teach-save" className={styles.title}>
        Moving progress with a save code
      </h2>
      <div className={styles.list}>
        {SAVE_CODE_STEPS.map((part) => (
          <div key={part.title} className={styles.row}>
            <h3 className={styles.rowTitle}>{part.title}</h3>
            <ol className={styles.steps}>
              {part.steps.map((step) => (
                <li key={step}>
                  <Markdown source={step} />
                </li>
              ))}
            </ol>
          </div>
        ))}
        <div className={styles.row}>
          <h3 className={styles.rowTitle}>Good to know</h3>
          <ul className={styles.points}>
            {SAVE_CODE_NOTES.map((note) => (
              <li key={note}>
                <Markdown source={note} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/** Lines to write on. Decoration only. */
function WriteLines({ count }: { count: number }) {
  return (
    <span className={styles.lines} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={styles.writeLine} />
      ))}
    </span>
  )
}

function Credit() {
  return <p className={styles.credit}>{WORKSHEET_CREDIT}</p>
}

/** The sheet the students get: one printed page. */
function StudentSheet() {
  const { short, match, families, boot } = WORKSHEET
  return (
    <div className={styles.paper} data-sheet="student">
      <h3 className={styles.sheetTitle}>
        World {WORKSHEET_WORLD}: {WORKSHEET.title}
      </h3>
      <p className={styles.nameRow}>
        <span className={styles.nameField}>
          Name <span className={styles.blank} aria-hidden="true" />
        </span>
        <span className={styles.dateField}>
          Date <span className={styles.blank} aria-hidden="true" />
        </span>
      </p>
      <p className={styles.sheetText}>{WORKSHEET.intro}</p>

      <h4 className={styles.part}>{short.title}</h4>
      <ol className={styles.questions}>
        {short.questions.map((q) => (
          <li key={q.prompt}>
            {q.prompt}
            <WriteLines count={q.lines} />
          </li>
        ))}
      </ol>

      <div className={styles.keep}>
        <h4 className={styles.part}>{match.title}</h4>
        <p className={styles.sheetText}>{match.line}</p>
        <div className={styles.matchGrid}>
          <ul className={styles.plain}>
            {match.pairs.map((pair) => (
              <li key={pair.term} className={styles.fill}>
                <span className={styles.box} aria-hidden="true" />
                {pair.term}
              </li>
            ))}
          </ul>
          <ul className={styles.plain}>
            {matchMeanings().map((m) => (
              <li key={m.letter} className={styles.meaning}>
                <strong>{m.letter}.</strong> {m.meaning}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.keep}>
        <h4 className={styles.part}>{families.title}</h4>
        <p className={styles.sheetText}>{families.line}</p>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Family</th>
              <th scope="col">Package manager</th>
              <th scope="col">One distribution</th>
            </tr>
          </thead>
          <tbody>
            {families.rows.map((row) => (
              <tr key={row.family}>
                <th scope="row">{row.family}</th>
                <td />
                <td />
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.keep}>
        <h4 className={styles.part}>{boot.title}</h4>
        <p className={styles.sheetText}>{boot.line}</p>
        <ul className={`${styles.plain} ${styles.bootRow}`}>
          {bootPrinted().map((step) => (
            <li key={step} className={styles.fill}>
              <span className={styles.box} aria-hidden="true" />
              {step}
            </li>
          ))}
        </ul>
      </div>
      <Credit />
    </div>
  )
}

/** The answer key: its own printed page. */
function AnswerKey() {
  const { short, match, families, boot, key } = WORKSHEET
  return (
    <div className={`${styles.paper} ${styles.key}`} data-sheet="key">
      <h3 className={styles.sheetTitle}>
        World {WORKSHEET_WORLD}: {key.title}
      </h3>
      <p className={styles.sheetText}>{key.line}</p>

      <h4 className={styles.part}>{short.title}</h4>
      <ol className={styles.questions}>
        {short.questions.map((q) => (
          <li key={q.prompt}>{q.answer}</li>
        ))}
      </ol>

      <h4 className={styles.part}>{match.title}</h4>
      <ul className={`${styles.plain} ${styles.keyRow}`}>
        {matchKey().map((pair) => (
          <li key={pair.term}>
            {pair.term}: <strong>{pair.letter}</strong>
          </li>
        ))}
      </ul>

      <h4 className={styles.part}>{families.title}</h4>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Family</th>
            <th scope="col">Package manager</th>
            <th scope="col">Any one of</th>
          </tr>
        </thead>
        <tbody>
          {families.rows.map((row) => (
            <tr key={row.family}>
              <th scope="row">{row.family}</th>
              <td>{row.manager}</td>
              <td>{row.distros.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h4 className={styles.part}>{boot.title}</h4>
      <ul className={`${styles.plain} ${styles.keyRow}`}>
        {bootKey().map((item) => (
          <li key={item.step}>
            {item.step}: <strong>{item.number}</strong>
          </li>
        ))}
      </ul>
      <p className={styles.sheetText}>In order: {boot.order.join(', ')}.</p>
      <Credit />
    </div>
  )
}

/** Section 4: the World 1 worksheet. This is the only part of the page that prints. */
function Worksheet() {
  return (
    <section className={`${styles.panel} ${styles.sheetPanel}`} aria-labelledby="teach-sheet">
      <div className={`${styles.sheetHead} no-print`}>
        <div className={styles.sheetWords}>
          <h2 id="teach-sheet" className={styles.title}>
            A worksheet to print
          </h2>
          <WorldTag world={WORKSHEET_WORLD} className={styles.tag} />
        </div>
        <PixelButton onClick={() => window.print()}>Print the worksheet</PixelButton>
      </div>
      <div className={`${styles.note} no-print`}>
        <p>
          Two pages, black on white: the student sheet, then the answer key for you. Only the worksheet prints, not
          the rest of this page.
        </p>
        <p>
          {LICENCE_NOTE}{' '}
          <a href={`${REPO_URL}/blob/main/LICENSE-CONTENT`} target="_blank" rel="noopener noreferrer">
            Read the content licence
            <span className="sr-only"> (opens GitHub in a new tab)</span>
          </a>
        </p>
      </div>
      <div className={styles.sheet}>
        <StudentSheet />
        <AnswerKey />
      </div>
    </section>
  )
}

/** For teachers: the site in a lesson, the embed, save codes and a World 1 worksheet. */
export function TeachersPage() {
  return (
    <Page>
      <div className="no-print">
        <PageHead title="For teachers" line="How to use Pixel Linux Quest with a class, and a worksheet to print." />
      </div>
      <InALesson />
      <EmbedHowTo />
      <SaveCodes />
      <Worksheet />
      <p className={`${styles.back} no-print`}>
        <Link to="/map">Back to map</Link>
      </p>
    </Page>
  )
}
