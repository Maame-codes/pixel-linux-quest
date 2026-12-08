import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { Markdown, type GlossaryLinkState } from '../components/Markdown'
import { Page } from '../components/Page'
import { PixelButton } from '../components/PixelButton'
import { GLOSSARY, glossaryId, searchGlossary } from '../content/glossary'
import styles from './GlossaryPage.module.css'

/** The level a glossary link was clicked in, if that is how the player got here. */
function lessonToReturnTo(state: unknown): string | null {
  const from = (state as Partial<GlossaryLinkState> | null)?.from
  return typeof from === 'string' && from.startsWith('/level/') ? from : null
}

/** Pip's glossary: Linux words in plain English. Lessons link here. */
export function GlossaryPage() {
  const location = useLocation()
  const [query, setQuery] = useState('')
  const wanted = decodeURIComponent(location.hash.replace(/^#/, ''))
  const backTo = lessonToReturnTo(location.state)
  const found = searchGlossary(query)

  // Arriving from a lesson link (/glossary#kernel): bring that word into view.
  useEffect(() => {
    if (!wanted) return
    const el = document.getElementById(wanted)
    if (!el) return
    el.scrollIntoView?.({ block: 'center' })
    el.focus({ preventScroll: true })
  }, [wanted])

  return (
    <Page>
      <div className={styles.head}>
        <h1 className={styles.title}>PIP'S GLOSSARY</h1>
        {backTo ? (
          <PixelButton to={backTo} variant="secondary">
            &lt; BACK TO THE LESSON
          </PixelButton>
        ) : null}
      </div>
      <p className={styles.lead}>
        Linux has a lot of new words. Here is what they mean, in plain English. Bold words in the lessons bring you
        here.
      </p>

      <div className={styles.search}>
        <label htmlFor="glossary-search" className={styles.label}>
          FIND A WORD
        </label>
        <input
          id="glossary-search"
          className={styles.input}
          type="search"
          value={query}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="kernel"
          onChange={(e) => setQuery(e.target.value)}
        />
        <p className={styles.count} role="status">
          {found.length === GLOSSARY.length
            ? `${GLOSSARY.length} words`
            : `${found.length} of ${GLOSSARY.length} words`}
        </p>
      </div>

      {found.length === 0 ? (
        <p className={styles.none}>Pip does not have that word yet. Try a shorter search.</p>
      ) : (
        <dl className={styles.list}>
          {found.map((entry) => {
            const id = glossaryId(entry.term)
            return (
              <div
                key={id}
                id={id}
                tabIndex={-1}
                className={id === wanted ? `${styles.entry} ${styles.wanted}` : styles.entry}
              >
                <dt className={styles.term}>{entry.term}</dt>
                <dd className={styles.meaning}>
                  <Markdown source={entry.meaning} />
                  {entry.also ? <p className={styles.also}>Also: {entry.also.join(', ')}</p> : null}
                </dd>
              </div>
            )
          })}
        </dl>
      )}
    </Page>
  )
}
