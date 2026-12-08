import { Fragment, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { findGlossaryEntry, glossaryId } from '../content/glossary'
import styles from './Markdown.module.css'

// A deliberately tiny markdown renderer for the short lesson text we author:
// blank-line-separated paragraphs, "- " bullet lists, `inline code` and **bold**.
// No third-party dependency; we control the syntax used in lessons.
// With `glossary`, a **bold** word that is in Pip's glossary links to its entry.

/** Router state sent with a glossary link, so the glossary can offer the way back. */
export type GlossaryLinkState = { from: string }

function GlossaryLink({ id, children }: { id: string; children: ReactNode }) {
  const { pathname } = useLocation()
  const state: GlossaryLinkState = { from: pathname }
  return (
    <Link to={`/glossary#${id}`} state={state} className={styles.term} title="Look it up in the glossary">
      {children}
    </Link>
  )
}

function renderInline(text: string, keyBase: string, glossary: boolean): ReactNode[] {
  const nodes: ReactNode[] = []
  // Split on code spans first so ** inside code is left literal.
  const codeParts = text.split(/(`[^`]+`)/g)
  codeParts.forEach((part, ci) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      nodes.push(
        <code key={`${keyBase}-c${ci}`} className={styles.code}>
          {part.slice(1, -1)}
        </code>,
      )
      return
    }
    const boldParts = part.split(/(\*\*[^*]+\*\*)/g)
    boldParts.forEach((bp, bi) => {
      if (bp.startsWith('**') && bp.endsWith('**') && bp.length >= 4) {
        const word = bp.slice(2, -2)
        const key = `${keyBase}-c${ci}-b${bi}`
        const entry = glossary ? findGlossaryEntry(word) : null
        nodes.push(
          entry ? (
            <GlossaryLink key={key} id={glossaryId(entry.term)}>
              <strong>{word}</strong>
            </GlossaryLink>
          ) : (
            <strong key={key}>{word}</strong>
          ),
        )
      } else if (bp) {
        nodes.push(<Fragment key={`${keyBase}-c${ci}-t${bi}`}>{bp}</Fragment>)
      }
    })
  })
  return nodes
}

type MarkdownProps = {
  source: string
  className?: string
  /** Link bold glossary words to their entry (needs a router around it). */
  glossary?: boolean
}

export function Markdown({ source, className, glossary = false }: MarkdownProps) {
  const blocks = source.split(/\n\s*\n/)
  const cls = [styles.md, className].filter(Boolean).join(' ')
  return (
    <div className={cls}>
      {blocks.map((block, bi) => {
        const lines = block.split('\n')
        const isList = lines.every((l) => l.trim().startsWith('- '))
        if (isList) {
          return (
            <ul key={bi} className={styles.list}>
              {lines.map((l, li) => (
                <li key={li}>{renderInline(l.trim().slice(2), `b${bi}-l${li}`, glossary)}</li>
              ))}
            </ul>
          )
        }
        return (
          <p key={bi} className={styles.p}>
            {renderInline(block, `b${bi}`, glossary)}
          </p>
        )
      })}
    </div>
  )
}
