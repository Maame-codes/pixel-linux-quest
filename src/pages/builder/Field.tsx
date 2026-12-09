import { useId, type ReactNode } from 'react'

import { PixelButton } from '../../components/PixelButton'
import styles from '../BuilderPage.module.css'

type FieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  /** One quiet line under the field. */
  hint?: ReactNode
  /** Give it rows to make it a box for longer text. */
  rows?: number
  /** Commands, paths and ids are typed in the terminal font. */
  mono?: boolean
  /** A short field, for a number or a single word. */
  short?: boolean
  placeholder?: string
}

/** One labelled field of the builder form. */
export function Field({ label, value, onChange, hint, rows, mono, short, placeholder }: FieldProps) {
  const id = useId()
  const cls = [styles.input, mono ? styles.mono : '', short ? styles.short : ''].filter(Boolean).join(' ')
  const shared = {
    id,
    className: cls,
    value,
    placeholder,
    'aria-describedby': hint ? `${id}-hint` : undefined,
    autoComplete: 'off',
    // Code is not prose: no spelling marks and no capital letter put in for you.
    spellCheck: !mono,
    autoCapitalize: mono ? 'off' : undefined,
  }
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {rows ? (
        <textarea {...shared} rows={rows} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...shared} type="text" onChange={(e) => onChange(e.target.value)} />
      )}
      {hint ? (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

type TextListProps = {
  /** "Lesson page" gives the labels "Lesson page 1", "Lesson page 2" and so on. */
  name: string
  items: string[]
  onChange: (items: string[]) => void
  max: number
  rows: number
  addLabel: string
}

/** A short list of texts: the lesson pages or the recap points. */
export function TextList({ name, items, onChange, max, rows, addLabel }: TextListProps) {
  return (
    <div className={styles.stack}>
      {items.map((text, i) => (
        <div key={i} className={styles.listItem}>
          <Field
            label={`${name} ${i + 1}`}
            value={text}
            rows={rows}
            onChange={(value) => onChange(items.map((old, j) => (j === i ? value : old)))}
          />
          {items.length > 1 ? (
            <PixelButton
              variant="secondary"
              aria-label={`Remove ${name.toLowerCase()} ${i + 1}`}
              onClick={() => onChange(items.filter((_old, j) => j !== i))}
            >
              Remove
            </PixelButton>
          ) : null}
        </div>
      ))}
      {items.length < max ? (
        <div>
          <PixelButton variant="secondary" onClick={() => onChange([...items, ''])}>
            {addLabel}
          </PixelButton>
        </div>
      ) : null}
    </div>
  )
}
