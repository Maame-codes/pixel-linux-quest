import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { ARCADE_GAMES, type ArcadeGame } from '../arcade/games'
import { getHighScore } from '../arcade/highScores'
import {
  QUICK_MINUTES,
  canStep,
  extendBreak,
  formatClock,
  hasTimer,
  isBreakOver,
  noTimer,
  setBreak,
  startingBreak,
  stepBreak,
  tickBreak,
  type BreakTimer,
} from '../arcade/breakTimer'
import { getSettings } from '../arcade/settings'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { cameFromLevel } from '../game/breakEntry'
import { useProgress } from '../game/ProgressContext'
import { resetNudgeClock } from '../game/nudgeClock'
import { questReturnPath } from '../game/returnTo'
import styles from './BreakRoomPage.module.css'

// Each cabinet has its own colour, in cabinet order (left to right).
const CABINET_COLOURS = ['#41a6f6', '#ef7d57', '#38b764', '#ffcd75', '#73eff7'] as const

/** A tiny pixel clock face for the break timer. */
function ClockIcon() {
  return (
    <svg className={styles.clockIcon} viewBox="0 0 9 9" width={27} height={27} aria-hidden="true">
      <path fill="#0f1020" d="M2 0h5v1H2zM1 1h1v1H1zM7 1h1v1H7zM0 2h1v5H0zM8 2h1v5H8zM1 7h1v1H1zM7 7h1v1H7zM2 8h5v1H2z" />
      <path fill="#f4f4f4" d="M2 1h5v1H2zM1 2h7v5H1zM2 7h5v1H2z" />
      <path fill="#b13e53" d="M4 2h1v3H4zM5 4h2v1H5z" />
    </svg>
  )
}

export function BreakRoomPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { progress } = useProgress()
  // From a level, the break starts with the "Break length" setting; from
  // anywhere else, with no timer. Changes last for this visit only.
  const [timer, setTimer] = useState<BreakTimer>(() =>
    startingBreak(cameFromLevel(location.state), getSettings().breakMinutes),
  )
  const [open, setOpen] = useState<ArcadeGame | null>(null)
  const [roundRunning, setRoundRunning] = useState(false)
  const [, setScoresVersion] = useState(0)
  const gameRef = useRef<HTMLDivElement>(null)

  // A break resets the "you have been at it a while" clock.
  useEffect(() => {
    resetNudgeClock()
  }, [])

  // Count down once a second while the tab is visible.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setTimer((t) => tickBreak(t, 1000))
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const timeUp = isBreakOver(timer)
  const showPrompt = timeUp && !roundRunning

  const backToQuest = useCallback(() => navigate(questReturnPath(progress)), [navigate, progress])

  function openGame(game: ArcadeGame) {
    if (!game.Play || timeUp) return
    setOpen(game)
    window.setTimeout(() => gameRef.current?.scrollIntoView?.({ block: 'start' }), 0)
  }

  const onRoundStart = useCallback(() => setRoundRunning(true), [])
  const onRoundEnd = useCallback(() => {
    setRoundRunning(false)
    setScoresVersion((v) => v + 1)
  }, [])

  const prompt = (
    <div className={styles.prompt} role="status">
      <Pip size={56} />
      <div className={styles.promptBody}>
        <p className={styles.promptText}>Ready to jump back in?</p>
        <p className={styles.promptSub}>Or take a few more minutes, or carry on with no timer.</p>
        <div className={styles.promptButtons}>
          <PixelButton variant="secondary" onClick={backToQuest}>
            Back to my quest
          </PixelButton>
          {QUICK_MINUTES.map((m) => (
            <PixelButton
              key={m}
              variant="secondary"
              onClick={() => setTimer((t) => extendBreak(t, m))}
              aria-label={`${m} more minutes`}
            >
              +{m}
            </PixelButton>
          ))}
          <PixelButton variant="secondary" onClick={() => setTimer(noTimer())}>
            No timer
          </PixelButton>
        </div>
      </div>
    </div>
  )

  const clockText = hasTimer(timer) ? formatClock(timer.remainingMs) : null
  const controls = (
    <div className={styles.timerBar} role="group" aria-label="Break timer">
      {clockText !== null ? (
        <>
          <button
            type="button"
            className={styles.step}
            onClick={() => setTimer((t) => stepBreak(t, -1))}
            disabled={!canStep(timer, -1)}
            aria-label="One minute less"
          >
            -
          </button>
          <div className={styles.clock} role="timer" aria-label={`Break time left: ${clockText}`}>
            <ClockIcon />
            <span className={styles.clockText}>{clockText}</span>
          </div>
          <button
            type="button"
            className={styles.step}
            onClick={() => setTimer((t) => stepBreak(t, 1))}
            disabled={!canStep(timer, 1)}
            aria-label="One minute more"
          >
            +
          </button>
          <div className={styles.quick}>
            {QUICK_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                className={styles.quickBtn}
                onClick={() => setTimer(setBreak(m))}
                aria-label={`${m} minutes`}
              >
                {m}
              </button>
            ))}
            <button type="button" className={styles.quickBtn} onClick={() => setTimer(noTimer())}>
              No timer
            </button>
          </div>
        </>
      ) : (
        <PixelButton variant="secondary" onClick={() => setTimer(setBreak(getSettings().breakMinutes))}>
            Set a timer
          </PixelButton>
      )}
    </div>
  )

  const Play = open?.Play ?? null

  return (
    <Page>
      <PageHead
        title="Break room"
        line="A short breather. Play a round or two, then hop back into your quest. Your progress is safe."
        aside={controls}
      />

      {showPrompt ? prompt : null}

      <section className={styles.room} aria-label="Games">
        <ul className={styles.games}>
          {ARCADE_GAMES.map((game, i) => {
            const playable = Boolean(game.Play) && !timeUp
            return (
              <li
                key={game.id}
                className={open?.id === game.id ? `${styles.game} ${styles.gameOpen}` : styles.game}
                data-game={game.id}
              >
                <Icon name="cab" size={120} colour={CABINET_COLOURS[i % CABINET_COLOURS.length]} className={styles.cabinet} />
                <h2 className={styles.gameName}>{game.name}</h2>
                <p className={styles.gameBlurb}>{game.blurb}</p>
                <p className={styles.gameBest}>
                  {game.Play ? (
                    <>
                      <Icon name="star" size={24} />
                      High score {getHighScore(game.id)}
                    </>
                  ) : (
                    'Coming soon'
                  )}
                </p>
                <PixelButton
                  variant="secondary"
                  onClick={() => openGame(game)}
                  disabled={!playable}
                  aria-label={`Play ${game.name}`}
                  className={styles.play}
                >
                  Play
                </PixelButton>
              </li>
            )
          })}
        </ul>
        <div className={styles.dozing} role="img" aria-label="Pip is dozing in the corner">
          <span className={styles.zzz} aria-hidden="true">
            z z z
          </span>
          <Pip size={88} title="" />
        </div>
      </section>

      <div ref={gameRef}>
        {Play && open ? (
          <Play
            key={open.id}
            onRoundStart={onRoundStart}
            onRoundEnd={onRoundEnd}
            afterRound={timeUp ? prompt : undefined}
            onClose={() => {
              setOpen(null)
              setRoundRunning(false)
            }}
          />
        ) : null}
      </div>

      <div>
        <PixelButton onClick={backToQuest}>Back to my quest</PixelButton>
      </div>
    </Page>
  )
}
