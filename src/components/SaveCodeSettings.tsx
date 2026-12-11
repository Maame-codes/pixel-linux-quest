import { useEffect, useId, useRef, useState } from 'react'

import { levelsClearedIn, PROBLEM_TEXT, readSaveCode } from '../game/saveCode'
import { exportSaveCode, importSaveCode } from '../game/savedData'
import styles from './SettingsControls.module.css'

type Stage =
  | { name: 'idle'; note?: string }
  | { name: 'export'; code: string; copied: 'no' | 'yes' | 'failed' }
  | { name: 'import'; text: string; error?: string }
  | { name: 'confirm'; text: string; levels: number }

const STORAGE_PROBLEM =
  'Your browser would not save the data, so nothing was changed. Check that this site is allowed to store data.'

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/**
 * Save codes in the settings page: EXPORT shows a code holding everything
 * saved in this browser, IMPORT loads one after a confirm step in the page
 * (never a browser dialog). Nothing is sent anywhere.
 */
export function SaveCodeSettings() {
  const [stage, setStage] = useState<Stage>({ name: 'idle' })
  const fieldId = useId()
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)

  // Move focus to the new step, so keyboard and screen reader users follow along.
  useEffect(() => {
    if (stage.name === 'confirm') confirmRef.current?.focus()
    else if (stage.name === 'export' || stage.name === 'import') fieldRef.current?.focus()
  }, [stage.name])

  if (stage.name === 'export') {
    return (
      <div className={styles.confirm} role="group" aria-label="Export save code">
        <label htmlFor={fieldId} className={styles.confirmText}>
          Your save code. Copy it, keep it somewhere safe, and paste it into Import save code in another browser.
        </label>
        <textarea
          id={fieldId}
          ref={fieldRef}
          className={styles.code}
          rows={4}
          readOnly
          value={stage.code}
          onFocus={(e) => e.currentTarget.select()}
        />
        <div className={styles.confirmRow}>
          <button
            type="button"
            className={styles.action}
            onClick={async () => {
              const ok = await copyText(stage.code)
              setStage({ ...stage, copied: ok ? 'yes' : 'failed' })
            }}
          >
            Copy
          </button>
          <button type="button" className={styles.action} onClick={() => setStage({ name: 'idle' })}>
            Done
          </button>
        </div>
        <p className={styles.confirmText} role="status">
          {stage.copied === 'yes' ? 'Copied.' : null}
          {stage.copied === 'failed' ? 'Could not copy for you. Select the code above and copy it yourself.' : null}
        </p>
      </div>
    )
  }

  if (stage.name === 'import') {
    const check = () => {
      const read = readSaveCode(stage.text)
      if (read.ok) setStage({ name: 'confirm', text: stage.text, levels: levelsClearedIn(read.data) })
      else setStage({ ...stage, error: PROBLEM_TEXT[read.problem] })
    }
    return (
      <div className={styles.confirm} role="group" aria-label="Import save code">
        <label htmlFor={fieldId} className={styles.confirmText}>
          Paste your save code
        </label>
        <textarea
          id={fieldId}
          ref={fieldRef}
          className={styles.code}
          rows={4}
          value={stage.text}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-describedby={stage.error ? `${fieldId}-error` : undefined}
          aria-invalid={stage.error ? true : undefined}
          onChange={(e) => setStage({ name: 'import', text: e.target.value })}
        />
        {stage.error ? (
          <p id={`${fieldId}-error`} className={styles.problem} role="alert">
            {stage.error}
          </p>
        ) : null}
        <div className={styles.confirmRow}>
          <button type="button" className={styles.action} onClick={check}>
            Check code
          </button>
          <button type="button" className={styles.action} onClick={() => setStage({ name: 'idle' })}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  if (stage.name === 'confirm') {
    const load = () => {
      const outcome = importSaveCode(stage.text)
      if (outcome.ok) {
        setStage({ name: 'idle', note: 'Save code loaded. Welcome back!' })
        return
      }
      const error = outcome.problem === 'storage' ? STORAGE_PROBLEM : PROBLEM_TEXT[outcome.problem]
      setStage({ name: 'import', text: stage.text, error })
    }
    return (
      <div className={styles.confirm} role="group" aria-label="Import save code">
        <p className={styles.confirmText}>
          This code holds {stage.levels} cleared {stage.levels === 1 ? 'level' : 'levels'}. Loading it replaces
          everything saved in this browser: progress, XP, badges, high scores, settings, weak spots, review dates, Pip's outfit, certificate name and daily streak.
          It cannot be undone.
        </p>
        <div className={styles.confirmRow}>
          <button ref={confirmRef} type="button" className={`${styles.action} ${styles.danger}`} onClick={load}>
            Yes, replace it
          </button>
          <button type="button" className={styles.action} onClick={() => setStage({ name: 'idle' })}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        className={styles.action}
        onClick={() => setStage({ name: 'export', code: exportSaveCode(), copied: 'no' })}
      >
        Export save code
      </button>
      <button type="button" className={styles.action} onClick={() => setStage({ name: 'import', text: '' })}>
        Import save code
      </button>
      <p className={styles.unit} role="status">
        {stage.note ?? 'A save code moves your progress to another browser, or keeps a backup.'}
      </p>
    </>
  )
}
