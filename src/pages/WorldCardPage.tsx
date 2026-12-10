import { Link, useParams } from 'react-router-dom'

import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { getLevelsByWorld } from '../content/levels'
import { getWorld } from '../content/worlds'
import { useProgress } from '../game/ProgressContext'
import { worldClearedCount } from '../game/progress'
import { worldCardData, worldFinishedOn } from '../game/worldCard'
import { WorldCompleteCard } from '../game/WorldCompleteCard'
import styles from './WorldCardPage.module.css'

/** /card/N: the card of a world the player has cleared, to look at, save or share again. */
export function WorldCardPage() {
  const { world: param } = useParams<{ world: string }>()
  const { progress } = useProgress()
  const num = param && /^[1-9]$/.test(param) ? Number(param) : 0
  const world = getWorld(num)
  const total = getLevelsByWorld(num).length
  const back = (
    <Link to="/badges" className={styles.plainLink}>
      Back to badges
    </Link>
  )

  if (!world || total === 0) {
    return (
      <Page>
        <PageHead title="World card" line="There is no card for this world yet." aside={back} />
      </Page>
    )
  }

  const finished = worldFinishedOn(progress, num, new Date())
  const card = finished ? worldCardData(num, finished) : null

  return (
    <Page>
      <PageHead
        title={`${world.name} card`}
        line={card ? `A fun card for clearing World ${num}. Save it or share it.` : undefined}
        icon={<Icon name={world.icon} size={36} />}
        aside={back}
      />
      {card ? (
        <WorldCompleteCard data={card} announce={false} />
      ) : (
        <div className={styles.column}>
          <div className={styles.pipRow}>
            <Pip size={64} className="pip-bob" />
            <SpeechBubble label="Pip says">
              Clear every level of {world.name} to get its card. You have cleared {worldClearedCount(progress, num)}{' '}
              of {total} so far. Skipping ahead does not count.
            </SpeechBubble>
          </div>
          <div>
            <PixelButton to="/map">Go to the map</PixelButton>
          </div>
        </div>
      )}
    </Page>
  )
}
