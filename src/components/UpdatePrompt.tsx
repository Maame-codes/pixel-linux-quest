import { useState } from 'react'

import { updater, useUpdateReady, type Updater } from '../pwa/update'
import styles from './UpdatePrompt.module.css'

type UpdatePromptProps = {
  /** For tests. The running site uses its one updater. */
  source?: Updater
}

/**
 * A bar at the top of every page once a new version of the site has been
 * downloaded. UPDATE NOW switches to it and reloads; LATER hides the bar,
 * and the new version then arrives when the site is next opened.
 */
export function UpdatePrompt({ source = updater }: UpdatePromptProps) {
  const ready = useUpdateReady(source)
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
