import { getSettings, onSettingsChanged, type Settings } from '../arcade/settings'

/** The part of <html> the display settings are written on. */
type Root = Pick<HTMLElement, 'setAttribute' | 'removeAttribute'>

/**
 * Put the text size and reduce motion settings on <html>, where the CSS reads
 * them: `data-text-size="large"` or `"xlarge"` (nothing for Normal) and
 * `data-motion="reduce"` (nothing when off). The small script in index.html
 * does the same before the first paint, and a test keeps the two in step.
 */
export function applyDisplaySettings(settings: Pick<Settings, 'textSize' | 'reduceMotion'>, root: Root): void {
  if (settings.textSize === 'normal') root.removeAttribute('data-text-size')
  else root.setAttribute('data-text-size', settings.textSize)
  if (settings.reduceMotion) root.setAttribute('data-motion', 'reduce')
  else root.removeAttribute('data-motion')
}

/** Apply the saved settings now and after every change (also after clearing or importing saved data). */
export function keepDisplaySettingsApplied(root: Root): () => void {
  applyDisplaySettings(getSettings(), root)
  return onSettingsChanged(() => applyDisplaySettings(getSettings(), root))
}
