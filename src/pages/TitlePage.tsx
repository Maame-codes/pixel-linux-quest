import { Link } from 'react-router-dom'

import { GhostTerminal } from '../components/GhostTerminal'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SkyBand } from '../components/SkyBand'
import { useProgress } from '../game/ProgressContext'
import styles from './TitlePage.module.css'

export function TitlePage() {
  const { progress } = useProgress()
  const startHref = progress.introSeen ? '/map' : '/intro'
  return (
    <main>
      <SkyBand className={styles.screen}>
        <div className={styles.stack}>
          <Pip size={128} mood="cheer" className="pip-bob" />
          <h1 className={styles.logo}>Pixel Linux Quest</h1>
          <p className={styles.tagline}>A cool, brief introduction to Linux</p>
          <PixelButton to={startHref} aria-label="Press start to begin" className={styles.start}>
            Press start
          </PixelButton>
          <p className={styles.links}>
            <Link to="/daily" className={styles.link}>
              Daily Terminal
            </Link>
            <Link to="/explain" className={styles.link}>
              Explain a command
            </Link>
          </p>
          <GhostTerminal startHref={startHref} />
          <p className={styles.sub}>Free. No install, no account. Just you, Pip and the shell.</p>
        </div>
      </SkyBand>
    </main>
  )
}
