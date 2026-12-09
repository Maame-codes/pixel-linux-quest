import { Pip } from '../components/Pip'
import { useProgress } from './ProgressContext'
import {
  chooseWearing,
  getWardrobeItem,
  isItemSecret,
  isItemUnlocked,
  unlockText,
  useWearing,
  WARDROBE,
  type WardrobeItem,
} from './wardrobe'
import { WORLDS } from '../content/worlds'
import styles from './WardrobePicker.module.css'

/** Where an unlocked item came from: "From the Penguin Island badge." */
function sourceText(item: WardrobeItem): string {
  const { unlock } = item
  if (unlock.by === 'secret') return 'From a secret badge.'
  const world = WORLDS.find((w) => w.num === unlock.world)
  return `From the ${world?.name ?? `World ${unlock.world}`} badge.`
}

/**
 * Pip's wardrobe, on the badges page: a large Pip showing the current choice,
 * then a list with one row per item, plus "Nothing". An unlocked row has a
 * Wear button; a locked one says which badge unlocks it. An item behind a
 * secret badge stays a mystery until that badge is found.
 */
export function WardrobePicker() {
  const { progress } = useProgress()
  const wearing = useWearing()
  const worn = getWardrobeItem(wearing)
  const unlockedCount = WARDROBE.filter((item) => isItemUnlocked(item, progress)).length

  const rows: { item: WardrobeItem | null; unlocked: boolean; secret: boolean; on: boolean }[] = [
    ...WARDROBE.map((item) => {
      const unlocked = isItemUnlocked(item, progress)
      return { item, unlocked, secret: isItemSecret(item, progress), on: wearing === item.id && unlocked }
    }),
    { item: null, unlocked: true, secret: false, on: worn === undefined },
  ]
  // Unlocked items first, then Nothing, then what is still locked: the order of the design.
  const ordered = [
    ...rows.filter((r) => r.item && r.unlocked),
    ...rows.filter((r) => !r.item),
    ...rows.filter((r) => r.item && !r.unlocked),
  ]

  return (
    <section className={styles.wardrobe} aria-labelledby="wardrobe-title">
      <div className={styles.stage}>
        <span className={styles.stageStar} style={{ left: '8%', top: '18%' }} aria-hidden="true" />
        <span className={styles.stageStar} style={{ left: '24%', top: '12%' }} aria-hidden="true" />
        <span className={styles.stageStar} style={{ left: '14%', top: '52%' }} aria-hidden="true" />
        <Pip size={128} className="pip-bob" />
        <p className={styles.stageText}>{worn ? `Pip in the ${worn.name.toLowerCase()}` : 'Just Pip'}</p>
      </div>

      <div className={styles.side}>
        <div className={styles.head}>
          <h2 id="wardrobe-title" className={styles.title}>
            Pip&apos;s wardrobe
          </h2>
          <span className={styles.meta}>
            {unlockedCount} of {WARDROBE.length} unlocked
          </span>
        </div>
        <p className={styles.lead}>Badges unlock hats and scarves. Pip wears your pick all over the site.</p>

        <ul className={styles.list} aria-labelledby="wardrobe-title">
          {ordered.map(({ item, unlocked, secret, on }) => {
            const name = secret ? '???' : (item?.name ?? 'Nothing')
            const note = !item ? 'Just Pip.' : unlocked ? sourceText(item) : unlockText(item)
            return (
              <li
                key={item?.id ?? 'nothing'}
                className={unlocked ? styles.row : `${styles.row} ${styles.locked}`}
                data-item={item?.id ?? 'nothing'}
                data-state={on ? 'wearing' : unlocked ? 'unlocked' : 'locked'}
              >
                <span className={styles.preview} aria-hidden="true">
                  {secret ? <span className={styles.mystery}>?</span> : <Pip size={40} wear={item?.id ?? null} />}
                </span>
                <span className={styles.text}>
                  <span className={styles.name}>{name}</span>
                  <span className={styles.note}>{note}</span>
                </span>
                {on ? (
                  <span className={styles.wearing}>Wearing</span>
                ) : unlocked ? (
                  <button
                    type="button"
                    className={styles.wear}
                    aria-label={item ? `Wear the ${item.name.toLowerCase()}` : 'Wear nothing'}
                    onClick={() => chooseWearing(item?.id ?? null, progress)}
                  >
                    Wear
                  </button>
                ) : (
                  <span className={styles.lockedWord}>Locked</span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
