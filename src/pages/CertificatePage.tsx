import { useEffect, useRef, useState } from 'react'

import { Page } from '../components/Page'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import {
  CERTIFICATE_TITLE,
  ISSUER_NAME,
  MAX_NAME_LENGTH,
  NOT_AN_EXAM,
  certificateData,
  certificateShareText,
  cleanName,
  loadCertificateName,
  releasedWorlds,
  saveCertificateName,
  type CertificateData,
} from '../game/certificate'
import { CARD_H, CARD_SCALE, CARD_W } from '../game/pixelArt/worldCard'
import { drawCertificate } from '../game/pixelArt/certificate'
import { useProgress } from '../game/ProgressContext'
import { saveCanvas } from '../game/saveCanvas'
import { onSavedDataChanged } from '../game/savedData'
import { ShareButton } from '../game/ShareButton'
import { SITE_URL } from '../site'
import styles from './CertificatePage.module.css'

const SITE_SHOWN = SITE_URL.replace(/^https?:\/\//, '')

function Certificate({ data }: { data: CertificateData }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    let live = true
    const draw = () => {
      if (live) drawCertificate(ctx, { name: data.name, worlds: data.worlds, date: data.date, site: SITE_SHOWN })
    }
    draw()
    // The pixel font may still be loading: draw again once it is ready.
    if (typeof document.fonts?.load === 'function') {
      void Promise.all([document.fonts.load('40px "Press Start 2P"'), document.fonts.ready]).then(draw, draw)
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
    <>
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

      {data.name ? (
        <>
          <div className={styles.actions}>
            <PixelButton onClick={() => void onSave()}>SAVE IMAGE</PixelButton>
            <ShareButton
              text={certificateShareText(data.worlds.length)}
              failedMessage="Could not copy. Try SAVE IMAGE instead!"
            />
          </div>
          {saveFailed ? (
            <p className={styles.error} role="alert">
              Could not save the image. Try a screenshot instead.
            </p>
          ) : null}

          <section className={styles.linkedin} aria-labelledby="linkedin-title">
            <h2 id="linkedin-title" className={styles.subtitle}>
              ADD IT TO YOUR LINKEDIN PROFILE
            </h2>
            <p className={styles.body}>
              The button opens LinkedIn&apos;s own form for adding a certification, in a new tab. If LinkedIn leaves
              the form empty, type in these details:
            </p>
            <dl className={styles.details}>
              <dt>Name</dt>
              <dd>{CERTIFICATE_TITLE}</dd>
              <dt>Issuing organization</dt>
              <dd>{ISSUER_NAME}</dd>
              <dt>Issue date</dt>
              <dd>{data.issueMonth}</dd>
              <dt>Credential URL</dt>
              <dd>{SITE_URL}</dd>
            </dl>
            <div className={styles.actions}>
              <PixelButton variant="secondary" href={data.linkedInUrl} aria-label="ADD TO LINKEDIN (opens in a new tab)">
                ADD TO LINKEDIN
              </PixelButton>
            </div>
            <p className={styles.small}>Your name is not part of the link. You can add the saved image there yourself.</p>
          </section>
        </>
      ) : (
        <p className={styles.body} role="status">
          Type your name above to finish your certificate.
        </p>
      )}
    </>
  )
}

export function CertificatePage() {
  const { progress } = useProgress()
  const [name, setName] = useState(loadCertificateName)
  // Saved data cleared, or replaced by a save code: read the name again.
  useEffect(() => onSavedDataChanged(() => setName(loadCertificateName())), [])

  const data = certificateData(progress, name, new Date())
  const worlds = releasedWorlds(progress)

  const onName = (value: string) => {
    const clean = cleanName(value)
    setName(clean)
    saveCertificateName(clean)
  }

  return (
    <Page>
      <h1 className={styles.title}>CERTIFICATE</h1>

      {data ? (
        <div className={styles.panel}>
          <div className={styles.pipLine}>
            <Pip size={56} mood="cheer" />
            <p className={styles.body}>
              You finished every world. That took real work, and this certificate of completion is yours.
            </p>
          </div>

          <div className={styles.field}>
            <label htmlFor="certificate-name" className={styles.label}>
              YOUR NAME ON THE CERTIFICATE
            </label>
            <input
              id="certificate-name"
              className={styles.input}
              type="text"
              value={name}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="name"
              spellCheck={false}
              aria-describedby="certificate-name-note"
              onChange={(e) => onName(e.target.value)}
            />
            <p id="certificate-name-note" className={styles.small}>
              Your name is kept only in this browser. It is never sent anywhere.
            </p>
          </div>

          <Certificate data={data} />
          <p className={styles.small}>{NOT_AN_EXAM}</p>
        </div>
      ) : (
        <div className={styles.panel}>
          <div className={styles.pipLine}>
            <Pip size={56} />
            <p className={styles.body}>
              Finish every world to earn your certificate of completion. Every level has to be cleared, so skipping
              ahead does not count.
            </p>
          </div>
          <ul className={styles.worlds}>
            {worlds.map((world) => (
              <li key={world.num} className={world.done ? styles.done : undefined}>
                <span className={styles.worldName}>
                  World {world.num}, {world.name}
                </span>
                <span>{world.done ? 'Finished' : `${world.cleared} of ${world.total} levels cleared`}</span>
              </li>
            ))}
          </ul>
          <p className={styles.small}>{NOT_AN_EXAM}</p>
        </div>
      )}

      <div className={styles.actions}>
        <PixelButton variant="secondary" to="/map">
          BACK TO MAP
        </PixelButton>
      </div>
    </Page>
  )
}
