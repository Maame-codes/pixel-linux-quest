import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { FeedbackLink } from "./FeedbackLink";
import { SiteHeader } from "./SiteHeader";
import styles from "./Page.module.css";

type PageProps = {
  children: ReactNode;
  /** Something full width between the top menu and the page, like the map's sky band. */
  band?: ReactNode;
};

/** Standard chrome for in-app pages: the site header plus a centred content column. */
export function Page({ children, band }: PageProps) {
  return (
    <div className={styles.shell}>
      <SiteHeader />
      <main className={styles.content}>
        {band}
        <div className={styles.main}>{children}</div>
      </main>
      <footer className={styles.footer}>
        <p className={styles.footerText}>
          Curriculum topics inspired by the free Introduction to Linux (LFS101)
          course. Not affiliated with or endorsed by the Linux Foundation. Linux
          is a registered trademark of Linus Torvalds.
        </p>
        <p className={styles.footerText}>
          Your progress is saved only in your browser. We count anonymous page
          visits to see how many people use the site.
        </p>
        <p className={styles.footerText}>
          <FeedbackLink className={styles.footerLink} />
        </p>
        <p className={styles.footerText}>
          <Link className={styles.footerLink} to="/builder">Build a level</Link>
        </p>
      </footer>
    </div>
  );
}
