import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useProgress } from '../game/ProgressContext'
import { buildSearchIndex, resultCountText, searchIndex, type SearchResult } from '../game/siteSearch'
import { Icon } from './Icon'
import styles from './SiteSearch.module.css'

/**
 * The search box in the top menu: levels, commands and glossary words. A
 * combobox with a list of results under it. The focus stays in the box: the
 * arrow keys move through the results, Enter opens one, and Escape, a click
 * outside or leaving the box closes the list. What is typed lives in this
 * component only: it is never saved, sent or put in the address.
 */
export function SiteSearch({ className }: { className?: string }) {
  const { progress } = useProgress()
  const navigate = useNavigate()
  const location = useLocation()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const index = useMemo(() => buildSearchIndex(progress), [progress])
  const results = useMemo(() => searchIndex(index, query), [index, query])
  const asked = query.trim() !== ''
  const showing = open && asked
  const current: SearchResult | undefined = showing ? results[active] : undefined
  const optionId = (i: number) => `${listId}-option-${i}`

  const close = () => {
    setQuery('')
    setOpen(false)
    setActive(0)
  }

  // Going to another page empties the box.
  const [at, setAt] = useState(location.key)
  if (at !== location.key) {
    setAt(location.key)
    close()
  }

  // A click, a touch or the focus going somewhere else closes the list.
  useEffect(() => {
    if (!showing) return
    const onOutside = (e: Event) => {
      if (wrapRef.current && e.target instanceof Node && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    window.addEventListener('mousedown', onOutside)
    window.addEventListener('touchstart', onOutside)
    window.addEventListener('focusin', onOutside)
    return () => {
      window.removeEventListener('mousedown', onOutside)
      window.removeEventListener('touchstart', onOutside)
      window.removeEventListener('focusin', onOutside)
    }
  }, [showing])

  // The result the arrow keys are on stays in view.
  useEffect(() => {
    if (current) document.getElementById(`${listId}-option-${active}`)?.scrollIntoView?.({ block: 'nearest' })
  }, [current, active, listId])

  const go = (result: SearchResult) => {
    close()
    navigate(result.to)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      // With nothing typed, Escape is left for the menu the box sits in.
      if (!asked) return
      e.preventDefault()
      e.stopPropagation()
      close()
      return
    }
    if (!asked) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) {
        setOpen(true)
        return
      }
      if (results.length === 0) return
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (i + step + results.length) % results.length)
    } else if (e.key === 'Enter') {
      if (current) {
        e.preventDefault()
        go(current)
      }
    }
  }

  return (
    <div className={className ? `${styles.search} ${className}` : styles.search} role="search" ref={wrapRef}>
      <input
        className={styles.input}
        type="text"
        role="combobox"
        aria-label="Search"
        aria-autocomplete="list"
        aria-expanded={showing && results.length > 0}
        aria-controls={listId}
        aria-activedescendant={current ? optionId(active) : undefined}
        placeholder="Search"
        value={query}
        maxLength={40}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
          setActive(0)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <p className="sr-only" aria-live="polite" data-testid="search-count">
        {showing ? resultCountText(results.length) : ''}
      </p>
      <div className={styles.popup} hidden={!showing}>
        <ul id={listId} className={styles.list} role="listbox" aria-label="Search results" hidden={results.length === 0}>
          {results.map((result, i) => (
            <li
              key={result.id}
              id={optionId(i)}
              role="option"
              aria-selected={i === active}
              className={i === active ? `${styles.option} ${styles.optionActive}` : styles.option}
              // The focus stays in the search box.
              onMouseDown={(e) => e.preventDefault()}
              onMouseMove={() => setActive(i)}
              onClick={() => go(result)}
            >
              <span className={styles.kind}>{result.kind}</span>
              <span className={result.kind === 'Command' ? `${styles.title} ${styles.code}` : styles.title}>
                {result.title === '???' ? (
                  <>
                    <span aria-hidden="true">???</span>
                    <span className="sr-only">A locked command</span>
                  </>
                ) : (
                  result.title
                )}
              </span>
              {result.locked ? (
                <span className={styles.lock}>
                  <Icon name="lock" size={24} />
                  Locked
                </span>
              ) : null}
              <span className={styles.line}>{result.line}</span>
            </li>
          ))}
        </ul>
        {results.length === 0 ? (
          <p className={styles.none} aria-hidden="true">
            No results
          </p>
        ) : null}
      </div>
    </div>
  )
}
