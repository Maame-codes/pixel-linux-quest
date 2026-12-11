import { FeedbackLink } from './FeedbackLink'
import { FooterLinks } from './FooterLinks'
import styles from './SiteFooter.module.css'

/** The footer of every page: the notices, the feedback link, the page links and the copyright line. */
export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <p className={styles.text}>
        Curriculum topics inspired by the free Introduction to Linux (LFS101) course. Not affiliated with or endorsed by
        the Linux Foundation. Linux is a registered trademark of Linus Torvalds.
      </p>
      <p className={styles.text}>
        Your progress is saved only in your browser. We count anonymous page visits to see how many people use the
        site.
      </p>
      <p className={styles.text}>
        <FeedbackLink className={styles.link} />
      </p>
      <FooterLinks />
      <p className={styles.text}>© 2026 Pixel Linux Quest</p>
    </footer>
  )
}
