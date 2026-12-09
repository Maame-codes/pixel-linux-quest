import { useEffect, useId, useRef, useState } from 'react'

import { BREAK_CHOICES, NUDGE_CHOICES, TEXT_SIZES, useSetting, type TextSize } from '../arcade/settings'
import { clearSavedData } from '../game/savedData'
import { FeedbackLink } from './FeedbackLink'
import { InstallSettings } from './InstallSettings'
import { SaveCodeSettings } from './SaveCodeSettings'
import styles from './SettingsMenu.module.css'

/** A pixel gear, 9x9. */
function Gear() {
  return (
    <svg className={styles.gear} viewBox="0 0 9 9" width={22} height={22} aria-hidden="true">
      <path
        fill="currentColor"
        d="M3 0h3v1H3zM1 1h1v1H1zM7 1h1v1H7zM2 1h5v1H2zM1 2h7v1H1zM0 3h3v3H0zM6 3h3v3H6zM1 6h7v1H1zM2 7h5v1H2zM1 7h1v1H1zM7 7h1v1H7zM3 8h3v1H3zM3 2h3v1H3zM2 3h1v3H2zM6 3h1v3H6zM3 6h3v1H3z"
      />
    </svg>
  )
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={styles.toggle} onClick={() => onChange(!on)}>
      <span className={styles.toggleLabel}>{label}</span>
      <span className={`${styles.state} ${on ? styles.on : ''}`}>{on ? 'On' : 'Off'}</span>
    </button>
  )
}

const TEXT_SIZE_NAMES: Record<TextSize, string> = { normal: 'Normal', large: 'Large', xlarge: 'Extra large' }

/** A row of pixel buttons, one pressed: a small accessible choice group. */
function Choice<T extends number | string>({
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
function ClearData() {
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

/** The gear button in the header, opening a small settings panel. */
export function SettingsMenu() {
  const [open, setOpen] = useState(false)
  const [sound, setSound] = useSetting('sound')
  const [nudgeMinutes, setNudgeMinutes] = useSetting('nudgeMinutes')
  const [breakMinutes, setBreakMinutes] = useSetting('breakMinutes')
  const [bossTimer, setBossTimer] = useSetting('bossTimer')
  const [textSize, setTextSize] = useSetting('textSize')
  const [reduceMotion, setReduceMotion] = useSetting('reduceMotion')
  const panelId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Close with Esc or a click outside.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && e.target instanceof Node && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onClick)
    }
  }, [open])

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        aria-label="Settings"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <Gear />
      </button>
      {open ? (
        <div id={panelId} className={styles.panel} role="group" aria-label="Settings">
          <p className={styles.title}>Settings</p>
          <Choice
            label="Break reminder every"
            choices={NUDGE_CHOICES}
            value={nudgeMinutes}
            onChange={setNudgeMinutes}
            text={(m) => (m === 0 ? 'Off' : String(m))}
            spoken={(m) => (m === 0 ? 'Off' : `${m} minutes`)}
          />
          <p className={styles.unit} aria-hidden="true">
            {nudgeMinutes === 0 ? 'No reminders' : `Every ${nudgeMinutes} minutes in levels`}
          </p>
          <Choice
            label="Break length"
            choices={BREAK_CHOICES}
            value={breakMinutes}
            onChange={setBreakMinutes}
            text={(m) => String(m)}
            spoken={(m) => `${m} minutes`}
          />
          <p className={styles.unit} aria-hidden="true">
            {breakMinutes} minutes, for breaks taken from a level
          </p>
          <Toggle label="Sound" on={sound} onChange={setSound} />
          <Toggle label="Boss level timer" on={bossTimer} onChange={setBossTimer} />
          <Choice
            label="Text size"
            choices={TEXT_SIZES}
            value={textSize}
            onChange={setTextSize}
            text={(s) => TEXT_SIZE_NAMES[s]}
            spoken={(s) => TEXT_SIZE_NAMES[s]}
          />
          <Toggle label="Reduce motion" on={reduceMotion} onChange={setReduceMotion} />
          <InstallSettings />
          <SaveCodeSettings />
          <ClearData />
          <p className={styles.privacy}>Your progress is saved only in your browser. We count anonymous page visits to see how many people use the site.</p>
          <FeedbackLink className={styles.feedback} />
        </div>
      ) : null}
    </div>
  )
}
