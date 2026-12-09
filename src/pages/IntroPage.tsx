import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { StepTrail } from '../components/StepTrail'
import { INTRO_SCENES } from '../content/intro'
import { IntroArt } from '../game/IntroArt'
import { useProgress } from '../game/ProgressContext'
import styles from './IntroPage.module.css'

export function IntroPage() {
  const navigate = useNavigate()
  const { markIntroSeen } = useProgress()
  const [scene, setScene] = useState(0)

  const total = INTRO_SCENES.length
  const current = INTRO_SCENES[scene]
  const isLast = scene === total - 1

  function finish() {
    markIntroSeen()
    navigate('/map')
  }

  function next() {
    if (isLast) finish()
    else setScene((s) => s + 1)
  }

  return (
    <main className={styles.screen}>
      <div className={styles.stage}>
        <h1 className={styles.title}>The story of Linux</h1>

        <div className={styles.artFrame}>
          <IntroArt sceneId={current.id} />
        </div>

        <StepTrail total={total} current={scene} label={`Scene ${scene + 1} of ${total}`} className={styles.trail} />

        <div className={styles.speech}>
          <Pip size={72} mood={isLast ? 'cheer' : 'happy'} className="pip-bob" />
          <div className={styles.bubble} aria-live="polite">
            <SpeechBubble label="Pip says">
              <span className={styles.sceneText}>{current.text}</span>
            </SpeechBubble>
          </div>
        </div>

        <div className={styles.controls}>
          <button type="button" className={styles.skip} onClick={finish} aria-label="Skip the story">
            Skip
          </button>
          <div className={styles.rightControls}>
            <PixelButton
              variant="secondary"
              onClick={() => setScene((s) => Math.max(0, s - 1))}
              disabled={scene === 0}
            >
              Back
            </PixelButton>
            <PixelButton onClick={next}>{isLast ? 'Enter the map' : 'Next'}</PixelButton>
          </div>
        </div>
      </div>
    </main>
  )
}
