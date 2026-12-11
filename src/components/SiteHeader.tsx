import { useEffect, useId, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

import { isCurrentEntry, NAV } from './navItems'
import { NavMenu } from './NavMenu'
import { Pip } from './Pip'
import { SettingsLink } from './SettingsLink'
import { SiteSearch } from './SiteSearch'
import { XpStar } from './XpStar'
import styles from './SiteHeader.module.css'

/**
 * The top menu: Pip and the logo, then Map, Practice, Tools, Badges and Break
 * room, then the star with the level and XP, and the settings button. On a
 * phone the links fold away behind one Menu button.
 */
export function SiteHeader() {
  const { pathname, key } = useLocation()
  const [open, setOpen] = useState(false)
  const navId = useId()
  const headerRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  // Going to another page folds the phone menu away.
  const [at, setAt] = useState(key)
  if (at !== key) {
    setAt(key)
    setOpen(false)
  }

  // The phone menu closes on Escape and on a click outside the top bar.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    const onOutside = (e: Event) => {
      if (headerRef.current && e.target instanceof Node && !headerRef.current.contains(e.target)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onOutside)
    window.addEventListener('touchstart', onOutside)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onOutside)
      window.removeEventListener('touchstart', onOutside)
    }
  }, [open])

  return (
    <header className={styles.header} ref={headerRef}>
      <div className={styles.inner}>
        <NavLink to="/" className={styles.brand}>
          <Pip size={32} title="" />
          <span className={styles.title}>Pixel Linux Quest</span>
        </NavLink>

        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls={navId}
          onClick={() => setOpen((o) => !o)}
        >
          Menu
        </button>

        <nav id={navId} aria-label="Main" className={open ? `${styles.nav} ${styles.navOpen}` : styles.nav}>
          <SiteSearch className={styles.search} />
          {NAV.map((entry) => {
            const current = isCurrentEntry(entry, pathname)
            return entry.kind === 'menu' ? (
              <NavMenu key={entry.label} label={entry.label} items={entry.items} current={current} />
            ) : (
              <NavLink
                key={entry.to}
                to={entry.to}
                className={current ? `${styles.link} ${styles.linkCurrent}` : styles.link}
                aria-current={current ? 'page' : undefined}
              >
                {entry.label}
              </NavLink>
            )
          })}
          <XpStar className={styles.xpInMenu} />
        </nav>

        <div className={styles.right}>
          <XpStar className={styles.xpInBar} />
          <SettingsLink />
        </div>
      </div>
    </header>
  )
}
