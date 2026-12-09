// The "Text size" setting. Font sizes in the CSS are written in px, so that
// the design reads plainly. At build time this PostCSS plugin turns each one
// into `calc(18px * var(--text-scale, 1))`, and the setting only has to change
// the variable on <html> (src/styles/global.css). New CSS scales by itself.
//
// Text under 24px (reading text, the terminal, buttons, labels) follows
// --text-scale. Headings from 24px up follow the gentler --head-scale, so the
// biggest words still fit a phone at the largest size.

/** Font sizes from this many px up count as headings. */
export const HEADING_FROM_PX = 24

const PX = /^(\d+(?:\.\d+)?)px$/

/** The scaled form of one font-size value, or the value itself when it is not plain px. */
export function scaledFontSize(value: string): string {
  const match = PX.exec(value.trim())
  if (!match) return value
  const scale = Number(match[1]) >= HEADING_FROM_PX ? '--head-scale' : '--text-scale'
  return `calc(${match[1]}px * var(${scale}, 1))`
}

type Declaration = { prop: string; value: string }

/** The PostCSS plugin (used in vite.config.ts). */
export function textScale(): { postcssPlugin: string; Declaration: (decl: Declaration) => void } {
  return {
    postcssPlugin: 'plq-text-scale',
    Declaration(decl) {
      if (decl.prop.toLowerCase() !== 'font-size') return
      const next = scaledFontSize(decl.value)
      if (next !== decl.value) decl.value = next
    },
  }
}
