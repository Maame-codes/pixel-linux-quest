import { useEffect, useRef, useState } from 'react'

import { PixelButton } from '../components/PixelButton'
import { CARD_H, CARD_SCALE, CARD_W, drawWorldCard } from './pixelArt/worldCard'
import { worldShareText } from './share'
import { ShareButton } from './ShareButton'
import type { WorldCardData } from './worldCard'
import styles from './WorldCompleteCard.module.css'

/** Download the canvas as a PNG. Returns false if the browser could not make the image. */
function saveCanvas(canvas: HTMLCanvasElement, fileName: string): Promise<boolean> {
  return new Promise((resolve) => {
    const download = (href: string, done: () => void) => {
      const a = document.createElement('a')
      a.href = href
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      done()
      resolve(true)
    }
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(false)
          return
        }
        const url = URL.createObjectURL(blob)
        // Give the download a moment to start before the URL goes away.
        download(url, () => window.setTimeout(() => URL.revokeObjectURL(url), 1000))
      }, 'image/png')
    } catch {
      resolve(false)
    }
  })
}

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
      void Promise.all([document.fonts.load('48px "Press Start 2P"'), document.fonts.ready]).then(draw, draw)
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
    <section className={styles.card} aria-labelledby="world-card-title">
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
        <ShareButton
          text={worldShareText(data.name)}
          variant="primary"
          failedMessage="Could not copy. Try SAVE IMAGE instead!"
        />
        <PixelButton variant="secondary" onClick={() => void onSave()}>
          SAVE IMAGE
        </PixelButton>
      </div>
      {saveFailed ? (
        <p className={styles.error} role="alert">
          Could not save the image. Try a screenshot instead.
        </p>
      ) : null}
    </section>
  )
}
