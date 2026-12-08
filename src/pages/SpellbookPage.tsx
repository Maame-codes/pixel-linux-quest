import { Page } from '../components/Page'
import { PixelButton } from '../components/PixelButton'
import { useProgress } from '../game/ProgressContext'
import { spellbook, spellCount, type Spell } from '../game/spellbook'
import styles from './SpellbookPage.module.css'

function SpellCard({ spell, lockedHint }: { spell: Spell; lockedHint: string }) {
  if (!spell.unlocked) {
    return (
      <li className={`${styles.spell} ${styles.locked}`}>
        <h3 className={styles.name} aria-label="A locked command">
          ???
        </h3>
        <p className={styles.text}>{lockedHint}</p>
      </li>
    )
  }
  return (
    <li className={styles.spell}>
      <h3 className={styles.name}>{spell.name}</h3>
      <p className={styles.text}>{spell.summary}</p>
      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt className={styles.label}>USAGE</dt>
          <dd className={styles.value}>
            <code className={styles.code}>{spell.usage}</code>
          </dd>
        </div>
        <div className={styles.fact}>
          <dt className={styles.label}>EXAMPLE</dt>
          <dd className={styles.value}>
            <code className={styles.code}>{spell.example.line}</code>
            <span className={styles.does}>{spell.example.does}</span>
          </dd>
        </div>
      </dl>
    </li>
  )
}

/** The command spellbook: every unlocked command with its usage, what it does and an example. */
export function SpellbookPage() {
  const { progress } = useProgress()
  const groups = spellbook(progress)
  const { unlocked, total } = spellCount(groups)

  return (
    <Page>
      <div className={styles.head}>
        <h1 className={styles.title}>COMMAND SPELLBOOK</h1>
        <span className={styles.meta}>
          {unlocked} / {total} commands
        </span>
      </div>
      <p className={styles.lead}>
        Every command you have unlocked, on one page. New ones fill in as you play. In the terminal, add{' '}
        <code className={styles.code}>--help</code> to a command to see its options.
      </p>
      <div className={`${styles.buttons} no-print`}>
        <PixelButton onClick={() => window.print()}>PRINT MY SPELLBOOK</PixelButton>
        <PixelButton to="/map" variant="secondary">
          BACK TO MAP
        </PixelButton>
      </div>

      {groups.map((group, i) => (
        <section key={group.title} className={styles.group} aria-labelledby={`spells-${i}`}>
          <h2 id={`spells-${i}`} className={styles.groupTitle}>
            {group.title}
          </h2>
          <ul className={styles.grid}>
            {group.spells.map((spell) => (
              <SpellCard key={spell.name} spell={spell} lockedHint={group.lockedHint} />
            ))}
          </ul>
        </section>
      ))}
    </Page>
  )
}
