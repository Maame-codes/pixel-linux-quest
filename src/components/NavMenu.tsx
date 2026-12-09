import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

import type { NavLinkItem } from './navItems'
import styles from './SiteHeader.module.css'

type NavMenuProps = {
  label: string
  items: readonly NavLinkItem[]
  /** The player is on one of this menu's pages: yellow underline. */
  current: boolean
}

/**
 * A top menu entry that opens a small menu of links. A button with
 * aria-expanded and a list of links: Enter, Space or a tap opens it, the arrow
 * keys walk the links, and Escape, a click outside or leaving it closes it.
 */
export function NavMenu({ label, items, current }: NavMenuProps) {
  const [open, setOpen] = useState(false)
  const listId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const location = useLocation()

  // Going to another page closes the menu.
  const [at, setAt] = useState(location.key)
  if (at !== location.key) {
    setAt(location.key)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onOutside = (e: Event) => {
      if (wrapRef.current && e.target instanceof Node && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onOutside)
    window.addEventListener('touchstart', onOutside)
    window.addEventListener('focusin', onOutside)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onOutside)
      window.removeEventListener('touchstart', onOutside)
      window.removeEventListener('focusin', onOutside)
    }
  }, [open])

  const links = () => [...(wrapRef.current?.querySelectorAll<HTMLAnchorElement>('a') ?? [])]

  // Arrow keys: down from the button opens the menu on its first link, then up and down walk the links.
  const [focusFirst, setFocusFirst] = useState(false)
  useEffect(() => {
    if (open && focusFirst) {
      links()[0]?.focus()
      setFocusFirst(false)
    }
  }, [open, focusFirst])

  const onButtonKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setFocusFirst(true)
    }
  }

  const onListKey = (e: KeyboardEvent) => {
    const all = links()
    const i = all.indexOf(document.activeElement as HTMLAnchorElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      all[(i + 1) % all.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      all[(i - 1 + all.length) % all.length]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      all[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      all[all.length - 1]?.focus()
    }
  }

  return (
    <div className={styles.menuWrap} ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className={current ? `${styles.link} ${styles.linkCurrent}` : styles.link}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onButtonKey}
      >
        {label}
        <span className={styles.caret} aria-hidden="true" />
        {current ? <span className="sr-only"> (you are here)</span> : null}
      </button>
      <ul
        id={listId}
        className={styles.menu}
        hidden={!open}
        aria-label={label}
        onKeyDown={onListKey}
      >
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) => (isActive ? `${styles.menuLink} ${styles.menuLinkCurrent}` : styles.menuLink)}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
