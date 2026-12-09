import { Page } from '../components/Page'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { WorldCard } from '../components/WorldCard'
import { getLevelsByWorld, LEVELS } from '../content/levels'
import { WORLDS } from '../content/worlds'
import { PRACTISABLE } from '../content/practice'
import { IntroArt } from '../game/IntroArt'
import { Pip } from '../components/Pip'
import { certificateEarned } from '../game/certificate'
import { dueCommands, syncReview } from '../game/review'
import { loadWeakSpots, PRACTICE_THRESHOLD, weakestCommands, weakTotal } from '../game/weakSpots'
import { useProgress } from '../game/ProgressContext'
import { canSkipTo } from '../game/skipAhead'
import {
  badges,
  completedCount,
  earnedXp,
  nextLevelInWorld,
  nextPlayableLevel,
  worldClearedCount,
  unlockedCommands,
  worldStatus,
} from '../game/progress'
import styles from './MapPage.module.css'

export function MapPage() {
  const { progress } = useProgress()

  const cleared = completedCount(progress)
  const xp = earnedXp(progress)
  const badgeCount = badges(progress).filter((b) => b.earned).length

  const next = nextPlayableLevel(progress)
  const continueHref = next ? `/level/${next}` : `/level/${LEVELS[0].id}`
  const continueLabel = cleared > 0 || progress.skippedTo > 0 ? 'CONTINUE' : 'START LEVEL 1'

  const totalLevels = WORLDS.reduce((n, w) => n + w.levelCount, 0)

  // Weak spots: mistakes with commands the player has unlocked and can practise.
  const eligible = unlockedCommands(progress).filter((c) => PRACTISABLE.includes(c))
  const weakCounts = loadWeakSpots()
  const showPractice = weakTotal(weakCounts, eligible) >= PRACTICE_THRESHOLD
  const weakNames = weakestCommands(weakCounts, eligible).slice(0, 3)

  // Spaced review: commands learned 1, 3 or 7 days ago that are due for a quick task.
  const now = new Date()
  const reviewDue = dueCommands(syncReview(progress, now), now)

  return (
    <Page>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className={styles.kicker}>YOUR QUEST</p>
          <h1 className={styles.headline}>Learn Linux one level at a time.</h1>
          <p className={styles.blurb}>
            Type real commands in a pocket terminal, clear quests, earn XP and unlock new worlds.
            Nothing to install, just you, Pip and the shell.
          </p>
          <div className={styles.heroButtons}>
            <PixelButton to={continueHref}>{continueLabel}</PixelButton>
            <PixelButton to="/daily" variant="secondary">
              DAILY TERMINAL
            </PixelButton>
            <PixelButton to="/explain" variant="secondary">
              EXPLAIN A COMMAND
            </PixelButton>
            <PixelButton to="/glossary" variant="secondary">
              GLOSSARY
            </PixelButton>
            <PixelButton to="/recap" variant="secondary">
              RECAPS
            </PixelButton>
            <PixelButton to="/spellbook" variant="secondary">
              SPELLBOOK
            </PixelButton>
            <PixelButton to="/sandbox" variant="secondary">
              FREE PLAY SANDBOX
            </PixelButton>
            <PixelButton to="/intro" variant="secondary">
              REPLAY STORY
            </PixelButton>
          </div>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statNum}>{xp}</span>
              <span className={styles.statLabel}>XP earned</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statNum}>{cleared}</span>
              <span className={styles.statLabel}>levels cleared</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statNum}>{badgeCount}</span>
              <span className={styles.statLabel}>badges</span>
            </div>
          </div>
        </div>

        <div className={styles.heroArt}>
          <div className={styles.artFrame}>
            <IntroArt sceneId="your-turn" />
          </div>
          <SpeechBubble>Hi, I’m Pip! Pick a world and let’s dig in.</SpeechBubble>
        </div>
      </section>

      {certificateEarned(progress) ? (
        <section className={styles.practice} aria-labelledby="certificate-title">
          <Pip size={56} mood="cheer" />
          <div className={styles.practiceText}>
            <h2 id="certificate-title" className={styles.practiceTitle}>
              YOUR CERTIFICATE IS READY
            </h2>
            <p className={styles.practiceBody}>
              You finished every world. Put your name on your certificate of completion, then save or share it.
            </p>
          </div>
          <PixelButton to="/certificate">GET CERTIFICATE</PixelButton>
        </section>
      ) : null}

      {reviewDue.length > 0 ? (
        <section className={styles.practice} aria-labelledby="review-title">
          <Pip size={56} />
          <div className={styles.practiceText}>
            <h2 id="review-title" className={styles.practiceTitle}>
              REVIEW DUE
            </h2>
            <p className={styles.practiceBody}>
              {reviewDue.length === 1
                ? `One command you learned is ready for a quick review: ${reviewDue[0]}.`
                : `${reviewDue.length} commands you learned are ready for a quick review: ${reviewDue.slice(0, 3).join(', ')}${reviewDue.length > 3 ? ' and more' : ''}.`}{' '}
              One short task each.
            </p>
          </div>
          <PixelButton to="/review">START REVIEW</PixelButton>
        </section>
      ) : null}

      {showPractice ? (
        <section className={styles.practice} aria-labelledby="practice-title">
          <Pip size={56} />
          <div className={styles.practiceText}>
            <h2 id="practice-title" className={styles.practiceTitle}>
              PRACTICE YOUR WEAK SPOTS
            </h2>
            <p className={styles.practiceBody}>
              A few commands tripped you up: {weakNames.join(', ')}. A quick round of short tasks will help them stick.
            </p>
          </div>
          <PixelButton to="/practice">START PRACTICE</PixelButton>
        </section>
      ) : null}

      <section className={styles.mapSection}>
        <div className={styles.mapHead}>
          <h2 className={styles.mapTitle}>WORLD MAP</h2>
          <span className={styles.mapMeta}>
            {WORLDS.length} worlds, {totalLevels} levels, a boss at the end of each world from World 3
          </span>
        </div>
        <div className={styles.grid}>
          {WORLDS.map((world) => {
            const status = worldStatus(progress, world.num)
            const worldLevels = getLevelsByWorld(world.num)
            let actionHref: string | null = null
            if (status === 'done') actionHref = `/level/${worldLevels[0].id}`
            else if (status === 'current') {
              const nextId = nextLevelInWorld(progress, world.num)
              actionHref = nextId ? `/level/${nextId}` : null
            }
            return (
              <WorldCard
                key={world.num}
                world={world}
                status={status}
                cleared={worldClearedCount(progress, world.num)}
                actionHref={actionHref}
                skipHref={canSkipTo(progress, world.num) ? `/skip/${world.num}` : null}
              />
            )
          })}
        </div>
      </section>
    </Page>
  )
}
