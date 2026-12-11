import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'

import { PixelButton } from '../components/PixelButton'
import { getTryWorld } from '../content/tryIt'
import { getWorld } from '../content/worlds'
import { MAX_NAME_LENGTH, cleanName, loadCertificateName, saveCertificateName } from './certificate'
import { CARD_H, CARD_SCALE, CARD_W, drawWorldCard } from './pixelArt/worldCard'
import { saveCanvas } from './saveCanvas'
import { onSavedDataChanged } from './savedData'
import { worldShareText } from './share'
import { ShareButton } from './ShareButton'
import { withPlayer, type WorldCardData } from './worldCard'
import styles from './WorldCompleteCard.module.css'

type WorldCompleteCardProps = {
  data: WorldCardData
  /** Move focus to the card when it appears (after the last level). Off on the card's own page. */
  announce?: boolean
}

/**
 * The WORLD COMPLETE card, shown when the last level of a world is cleared and
 * again on /card/N. The optional name is the one the certificate uses
 * (plq.certificate): typed once, kept in this browser, drawn on the picture
 * only. It is never sent anywhere and never in the share text or the file name.
 */
export function WorldCompleteCard({ data: card, announce = true }: WorldCompleteCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [name, setName] = useState(loadCertificateName)
  // Saved data cleared, or replaced by a save code: read the name again.
  useEffect(() => onSavedDataChanged(() => setName(loadCertificateName())), [])
  const data = useMemo(() => withPlayer(card, name), [card, name])

  const onName = (value: string) => {
    const clean = cleanName(value)
    setName(clean)
    saveCertificateName(clean)
  }

  useEffect(() => {
    if (announce) headingRef.current?.focus()
  }, [announce])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    let live = true
    const draw = () => {
      if (live) drawWorldCard(ctx, { world: data.world, name: data.name, xp: data.xp, date: data.date, player: data.player })
    }
    draw()
    // The pixel font may still be loading: draw again once it is ready.
    if (typeof document.fonts?.load === 'function') {
      void Promise.all([document.fonts.load('700 48px "Chakra Petch"'), document.fonts.ready]).then(draw, draw)
    }
    return () => {
      live = false
    }
  }, [data])

  const onSave = async () => {
    const canvas = canvasRef.current
    setSaveFailed(canvas ? !(await saveCanvas(canvas, data.fileName)) : true)
  }

  return (
    <section
      className={announce ? styles.card : `${styles.card} ${styles.still}`}
      style={{ '--world': getWorld(data.world)?.color } as CSSProperties}
      aria-labelledby="world-card-title"
    >
      <h2 id="world-card-title" ref={headingRef} tabIndex={-1} className="sr-only">
        World complete: {data.name}
      </h2>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        width={CARD_W * CARD_SCALE}
        height={CARD_H * CARD_SCALE}
        role="img"
        aria-label={data.alt}
      />
      {/* The canvas text is small on a phone; the same facts in reading size. The canvas label already says them. */}
      <p className={styles.caption} aria-hidden="true">
        {data.caption}
      </p>
      <div className={styles.field}>
        <label htmlFor="world-card-name" className={styles.label}>
          Your name on the card (optional)
        </label>
        <input
          id="world-card-name"
          className={styles.input}
          type="text"
          value={name}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="name"
          spellCheck={false}
          aria-describedby="world-card-name-note"
          onChange={(e) => onName(e.target.value)}
        />
        <p id="world-card-name-note" className={styles.note}>
          Your name is kept only in this browser. It is not sent anywhere.
        </p>
      </div>
      <div className={styles.actions}>
        {/* Both outlined: the level clear banner beside this card owns the yellow button. */}
        <ShareButton text={worldShareText(data.name)} failedMessage="Could not copy. Try Save image instead!" />
        <PixelButton variant="secondary" onClick={() => void onSave()}>
          Save image
        </PixelButton>
      </div>
      {getTryWorld(data.world) ? (
        <p className={styles.tryIt}>
          Ready for the real thing?{' '}
          <Link to={`/try/${data.world}`} className={styles.tryItLink}>
            Try it on a real computer
          </Link>
        </p>
      ) : null}
      {saveFailed ? (
        <p className={styles.error} role="alert">
          Could not save the image. Try a screenshot instead.
        </p>
      ) : null}
    </section>
  )
}
