import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { useProgress } from '../game/ProgressContext'
import styles from './TitlePage.module.css'

export function TitlePage() {
  const { progress } = useProgress()
  const startHref = progress.introSeen ? '/map' : '/intro'
  return (
    <main className={styles.screen}>
      <div className={styles.stack}>
        <Pip size={128} mood="cheer" />
        <h1 className={styles.logo}>PIXEL LINUX QUEST</h1>
        <p className={styles.tagline}>A cool, brief introduction to Linux</p>
        <PixelButton to={startHref} aria-label="Press start to begin">
          PRESS START
        </PixelButton>
        <PixelButton to="/daily" variant="secondary">
          DAILY TERMINAL
        </PixelButton>
        <PixelButton to="/explain" variant="secondary">
          EXPLAIN A COMMAND
        </PixelButton>
        <p className={styles.sub}>Free. No install, no account. Just you, Pip and the shell.</p>
      </div>
    </main>
  )
}
