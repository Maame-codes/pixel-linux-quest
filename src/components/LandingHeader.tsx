import { Link } from 'react-router-dom'

import { CONTRIBUTING_URL } from '../site'
import { Pip } from './Pip'
import styles from './LandingHeader.module.css'

/**
 * The top bar of the first page and the About page: the logo and four links
 * for a visitor who has not started yet. The pages inside use SiteHeader.
 */
export function LandingHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.brand}>
          <Pip size={32} title="" />
          <span className={styles.title}>Pixel Linux Quest</span>
        </Link>
        <nav className={styles.nav} aria-label="Main">
          <Link className={styles.link} to="/#how-it-works">
            How it works
          </Link>
          <Link className={styles.link} to="/#worlds">
            Worlds
          </Link>
          <Link className={styles.link} to="/roadmap">
            Roadmap
          </Link>
          <a className={styles.link} href={CONTRIBUTING_URL} target="_blank" rel="noopener noreferrer">
            Contribute
            <span className="sr-only"> (opens GitHub in a new tab)</span>
          </a>
        </nav>
      </div>
    </header>
  )
}
