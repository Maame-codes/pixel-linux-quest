import { useState } from 'react'

import { Markdown } from '../components/Markdown'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { StepTrail } from '../components/StepTrail'
import { clearLessonPlace, loadLessonPlace, saveLessonPlace } from './lessonPlace'
import { useStepTop } from './useStepTop'
import styles from './LessonPages.module.css'

type LessonPagesProps = {
  pages: string[]
  /** Label of the button on the final page, e.g. "START QUEST". */
  finishLabel: string
  onFinish: () => void
  /** Remember the page under this id while the learner looks up a word. */
  levelId?: string
  /** The world's colour, for the current square of the step trail. */
  colour?: string
  /** In a level made of tasks the level's own trail is above: say the page in words, with no second trail. */
  plainCount?: boolean
}

const PIP_LINES = [
  'One idea at a time. You’ve got this!',
  'Still with me? Let’s keep going.',
  'Almost ready for the quest!',
]

export function LessonPages({ pages, finishLabel, onFinish, levelId, colour, plainCount = false }: LessonPagesProps) {
  const [page, setPageState] = useState(() => (levelId ? loadLessonPlace(levelId, pages.length) : 0))
  const setPage = (change: (p: number) => number) => {
    const to = change(page)
    if (levelId) saveLessonPlace(levelId, to)
    setPageState(to)
  }
  const finish = () => {
    if (levelId) clearLessonPlace(levelId)
    onFinish()
  }
  const isLast = page === pages.length - 1
  // A new lesson page starts in view, also after a long page on a phone.
  const top = useStepTop<HTMLDivElement>(page)

  return (
    <div className={styles.wrap} ref={top}>
      <h2 className="sr-only">The lesson</h2>
      {plainCount ? (
        <p className={styles.count}>
          Read, page {page + 1} of {pages.length}
        </p>
      ) : (
        <StepTrail total={pages.length} current={page} label={`The lesson, ${page + 1} of ${pages.length}`} colour={colour} />
      )}

      <div className={styles.text}>
        <Markdown source={pages[page]} glossary />
      </div>

      <div className={styles.pipRow}>
        <Pip size={64} mood="happy" className="pip-bob" />
        <SpeechBubble label="Pip says">{PIP_LINES[Math.min(page, PIP_LINES.length - 1)]}</SpeechBubble>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.back}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={page === 0}
        >
          Back
        </button>
        {isLast ? (
          <PixelButton onClick={finish}>{finishLabel}</PixelButton>
        ) : (
          <PixelButton onClick={() => setPage((p) => Math.min(pages.length - 1, p + 1))}>Next</PixelButton>
        )}
      </div>
    </div>
  )
}
