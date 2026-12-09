import { useId, useState, type FormEvent } from 'react'

import { redeemSupporterCode, type CodeCheck } from './supporter'
import styles from './WardrobePicker.module.css'

const MESSAGES: Record<CodeCheck, string> = {
  right: 'Thank you! The supporter hat is unlocked.',
  wrong: 'That code did not match. Check each letter and number, then try again.',
  empty: 'Type your supporter code first.',
  unavailable: 'This browser could not check or save the code. Nothing was changed.',
}

type SupporterCodeProps = {
  /** Once the hat is unlocked the field goes away, and only the thank you stays. */
  unlocked: boolean
  /** The hash to check against. Left out, the shipped one. Tests pass their own. */
  expectedHash?: string
}

/**
 * The supporter code field in the supporter hat's row of the wardrobe. What
 * is typed is only compared (see supporter.ts): it is never saved or sent.
 */
export function SupporterCode({ unlocked, expectedHash }: SupporterCodeProps) {
  const id = useId()
  const [code, setCode] = useState('')
  const [result, setResult] = useState<CodeCheck | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const outcome = await redeemSupporterCode(code, expectedHash)
    setResult(outcome)
    if (outcome === 'right') setCode('')
  }

  // The thank you shows only while the hat is unlocked (not after saved data is cleared).
  const message = result && (result === 'right') === unlocked ? MESSAGES[result] : ''

  return (
    <div className={styles.code}>
      {!unlocked && (
        <form className={styles.codeForm} onSubmit={(event) => void submit(event)}>
          <label className={styles.codeLabel} htmlFor={id}>
            Supporter code
          </label>
          <span className={styles.codeLine}>
            <input
              id={id}
              className={styles.codeInput}
              type="text"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={40}
            />
            <button type="submit" className={styles.wear}>
              Unlock
            </button>
          </span>
        </form>
      )}
      <p className={unlocked ? `${styles.codeMessage} ${styles.codeThanks}` : styles.codeMessage} aria-live="polite">
        {message}
      </p>
    </div>
  )
}
