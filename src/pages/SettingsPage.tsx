import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

import { BREAK_CHOICES, NUDGE_CHOICES, TEXT_SIZES, useSetting, type TextSize } from '../arcade/settings'
import { FeedbackLink } from '../components/FeedbackLink'
import { InstallSettings } from '../components/InstallSettings'
import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { PixelButton } from '../components/PixelButton'
import { SaveCodeSettings } from '../components/SaveCodeSettings'
import { Choice, ClearData, Toggle } from '../components/SettingsControls'
import { settingsBack } from '../game/settingsReturn'
import styles from './SettingsPage.module.css'

const TEXT_SIZE_NAMES: Record<TextSize, string> = { normal: 'Normal', large: 'Large', xlarge: 'Extra large' }

type GroupId = 'breaks' | 'sound' | 'reading' | 'progress'

/** How long the "Saved" note stays next to a group's heading. */
const SAVED_NOTE_MS = 2500

/** While this page is shown, ask search engines not to list it. */
function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])
}

function Group({
  id,
  title,
  line,
  saved,
  children,
}: {
  id: GroupId
  title: string
  line: string
  saved: boolean
  children: ReactNode
}) {
  return (
    <section className={styles.group} aria-labelledby={`settings-${id}`}>
      <div className={styles.groupHead}>
        <h2 id={`settings-${id}`} className={styles.groupTitle}>
          {title}
        </h2>
        {/* Seen only: the words are announced by the status line of the page. */}
        {saved ? (
          <span className={styles.saved} aria-hidden="true">
            Saved
          </span>
        ) : null}
      </div>
      <p className={styles.groupLine}>{line}</p>
      <div className={styles.controls}>{children}</div>
    </section>
  )
}

/**
 * The settings, on a page of their own. Every change applies and is saved at
 * once (src/arcade/settings.ts, as before); a quiet "Saved" says so.
 */
export function SettingsPage() {
  useNoIndex()
  const location = useLocation()
  const back = settingsBack(location.state)

  const [sound, setSound] = useSetting('sound')
  const [nudgeMinutes, setNudgeMinutes] = useSetting('nudgeMinutes')
  const [breakMinutes, setBreakMinutes] = useSetting('breakMinutes')
  const [bossTimer, setBossTimer] = useSetting('bossTimer')
  const [textSize, setTextSize] = useSetting('textSize')
  const [reduceMotion, setReduceMotion] = useSetting('reduceMotion')

  // The "Saved" note: shown beside the group that changed, and said once by the status line.
  const [savedGroup, setSavedGroup] = useState<GroupId | null>(null)
  const [announce, setAnnounce] = useState('')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  function saving<T>(group: GroupId, set: (value: T) => void) {
    return (value: T) => {
      set(value)
      setSavedGroup(group)
      // Empty first, so the same word is announced again for the next change.
      setAnnounce('')
      window.setTimeout(() => setAnnounce('Saved'), 50)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setSavedGroup(null), SAVED_NOTE_MS)
    }
  }

  return (
    <Page>
      <PageHead
        title="Settings"
        line="Changes apply straight away and are saved in this browser."
        aside={
          <PixelButton to={back.to} variant="secondary">
            {back.label}
          </PixelButton>
        }
      />
      <p className="sr-only" role="status" data-testid="settings-saved">
        {announce}
      </p>

      <div className={styles.groups}>
        <Group id="breaks" title="Breaks" line="When Pip suggests a break, and how long a break lasts." saved={savedGroup === 'breaks'}>
          <Choice
            label="Break reminder every"
            choices={NUDGE_CHOICES}
            value={nudgeMinutes}
            onChange={saving('breaks', setNudgeMinutes)}
            text={(m) => (m === 0 ? 'Off' : String(m))}
            spoken={(m) => (m === 0 ? 'Off' : `${m} minutes`)}
          />
          <p className={styles.unit} aria-hidden="true">
            {nudgeMinutes === 0 ? 'No reminders' : `Every ${nudgeMinutes} minutes in levels`}
          </p>
          <Choice
            label="Break length"
            choices={BREAK_CHOICES}
            value={breakMinutes}
            onChange={saving('breaks', setBreakMinutes)}
            text={(m) => String(m)}
            spoken={(m) => `${m} minutes`}
          />
          <p className={styles.unit} aria-hidden="true">
            {breakMinutes} minutes, for breaks taken from a level
          </p>
        </Group>

        <Group id="sound" title="Sound and timers" line="Beeps and tunes, and the countdown on boss levels." saved={savedGroup === 'sound'}>
          <Toggle label="Sound" on={sound} onChange={saving('sound', setSound)} />
          <Toggle label="Boss level timer" on={bossTimer} onChange={saving('sound', setBossTimer)} />
        </Group>

        <Group id="reading" title="Reading and motion" line="Bigger text, and less movement on the screen." saved={savedGroup === 'reading'}>
          <Choice
            label="Text size"
            choices={TEXT_SIZES}
            value={textSize}
            onChange={saving('reading', setTextSize)}
            text={(s) => TEXT_SIZE_NAMES[s]}
            spoken={(s) => TEXT_SIZE_NAMES[s]}
          />
          <Toggle label="Reduce motion" on={reduceMotion} onChange={saving('reading', setReduceMotion)} />
        </Group>

        <Group id="progress" title="Your progress" line="Move your progress to another device with a save code, or start again." saved={false}>
          <SaveCodeSettings />
          <InstallSettings />
          <p className={styles.privacy}>
            Your progress is saved only in your browser. We count anonymous page visits to see how many people use the site.
          </p>
          <FeedbackLink className={styles.feedback} />
          <div className={styles.clear}>
            <ClearData />
          </div>
        </Group>
      </div>
    </Page>
  )
}
