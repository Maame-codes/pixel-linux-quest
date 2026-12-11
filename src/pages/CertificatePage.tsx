import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { getWorld } from '../content/worlds'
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
      void Promise.all([document.fonts.load('700 40px "Chakra Petch"'), document.fonts.ready]).then(draw, draw)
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
            <PixelButton onClick={() => void onSave()}>Save image</PixelButton>
            <ShareButton
              text={certificateShareText(data.worlds.length)}
              failedMessage="Could not copy. Try Save image instead!"
            />
          </div>
          {saveFailed ? (
            <p className={styles.error} role="alert">
              Could not save the image. Try a screenshot instead.
            </p>
          ) : null}

          <section className={styles.linkedin} aria-labelledby="linkedin-title">
            <h2 id="linkedin-title" className={styles.subtitle}>
              Add it to your LinkedIn profile
            </h2>
            <p className={styles.body}>
              The button opens LinkedIn&apos;s own form for adding a certification, in a new tab. If LinkedIn leaves
              the form empty, type in these details:
            </p>
            <dl className={styles.details}>
              <div>
                <dt>Name</dt>
                <dd>{CERTIFICATE_TITLE}</dd>
              </div>
              <div>
                <dt>Issuing organization</dt>
                <dd>{ISSUER_NAME}</dd>
              </div>
              <div>
                <dt>Issue date</dt>
                <dd>{data.issueMonth}</dd>
              </div>
              <div>
                <dt>Credential URL</dt>
                <dd>{SITE_URL}</dd>
              </div>
            </dl>
            <div className={styles.actions}>
              <PixelButton variant="secondary" href={data.linkedInUrl} aria-label="Add to LinkedIn (opens in a new tab)">
                Add to LinkedIn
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
      <PageHead
        title="Certificate"
        line={data ? 'A certificate of completion for finishing every world.' : undefined}
        aside={<Link to="/map" className={styles.plainLink}>Back to map</Link>}
      />

      {data ? (
        <div className={styles.column}>
          <div className={styles.pipRow}>
            <Pip size={64} mood="cheer" className="pip-bob" />
            <SpeechBubble label="Pip says">
              You finished every world. That took real work, and this certificate of completion is yours.
            </SpeechBubble>
          </div>

          <div className={styles.field}>
            <label htmlFor="certificate-name" className={styles.label}>
              Your name on the certificate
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
              Your name is kept only in this browser. It is not sent anywhere.
            </p>
          </div>

          <Certificate data={data} />
          <p className={styles.small}>{NOT_AN_EXAM}</p>
        </div>
      ) : (
        <div className={styles.column}>
          <div className={styles.pipRow}>
            <Pip size={64} className="pip-bob" />
            <SpeechBubble label="Pip says">
              Finish every world to earn your certificate of completion. Every level has to be cleared, so skipping
              ahead does not count.
            </SpeechBubble>
          </div>
          <ul className={styles.worlds}>
            {worlds.map((world) => {
              const info = getWorld(world.num)
              return (
                <li key={world.num} style={{ '--world': info?.color ?? 'var(--slate)' } as CSSProperties}>
                  {info ? <Icon name={info.icon} size={36} /> : null}
                  <span className={styles.worldName}>
                    World {world.num}, {world.name}
                  </span>
                  <span className={world.done ? styles.done : styles.count}>
                    {world.done ? <Icon name="check" size={24} /> : null}
                    {world.done ? 'Finished' : `${world.cleared} of ${world.total} levels cleared`}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className={styles.small}>{NOT_AN_EXAM}</p>
        </div>
      )}
    </Page>
  )
}
