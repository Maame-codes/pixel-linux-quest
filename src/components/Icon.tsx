import { ICON_SIZE, iconRects, type IconName } from './iconData'
import styles from './Icon.module.css'

type IconProps = {
  name: IconName
  /** Width and height in CSS pixels. A multiple of 12 keeps every pixel square. */
  size?: number
  /**
   * What the icon means, for screen readers. Leave it out for an icon that only
   * decorates text that already says the same: it is then hidden from them.
   */
  label?: string
  /** The colour of the icon's own-colour pixels (the arcade cabinet). */
  colour?: string
  /** Paint every pixel in this one colour: the grey look of something locked. */
  mono?: string
  className?: string
}

/** A 12 by 12 pixel icon, built like Pip: rectangles in an SVG with crisp edges. */
export function Icon({ name, size = 24, label, colour, mono, className }: IconProps) {
  const meaning = label ? ({ role: 'img', 'aria-label': label } as const) : ({ 'aria-hidden': true } as const)
  return (
    <svg
      className={className ? `${styles.icon} ${className}` : styles.icon}
      width={size}
      height={size}
      viewBox={`0 0 ${ICON_SIZE} ${ICON_SIZE}`}
      data-icon={name}
      {...meaning}
    >
      {iconRects(name, colour, mono).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  )
}
