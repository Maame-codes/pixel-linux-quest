import { useEffect, useId, useState } from 'react'

import { PixelButton } from '../../components/PixelButton'
import styles from '../BuilderPage.module.css'

type BuiltFileProps = {
  /** "Level file" or "Test file". */
  name: string
  /** Where it goes in the project. */
  path: string
  text: string
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** One generated file: where it goes, its text in a box that scrolls on its own, and Copy. */
export function BuiltFile({ name, path, text }: BuiltFileProps) {
  const id = useId()
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!status) return
    const t = window.setTimeout(() => setStatus(''), 4000)
    return () => window.clearTimeout(t)
  }, [status])

  const onCopy = async () => {
    setStatus((await copy(text)) ? 'Copied.' : 'Could not copy. Select the text in the box and copy it yourself.')
  }

  return (
    <div className={styles.built}>
      <label htmlFor={id} className={styles.label}>
        {name}: <code className={styles.path}>{path}</code>
      </label>
      <textarea
        id={id}
        className={styles.code}
        readOnly
        wrap="off"
        rows={Math.min(22, text.split('\n').length)}
        spellCheck={false}
        value={text}
      />
      <div className={styles.copyRow}>
        <PixelButton variant="secondary" onClick={() => void onCopy()}>
          Copy {name.toLowerCase()}
        </PixelButton>
        <p className={styles.status} role="status">
          {status}
        </p>
      </div>
    </div>
  )
}
