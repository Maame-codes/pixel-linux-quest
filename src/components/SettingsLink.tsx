import { Link, useLocation } from 'react-router-dom'

import { settingsLinkState } from '../game/settingsReturn'
import styles from './SettingsLink.module.css'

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

/**
 * The gear in the header: a link to the settings page. It carries the page
 * it was on, so the settings page can send the visitor back there.
 */
export function SettingsLink() {
  const location = useLocation()
  const here = location.pathname === '/settings'
  return (
    <Link
      to="/settings"
      state={here ? location.state : settingsLinkState(location)}
      className={styles.button}
      aria-label="Settings"
      aria-current={here ? 'page' : undefined}
    >
      <Gear />
    </Link>
  )
}
