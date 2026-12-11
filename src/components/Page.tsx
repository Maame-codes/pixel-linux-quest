import type { ReactNode } from "react";

import { SiteFooter } from "./SiteFooter";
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
      <SiteFooter />
    </div>
  );
}
