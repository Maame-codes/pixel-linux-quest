import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Icon } from '../components/Icon'
import type { IconName } from '../components/iconData'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { PixelButton } from '../components/PixelButton'
import { getWorld } from '../content/worlds'
import { useProgress } from '../game/ProgressContext'
import { spellGroupId, spellId } from '../game/siteSearch'
import { spellbook, spellCount, type Spell, type SpellGroup } from '../game/spellbook'
import styles from './SpellbookPage.module.css'

/** The icon and bar colour of a group: its world's, or a star for the groups outside the worlds. */
function groupLook(group: SpellGroup, index: number): { icon: IconName; colour: string } {
  const world = group.world === null ? undefined : getWorld(group.world)
  if (world) return { icon: world.icon, colour: world.color }
  return index === 0 ? { icon: 'star', colour: 'var(--blue)' } : { icon: 'flag', colour: 'var(--purple)' }
}

function SpellRow({ spell, lockedHint }: { spell: Spell; lockedHint: string }) {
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
    <li className={styles.spell} id={spellId(spell.name)} tabIndex={-1}>
      <h3 className={styles.name}>{spell.name}</h3>
      <p className={styles.text}>{spell.summary}</p>
      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt className={styles.label}>Usage</dt>
          <dd className={styles.value}>
            <code className={styles.code}>{spell.usage}</code>
          </dd>
        </div>
        <div className={styles.fact}>
          <dt className={styles.label}>Example</dt>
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

  // Arriving from the site search (/spellbook#spell-ls): bring that command into view.
  const wanted = decodeURIComponent(useLocation().hash.replace(/^#/, ''))
  useEffect(() => {
    if (!wanted) return
    const el = document.getElementById(wanted)
    if (!el) return
    el.scrollIntoView?.({ block: 'center' })
    el.focus({ preventScroll: true })
  }, [wanted])

  return (
    <Page>
      <PageHead
        title="Command spellbook"
        line={
          <>
            Every command you have unlocked. In the terminal, add <code className={styles.code}>--help</code> to a
            command to see its options.
          </>
        }
        aside={<PixelButton onClick={() => window.print()}>Print my spellbook</PixelButton>}
      />
      <p className={styles.meta}>
        {unlocked} / {total} commands
      </p>

      {groups.map((group, i) => {
        const look = groupLook(group, i)
        return (
          <section
            key={group.title}
            className={styles.group}
            style={{ borderTopColor: look.colour }}
            aria-labelledby={spellGroupId(i)}
          >
            <div className={styles.groupHead}>
              <Icon name={look.icon} size={36} />
              <h2 id={spellGroupId(i)} tabIndex={-1} className={styles.groupTitle}>
                {group.title}
              </h2>
            </div>
            <ul className={styles.list}>
              {group.spells.map((spell) => (
                <SpellRow key={spell.name} spell={spell} lockedHint={group.lockedHint} />
              ))}
            </ul>
          </section>
        )
      })}

      <p className={`${styles.back} no-print`}>
        <Link to="/map">Back to map</Link>
      </p>
    </Page>
  )
}
