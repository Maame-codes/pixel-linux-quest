import { Link } from 'react-router-dom'

import { FOOTER_GROUPS, isOutsideLink } from './footerData'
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
                {isOutsideLink(link) ? (
                  <a className={styles.link} href={link.to} target="_blank" rel="noopener noreferrer">
                    {link.label}
                    <span className="sr-only"> (opens GitHub in a new tab)</span>
                  </a>
                ) : (
                  <Link className={styles.link} to={link.to}>
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}
