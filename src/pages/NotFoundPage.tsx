import { Link, useLocation } from 'react-router-dom'

import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import styles from './NotFoundPage.module.css'

/** A pixel question mark, 5x8, floating over Pip's head. */
function Lost() {
  return (
    <svg className={styles.question} viewBox="0 0 5 8" width={15} height={24} aria-hidden="true">
      <path fill="currentColor" d="M1 0h3v1H1zM0 1h1v2H0zM4 1h1v3H4zM3 4h1v1H3zM2 5h1v1H2zM2 7h1v1H2z" />
    </svg>
  )
}

/** Shown for any address the site does not know. */
export function NotFoundPage() {
  const { pathname } = useLocation()
  return (
    <Page>
      <PageHead title="This folder does not exist" line="Error 404. There is no page at this address." />

      <p className={styles.terminal}>
        <span className={styles.prompt}>pip@island:~$</span> cd {pathname}
        <br />
        bash: cd: {pathname}: No such file or directory
      </p>

      <div className={styles.pipRow}>
        <div className={styles.pip}>
          <Lost />
          <Pip size={72} mood="think" title="Pip the penguin, looking lost" className="pip-bob" />
        </div>
        <SpeechBubble label="Pip says">Pip looked everywhere. Let&apos;s head somewhere that does exist.</SpeechBubble>
      </div>

      <div className={styles.links}>
        <PixelButton to="/map">Go to the map</PixelButton>
        <Link to="/" className={styles.link}>
          Title screen
        </Link>
      </div>
    </Page>
  )
}
