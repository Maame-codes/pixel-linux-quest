import { FeedbackLink } from '../components/FeedbackLink'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { PixelButton } from '../components/PixelButton'
import { getLevelsByWorld } from '../content/levels'
import { ROADMAP, STATE_TEXT, type RoadmapStop } from '../content/roadmap'
import { WORLDS } from '../content/worlds'
import styles from './RoadmapPage.module.css'

/** The six worlds of the Beginner tier, with how many can be played today. */
function BeginnerWorlds() {
  const open = WORLDS.filter((world) => getLevelsByWorld(world.num).length > 0)
  return (
    <div className={styles.worlds}>
      <ul className={styles.worldList} aria-label="The six worlds">
        {WORLDS.map((world) => {
          const playable = open.includes(world)
          return (
            <li key={world.num} className={styles.world} data-open={playable}>
              <Icon name={world.icon} size={36} mono={playable ? undefined : '#566c86'} />
              <span className={styles.worldName}>{world.name}</span>
              <span className={styles.worldState}>{playable ? 'Open' : 'Being built'}</span>
            </li>
          )
        })}
      </ul>
      <p className={styles.worldsLine}>
        {open.length} of {WORLDS.length} worlds are open today. The others are being built.
      </p>
    </div>
  )
}

function Stop({ stop }: { stop: RoadmapStop }) {
  const available = stop.state === 'available'
  return (
    <li className={styles.stop} data-stop={stop.id} data-state={stop.state}>
      <span className={styles.tile} style={{ borderColor: available ? stop.colour : undefined }}>
        <Icon name={stop.icon} size={48} mono={available ? undefined : '#566c86'} />
      </span>
      <div className={styles.words}>
        <div className={styles.nameRow}>
          <h3 className={styles.name}>{stop.name}</h3>
          <span className={styles.state}>
            {available ? <Icon name="check" size={20} /> : <Icon name="lock" size={20} />}
            {STATE_TEXT[stop.state]}
          </span>
        </div>
        <p className={styles.about}>{stop.about}</p>
        {stop.topics ? (
          <ul className={styles.topics} aria-label={`Topics of the ${stop.name}`}>
            {stop.topics.map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </ul>
        ) : null}
        {stop.id === 'beginner' ? <BeginnerWorlds /> : null}
        {available ? (
          <div className={styles.action}>
            <PixelButton to="/map">Go to the map</PixelButton>
          </div>
        ) : null}
      </div>
    </li>
  )
}

/** Roadmap: the Linux path in three tiers, then the roadmaps that come after it. */
export function RoadmapPage() {
  return (
    <Page>
      <PageHead title="Roadmap" line="Where Pixel Linux Quest is going. There are no dates: each part arrives when it is ready." />

      {ROADMAP.map((path) => (
        <section key={path.id} className={styles.path} aria-labelledby={`roadmap-${path.id}`}>
          <div className={styles.pathHead}>
            <h2 id={`roadmap-${path.id}`} className={styles.pathTitle}>
              {path.title}
            </h2>
            <p className={styles.pathLine}>{path.line}</p>
          </div>
          <ol className={styles.stops}>
            {path.stops.map((stop) => (
              <Stop key={stop.id} stop={stop} />
            ))}
          </ol>
        </section>
      ))}

      <section className={styles.ideas} aria-labelledby="roadmap-ideas">
        <h2 id="roadmap-ideas" className={styles.pathTitle}>
          Your ideas
        </h2>
        <p className={styles.about}>
          Is something missing, or is there a topic you want sooner? Tell us. Ideas from players shape what gets built.
        </p>
        <p className={styles.ideasLink}>
          <FeedbackLink />
        </p>
      </section>
    </Page>
  )
}
