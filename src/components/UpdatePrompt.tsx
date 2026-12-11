import { useState } from 'react'

import { autoUpdate, useUpdateAsking, type AutoUpdate } from '../pwa/autoUpdate'
import { updater, type Updater } from '../pwa/update'
import styles from './UpdatePrompt.module.css'

type UpdatePromptProps = {
  /** For tests. The running site uses its one updater. */
  source?: Updater
  /** For tests. The running site uses its one automatic updater. */
  auto?: AutoUpdate
}

/**
 * A new version is normally applied by itself when nothing is in progress
 * (src/pwa/autoUpdate.ts), so this bar is rare: it shows when a new version
 * has waited more than 30 minutes during one activity. UPDATE NOW switches to
 * it and reloads; LATER hides the bar, and the new version is applied when
 * the learner finishes or leaves the page.
 */
export function UpdatePrompt({ source = updater, auto = autoUpdate }: UpdatePromptProps) {
  const ready = useUpdateAsking(auto)
  const [later, setLater] = useState(false)
  const [updating, setUpdating] = useState(false)
  if (!ready || later) return null

  return (
    <div className={`${styles.bar} no-print`} role="status">
      <p className={styles.text}>
        A new version of Pixel Linux Quest is ready. Updating reloads the page. Cleared levels stay saved.
      </p>
      <div className={styles.buttons}>
        <button
          type="button"
          className={`${styles.button} ${styles.primary}`}
          disabled={updating}
          onClick={() => {
            setUpdating(true)
            source.apply()
          }}
        >
          Update now
        </button>
        <button type="button" className={styles.button} onClick={() => setLater(true)}>
          Later
        </button>
      </div>
    </div>
  )
}
