import { Pip } from '../components/Pip'
import { useProgress } from './ProgressContext'
import { chooseWearing, isItemSecret, isItemUnlocked, unlockText, useWearing, WARDROBE } from './wardrobe'
import styles from './WardrobePicker.module.css'

/**
 * Pip's wardrobe, on the badges page: one choice per item, plus "Nothing".
 * A locked item says which badge unlocks it. An item behind a secret badge
 * stays a mystery until that badge is found.
 */
export function WardrobePicker() {
  const { progress } = useProgress()
  const wearing = useWearing()
  const unlockedCount = WARDROBE.filter((item) => isItemUnlocked(item, progress)).length

  return (
    <section className={styles.wardrobe} aria-labelledby="wardrobe-title">
      <div className={styles.head}>
        <h2 id="wardrobe-title" className={styles.title}>
          PIP&apos;S WARDROBE
        </h2>
        <span className={styles.meta}>
          {unlockedCount} / {WARDROBE.length} unlocked
        </span>
      </div>
      <p className={styles.lead}>Badges unlock hats and scarves. Pick one, and Pip wears it all over the site.</p>

      <div className={styles.grid} role="radiogroup" aria-labelledby="wardrobe-title">
        <button
          type="button"
          role="radio"
          aria-checked={wearing === null}
          className={`${styles.item} ${wearing === null ? styles.on : ''}`}
          onClick={() => chooseWearing(null, progress)}
        >
          <span className={styles.preview} aria-hidden="true">
            <Pip size={48} wear={null} />
          </span>
          <span className={styles.text}>
            <span className={styles.name}>NOTHING</span>
            <span className={styles.note}>Just Pip.</span>
          </span>
        </button>

        {WARDROBE.map((item) => {
          const unlocked = isItemUnlocked(item, progress)
          const secret = isItemSecret(item, progress)
          const on = wearing === item.id && unlocked
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={!unlocked}
              className={`${styles.item} ${on ? styles.on : ''} ${unlocked ? '' : styles.locked}`}
              onClick={() => chooseWearing(item.id, progress)}
            >
              <span className={styles.preview} aria-hidden="true">
                {secret ? <span className={styles.mystery}>?</span> : <Pip size={48} wear={item.id} />}
              </span>
              <span className={styles.text}>
                <span className={styles.name}>{secret ? '???' : item.name.toUpperCase()}</span>
                <span className={styles.note}>{unlocked ? (on ? 'Pip is wearing it.' : 'Unlocked.') : unlockText(item)}</span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
