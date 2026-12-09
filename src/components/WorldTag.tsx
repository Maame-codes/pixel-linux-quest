import { getWorld } from '../content/worlds'
import { Icon } from './Icon'
import styles from './WorldTag.module.css'

type WorldTagProps = {
  world: number
  /** Icon size in CSS pixels. */
  size?: number
  className?: string
}

/** A world named in passing: its icon, then "World 2 · Command Caves". */
export function WorldTag({ world, size = 24, className }: WorldTagProps) {
  const info = getWorld(world)
  if (!info) return null
  return (
    <span className={className ? `${styles.tag} ${className}` : styles.tag}>
      <Icon name={info.icon} size={size} />
      <span>
        World {info.num} · {info.name}
      </span>
    </span>
  )
}
