import { Link, useParams } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Markdown } from '../components/Markdown'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { sheetFromParam, sheetWorlds, type CheatSheet, type SheetCommand } from '../game/cheatSheet'
import { SITE_URL } from '../site'
import styles from './CheatSheetPage.module.css'

/** The links between the sheets: each world with its icon and colour. */
function WorldLinks({ current }: { current: number | null }) {
  return (
    <nav aria-label="Choose a world" className="no-print">
      <ul className={styles.worlds}>
        {sheetWorlds().map((world) => (
          <li key={world.num}>
            <Link
              to={`/cheatsheet/${world.num}`}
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

function CommandRow({ command }: { command: SheetCommand }) {
  return (
    <li className={styles.command}>
      <h4 className={styles.name}>{command.name}</h4>
      <p className={styles.text}>{command.summary}</p>
      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt className={styles.label}>Usage</dt>
          <dd className={styles.value}>
            <code className={styles.code}>{command.usage}</code>
          </dd>
        </div>
        <div className={styles.fact}>
          <dt className={styles.label}>Example</dt>
          <dd className={styles.value}>
            <code className={styles.code}>{command.example.line}</code>
            <span className={styles.does}>{command.example.does}</span>
          </dd>
        </div>
      </dl>
    </li>
  )
}

/** One world's sheet: its commands, then the key points of its levels. */
function Sheet({ sheet }: { sheet: CheatSheet }) {
  const { world, commands, levels } = sheet
  return (
    <section className={styles.sheet} style={{ borderTopColor: world.color }} aria-labelledby="sheet-world">
      <div className={styles.head}>
        <Icon name={world.icon} size={36} />
        <h2 id="sheet-world" className={styles.title}>
          World {world.num}: {world.name}
        </h2>
        <span className={styles.credit}>Pixel Linux Quest cheat sheet, {SITE_URL.replace(/^https?:\/\//, '')}</span>
      </div>

      <h3 className={styles.part}>Commands</h3>
      {commands.length > 0 ? (
        <ul className={styles.list}>
          {commands.map((command) => (
            <CommandRow key={command.name} command={command} />
          ))}
        </ul>
      ) : (
        <p className={styles.none}>This world teaches ideas, not commands. Its key points are below.</p>
      )}

      <h3 className={styles.part}>Key points</h3>
      <div className={styles.points}>
        {levels.map(({ level, points }) => (
          <div key={level.id} className={styles.level}>
            <h4 className={styles.levelTitle}>
              Level {level.level}: {level.title}
            </h4>
            <Markdown source={points.map((point) => `- ${point}`).join('\n')} />
          </div>
        ))}
      </div>
    </section>
  )
}

/** Cheat sheets: one printable page per released world, open to everyone. */
export function CheatSheetPage() {
  const { world: param } = useParams()
  const sheet = sheetFromParam(param)

  return (
    <Page>
      <div className="no-print">
        <PageHead
          title="Cheat sheet"
          line="One world on one page: its commands and its key points."
          aside={sheet ? <PixelButton onClick={() => window.print()}>Print this cheat sheet</PixelButton> : undefined}
        />
      </div>
      <WorldLinks current={sheet?.world.num ?? null} />

      {sheet ? (
        <Sheet sheet={sheet} />
      ) : (
        <div className={styles.pipRow}>
          <Pip size={72} mood="think" className="pip-bob" />
          <SpeechBubble label="Pip says">No cheat sheet for that world yet. Pick one of the worlds above.</SpeechBubble>
        </div>
      )}

      <p className={`${styles.back} no-print`}>
        <Link to="/map">Back to map</Link>
      </p>
    </Page>
  )
}
