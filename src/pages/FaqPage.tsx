import { Link } from 'react-router-dom'

import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { FAQ, type FaqBlock } from '../content/faq'
import { faqParts } from '../game/faqText'
import styles from './FaqPage.module.css'

/** One line of answer text, with its bold words and links. */
function Line({ text }: { text: string }) {
  return (
    <>
      {faqParts(text).map((part, i) => {
        if (part.kind === 'text') return part.text
        if (part.kind === 'strong') return <strong key={i}>{part.text}</strong>
        if (part.kind === 'page') {
          return (
            <Link key={i} to={part.to}>
              {part.text}
            </Link>
          )
        }
        return (
          <a key={i} href={part.href} target="_blank" rel="noopener noreferrer">
            {part.text}
            <span className="sr-only"> (opens GitHub in a new tab)</span>
          </a>
        )
      })}
    </>
  )
}

function Block({ block }: { block: FaqBlock }) {
  if (typeof block === 'string') {
    return (
      <p className={styles.text}>
        <Line text={block} />
      </p>
    )
  }
  return (
    <ol className={styles.steps}>
      {block.steps.map((step) => (
        <li key={step}>
          <Line text={step} />
        </li>
      ))}
    </ol>
  )
}

/** FAQ: the questions people ask, each as a heading with its answer under it. */
export function FaqPage() {
  return (
    <Page>
      <PageHead title="FAQ" line="Short answers to common questions about Pixel Linux Quest." />
      <div className={styles.list}>
        {FAQ.map((entry) => (
          <section key={entry.id} className={styles.entry} aria-labelledby={`faq-${entry.id}`}>
            <h2 id={`faq-${entry.id}`} className={styles.question}>
              {entry.question}
            </h2>
            {entry.answer.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </section>
        ))}
      </div>
    </Page>
  )
}
