import type { ShowMeView } from './showMe'
import styles from './ShowMeLink.module.css'

type ShowMeLinkProps = {
  view: ShowMeView
  onAsk: () => void
}

/**
 * The "Show me" link and what it reveals: the command, then one line on why
 * it works. Made to sit inside Pip's white bubble. The learner still types
 * the command.
 */
export function ShowMeLink({ view, onAsk }: ShowMeLinkProps) {
  if (view.kind === 'hidden') return null
  if (view.kind === 'offer') {
    return (
      <span className={styles.offer}>
        Stuck?{' '}
        <button type="button" className={styles.link} onClick={onAsk}>
          Show me
        </button>
      </span>
    )
  }
  const { answer, why } = view.solution
  return (
    <span className={styles.shown} role="status">
      <span className={styles.lead}>Type this:</span>
      <code className={styles.answer}>{answer}</code>
      {why ? <span className={styles.why}>{why}</span> : null}
    </span>
  )
}
