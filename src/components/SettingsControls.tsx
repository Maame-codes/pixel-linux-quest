import { useEffect, useRef, useState } from 'react'

import { clearSavedData } from '../game/savedData'
import styles from './SettingsControls.module.css'

// The controls of the settings page (src/pages/SettingsPage.tsx).

/** An on or off switch: one real button that says its state. */
export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={styles.toggle} onClick={() => onChange(!on)}>
      <span className={styles.toggleLabel}>{label}</span>
      <span className={`${styles.state} ${on ? styles.on : ''}`}>{on ? 'On' : 'Off'}</span>
    </button>
  )
}

/** A row of pixel buttons, one pressed: a small accessible choice group. */
export function Choice<T extends number | string>({
  label,
  choices,
  value,
  onChange,
  text,
  spoken,
}: {
  label: string
  choices: readonly T[]
  value: T
  onChange: (value: T) => void
  /** What the button shows, short so the row fits on a phone. */
  text: (value: T) => string
  /** What a screen reader says, for example "15 minutes". */
  spoken: (value: T) => string
}) {
  return (
    <fieldset className={styles.choice}>
      <legend className={styles.choiceLabel}>{label}</legend>
      <div className={styles.choiceRow}>
        {choices.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={c === value}
            aria-label={spoken(c)}
            className={`${styles.choiceBtn} ${c === value ? styles.on : ''}`}
            onClick={() => onChange(c)}
          >
            {text(c)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Wipes everything saved in this browser, after a confirm step (not a browser dialog). */
export function ClearData() {
  const [stage, setStage] = useState<'idle' | 'confirm' | 'done'>('idle')
  const confirmRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (stage === 'confirm') confirmRef.current?.focus()
  }, [stage])

  if (stage === 'confirm') {
    return (
      <div className={styles.confirm} role="group" aria-label="Clear my saved data">
        <p className={styles.confirmText}>
          This deletes your progress, XP, badges, high scores, settings, weak spots, review dates, Pip's outfit, certificate name and daily streak from this browser. It cannot be
          undone.
        </p>
        <div className={styles.confirmRow}>
          <button
            ref={confirmRef}
            type="button"
            className={`${styles.action} ${styles.danger}`}
            onClick={() => {
              clearSavedData()
              setStage('done')
            }}
          >
            Yes, delete it
          </button>
          <button type="button" className={styles.action} onClick={() => setStage('idle')}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <button type="button" className={styles.action} onClick={() => setStage('confirm')}>
        Clear my saved data
      </button>
      {stage === 'done' ? (
        <p className={styles.unit} role="status">
          All cleared. You are starting fresh.
        </p>
      ) : null}
    </>
  )
}
