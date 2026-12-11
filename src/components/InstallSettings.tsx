import { installer, isIos, isStandalone, useCanInstall, type Installer } from '../pwa/install'
import styles from './SettingsControls.module.css'

type InstallSettingsProps = {
  /** For tests. The running site uses its one installer. */
  source?: Installer
}

/**
 * "Install as an app" in the settings page. Shows INSTALL where the browser
 * can install the site, the Share steps on iPhone and iPad, and nothing at
 * all where neither works or the site is installed already.
 */
export function InstallSettings({ source = installer }: InstallSettingsProps) {
  const canInstall = useCanInstall(source)
  if (isStandalone(window, navigator)) return null

  if (canInstall) {
    return (
      <>
        <button type="button" className={styles.action} onClick={() => void source.install()}>
          Install as an app
        </button>
        <p className={styles.unit}>Opens in its own window, and works offline.</p>
      </>
    )
  }

  if (isIos(navigator)) {
    return (
      <p className={styles.privacy}>
        <strong>Install as an app:</strong> on iPhone and iPad, tap Share, then Add to Home Screen.
      </p>
    )
  }

  return null
}
