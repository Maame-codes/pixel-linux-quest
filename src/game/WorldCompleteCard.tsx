import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'

import { PixelButton } from '../components/PixelButton'
import { getTryWorld } from '../content/tryIt'
import { getWorld } from '../content/worlds'
import { CARD_H, CARD_SCALE, CARD_W, drawWorldCard } from './pixelArt/worldCard'
import { saveCanvas } from './saveCanvas'
import { worldShareText } from './share'
import { ShareButton } from './ShareButton'
import type { WorldCardData } from './worldCard'
import styles from './WorldCompleteCard.module.css'

/** The WORLD COMPLETE card, shown when the last level of a world is cleared. */
export function WorldCompleteCard({ data }: { data: WorldCardData }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    let live = true
    const draw = () => {
      if (live) drawWorldCard(ctx, { world: data.world, name: data.name, xp: data.xp, date: data.date })
    }
    draw()
    // The pixel font may still be loading: draw again once it is ready.
    if (typeof document.fonts?.load === 'function') {
      void Promise.all([document.fonts.load('48px "Pixelify Sans"'), document.fonts.ready]).then(draw, draw)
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
      className={styles.card}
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
