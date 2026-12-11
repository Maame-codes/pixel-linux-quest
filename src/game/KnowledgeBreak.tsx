import { useState, type CSSProperties } from 'react'

import { Icon } from '../components/Icon'
import { PixelButton } from '../components/PixelButton'
import { StepTrail } from '../components/StepTrail'
import { COMIC_PICTURE, panelText, type Comic, type ComicPanel } from '../content/comics'
import { comicPicture } from './comicPictures'
import styles from './KnowledgeBreak.module.css'

type KnowledgeBreakProps = {
  comic: Comic
  /** The level's number in its world and its title, for the line under the heading. */
  levelNumber: number
  levelTitle: string
  /** The steps of the level around the break, for the trail: how many, and how many come before it. */
  steps: number
  stepsBefore: number
  /** What comes after the break, like "the quiz" (shown as "Next: the quiz"). */
  next: string
  /** Back to the lesson: on to the next step. */
  onDone: () => void
}

/** The area of a picture a screen's text sits in, as percentages of the picture. */
function screenBox(box: { x: number; y: number; w: number; h: number }): CSSProperties {
  const pct = (n: number, of: number) => `${(n / of) * 100}%`
  return {
    left: pct(box.x, COMIC_PICTURE.width),
    top: pct(box.y, COMIC_PICTURE.height),
    width: pct(box.w, COMIC_PICTURE.width),
    height: pct(box.h, COMIC_PICTURE.height),
  }
}

function Panel({ panel, number }: { panel: ComicPanel; number: number }) {
  const { words, screen } = panel
  return (
    <li className={styles.panel}>
      <div className={styles.picture}>
        <img
          className={styles.img}
          src={comicPicture(panel.picture)}
          alt={panel.alt}
          width={COMIC_PICTURE.width}
          height={COMIC_PICTURE.height}
        />
        {screen ? (
          <p className={styles.screen} style={screenBox(screen.box)}>
            <span className="sr-only">On the screen: </span>
            {screen.lines.map((line, i) => (
              <span key={i} className={i === 0 ? styles.screenFirst : styles.screenLine}>
                {line === '' ? ' ' : line}{' '}
              </span>
            ))}
            <span className={styles.cursor} aria-hidden="true" />
          </p>
        ) : null}
        {words.kind === 'bubble' ? (
          <p className={`${styles.bubble} ${words.side === 'right' ? styles.right : styles.left}`} data-testid="comic-bubble">
            <span className="sr-only">{words.speaker} says: </span>
            {words.text}
            <svg className={styles.tail} viewBox="0 0 7 4" width="21" height="12" shapeRendering="crispEdges" aria-hidden="true">
              <path d="M1 0h5v1h-1v1h-1v1h-1v-1h-1v-1h-1z" fill="#f4f4f4" />
              <path d="M0 0h1v1h1v1h1v1h1v1h-1v-1h-1v-1h-1v-1h-1zM6 0h1v1h-1v1h-1v1h-1v-1h1v-1h1z" fill="#0f1020" />
            </svg>
          </p>
        ) : null}
        <span className={styles.number} aria-hidden="true" data-testid="comic-number">
          {number}
        </span>
      </div>
      {words.kind === 'caption' ? (
        <p className={styles.caption}>
          {words.speaker ? <strong>{words.speaker}: </strong> : null}
          {words.text}
        </p>
      ) : null}
    </li>
  )
}

/**
 * A knowledge break: a short comic in the middle of a level. Four numbered
 * panels, a knowledge point, "Read as text" and the one yellow button.
 * Spec: design-reference/knowledge-breaks/README.md.
 */
export function KnowledgeBreak({ comic, levelNumber, levelTitle, steps, stepsBefore, next, onDone }: KnowledgeBreakProps) {
  const [asText, setAsText] = useState(false)

  return (
    <article className={styles.wrap} aria-labelledby="knowledge-break-title">
      <StepTrail total={steps} current="break" breakAfter={stepsBefore} label="Knowledge break" hideLabel />

      <header className={styles.head}>
        <h2 id="knowledge-break-title" className={styles.title}>
          {comic.title}
        </h2>
        <p className={styles.meta}>
          Level {levelNumber} · {levelTitle} · about 1 minute
        </p>
      </header>

      {asText ? (
        <ol className={styles.text} data-testid="comic-text">
          {comic.panels.map((panel, i) => (
            <li key={i}>{panelText(panel)}</li>
          ))}
        </ol>
      ) : (
        <ol className={styles.panels} data-testid="comic-panels">
          {comic.panels.map((panel, i) => (
            <Panel key={i} panel={panel} number={i + 1} />
          ))}
        </ol>
      )}

      <section className={styles.point} aria-labelledby="knowledge-point">
        <Icon name="star" size={36} className={styles.star} />
        <div className={styles.pointBody}>
          <h3 id="knowledge-point" className={styles.pointLabel}>
            Knowledge point
          </h3>
          <p className={styles.pointText}>{comic.point}</p>
        </div>
        <p className={styles.card}>Fact card {comic.card} collected</p>
      </section>

      <div className={styles.actions}>
        <button type="button" className={styles.textLink} onClick={() => setAsText((on) => !on)}>
          {asText ? 'Show the pictures' : 'Read as text'}
        </button>
        <p className={styles.next}>Next: {next}</p>
        <PixelButton onClick={onDone}>Back to the lesson</PixelButton>
      </div>
    </article>
  )
}
