import { Link, useParams } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Markdown } from '../components/Markdown'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { getTryWorld, TRY_SYSTEMS, TRY_WARNINGS, TRY_WORLDS, type TryWorld } from '../content/tryIt'
import { getWorld, type World } from '../content/worlds'
import styles from './TryItPage.module.css'

/** The worlds that have a page, in order. */
const PAGES: World[] = TRY_WORLDS.flatMap((entry) => getWorld(entry.world) ?? [])

/** The links between the pages: each world with its icon and colour. */
function WorldLinks({ current }: { current: number | null }) {
  return (
    <nav aria-label="Choose a world">
      <ul className={styles.worlds}>
        {PAGES.map((world) => (
          <li key={world.num}>
            <Link
              to={`/try/${world.num}`}
              className={styles.worldLink}
              style={{ borderBottomColor: world.color }}
              aria-current={world.num === current ? 'page' : undefined}
            >
              <Icon name={world.icon} size={24} />
              <span>
                World {world.num}: {world.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** How to get to a terminal on each system. The same on every page. */
function OpenTerminal() {
  return (
    <section className={styles.panel} aria-labelledby="try-open">
      <h2 id="try-open" className={styles.title}>
        First, open a terminal
      </h2>
      <div className={styles.list}>
        {TRY_SYSTEMS.map((system) => (
          <div key={system.id} className={styles.row}>
            <h3 className={styles.rowTitle}>{system.name}</h3>
            <div className={styles.rowBody}>
              <Markdown source={system.intro} />
              <ol className={styles.steps}>
                {system.steps.map((step) => (
                  <li key={step}>
                    <Markdown source={step} />
                  </li>
                ))}
              </ol>
              {system.after ? <Markdown source={system.after} /> : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/** The world's commands, in the order to type them. */
function Commands({ world, entry }: { world: World; entry: TryWorld }) {
  return (
    <section className={styles.panel} style={{ borderTopColor: world.color }} aria-labelledby="try-commands">
      <div className={styles.head}>
        <Icon name={world.icon} size={36} />
        <h2 id="try-commands" className={styles.title}>
          Safe commands from {world.name}
        </h2>
      </div>
      <Markdown source={entry.intro} />
      <ol className={styles.list}>
        {entry.commands.map((item, i) => (
          <li key={`${i}-${item.command}`} className={styles.row}>
            <code className={styles.command}>{item.command}</code>
            <div className={styles.rowBody}>
              <Markdown source={item.does} />
              {item.mac ? (
                <div className={styles.mac}>
                  <span className={styles.macLabel}>On a Mac</span>
                  <Markdown source={item.mac} />
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

type NotesProps = { id: string; title: string; notes: string[]; warn?: boolean }

/** A titled list of short notes: the warnings, and where a Mac differs. */
function Notes({ id, title, notes, warn = false }: NotesProps) {
  return (
    <section className={warn ? `${styles.notes} ${styles.warn}` : styles.notes} aria-labelledby={id}>
      <h2 id={id} className={styles.notesTitle}>
        {title}
      </h2>
      <ul className={styles.noteList}>
        {notes.map((note) => (
          <li key={note}>
            <Markdown source={note} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Try it on a real computer: one page per released world. */
export function TryItPage() {
  const { world: param = '' } = useParams()
  const entry = /^\d+$/.test(param) ? getTryWorld(Number(param)) : undefined
  const world = entry ? getWorld(entry.world) : undefined

  return (
    <Page>
      <PageHead title="Try it on a real computer" line="Open a real terminal and try what you learned, safely." />
      <WorldLinks current={world?.num ?? null} />

      {entry && world ? (
        <>
          <OpenTerminal />
          <Commands world={world} entry={entry} />
          <Notes id="try-careful" title="Before you press Enter" notes={[...TRY_WARNINGS, ...entry.warnings]} warn />
          <Notes id="try-mac" title="Where a Mac is different" notes={entry.mac} />
        </>
      ) : (
        <div className={styles.pipRow}>
          <Pip size={72} mood="think" className="pip-bob" />
          <SpeechBubble label="Pip says">
            There is no page for that world yet. Pick one of the worlds above.
          </SpeechBubble>
        </div>
      )}

      <div className={styles.buttons}>
        <PixelButton to="/map">Back to map</PixelButton>
        <Link to="/sandbox" className={styles.back}>
          Practise in the sandbox first
        </Link>
      </div>
    </Page>
  )
}
