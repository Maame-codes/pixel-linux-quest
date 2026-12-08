import { useEffect, useState } from 'react'

import { PixelButton } from '../components/PixelButton'
import { browserShareEnv, shareOrCopy } from './share'
import styles from './ShareButton.module.css'

const SHARE_MESSAGES = {
  copied: 'Copied!',
  failed: 'Could not copy. Try a screenshot instead!',
} as const

type ShareButtonProps = {
  /** What to share or copy. */
  text: string
  variant?: 'primary' | 'secondary'
  /** Shown instead of the default when copying fails. */
  failedMessage?: string
}

/** SHARE: the share sheet on phones, the clipboard everywhere else, with a short status line. */
export function ShareButton({ text, variant = 'secondary', failedMessage }: ShareButtonProps) {
  const [message, setMessage] = useState<keyof typeof SHARE_MESSAGES | null>(null)
  useEffect(() => {
    if (!message) return
    const t = window.setTimeout(() => setMessage(null), 2500)
    return () => window.clearTimeout(t)
  }, [message])

  const onShare = async () => {
    const outcome = await shareOrCopy(text, browserShareEnv())
    if (outcome === 'copied' || outcome === 'failed') setMessage(outcome)
  }

  const shown = message === 'failed' && failedMessage ? failedMessage : message ? SHARE_MESSAGES[message] : ''

  return (
    <>
      <PixelButton onClick={() => void onShare()} variant={variant}>
        SHARE
      </PixelButton>
      <p className={styles.status} role="status">
        {shown}
      </p>
    </>
  )
}
