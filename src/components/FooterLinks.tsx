import { Link } from 'react-router-dom'

import { FOOTER_GROUPS } from './footerData'
import styles from './FooterLinks.module.css'

/** The footer's page links: a few short lists, each under a small label. */
export function FooterLinks() {
  return (
    <nav className={styles.groups} aria-label="More pages">
      {FOOTER_GROUPS.map((group) => (
        <div key={group.id} className={styles.group}>
          <p className={styles.title} id={`footer-${group.id}`}>
            {group.title}
          </p>
          <ul className={styles.list} aria-labelledby={`footer-${group.id}`}>
            {group.links.map((link) => (
              <li key={link.to}>
                <Link className={styles.link} to={link.to}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}
