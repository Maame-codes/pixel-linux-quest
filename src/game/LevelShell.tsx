import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { Icon } from "../components/Icon";
import { SettingsLink } from "../components/SettingsLink";
import { SkyBand } from "../components/SkyBand";
import { WorldTag } from "../components/WorldTag";
import { XpStar } from "../components/XpStar";
import { BreakNudge } from "./BreakNudge";
import { FROM_LEVEL } from "./breakEntry";
import { LessonCheckLine } from "./LessonCheckLine";
import { getWorld } from "../content/worlds";
import type { Level } from "../content/types";
import styles from "./LevelShell.module.css";

type LevelShellProps = {
  level: Level;
  children: ReactNode;
  /**
   * The knowledge break is a page of its own, without the sky band: the
   * level's title stays the page's one main heading, for screen readers only.
   */
  plain?: boolean;
};

/**
 * Every step of a level sits in this: a short header (back to the map, the
 * world, the star with level and XP), then a sky band in the world's colour
 * with the level number and title.
 */
export function LevelShell({ level, children, plain = false }: LevelShellProps) {
  const world = getWorld(level.world);
  const boss = level.test.kind === "challenge" && level.test.boss;

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.inner}>
          <Link to="/map" className={styles.link}>
            Back to map
          </Link>
          <WorldTag world={level.world} className={styles.world} />
          <div className={styles.right}>
            <Link to="/break" state={FROM_LEVEL} className={styles.link}>
              Break room
            </Link>
            <XpStar className={styles.xp} />
            <SettingsLink />
          </div>
        </div>
      </header>

      <main className={styles.content}>
        {plain ? (
          <h1 className="sr-only">{level.title}</h1>
        ) : (
          <SkyBand colour={world?.color}>
            <div className={styles.band}>
              {world ? (
                <Icon
                  name={world.icon}
                  size={84}
                  className={`${styles.icon} pip-bob`}
                />
              ) : null}
              <div className={styles.titles}>
                <p className={styles.number}>
                  {boss ? "Boss level" : "Level"} {level.level}
                </p>
                <h1 className={styles.title}>{level.title}</h1>
              </div>
            </div>
          </SkyBand>
        )}

        <div className={plain ? `${styles.main} ${styles.wide}` : styles.main}>
          <BreakNudge />
          {children}
          <LessonCheckLine level={level} />
        </div>
      </main>
    </div>
  );
}
