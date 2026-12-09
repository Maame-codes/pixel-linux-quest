import { useState, type FormEvent } from 'react'

import { Page } from '../components/Page'
import { PageHead } from '../components/PageHead'
import { Pip } from '../components/Pip'
import { PixelButton } from '../components/PixelButton'
import { SpeechBubble } from '../components/SpeechBubble'
import { explainLine, type LineExplanation, type PartKind } from '../shell'
import styles from './ExplainPage.module.css'

/** Commands to try with one click. */
export const EXAMPLES = [
  'ls -la',
  'find . -name "*.log" -delete',
  'cp -rv photos backup',
  'chmod u+x script.sh',
  'tail -n 5 /var/log/syslog',
  'rm -rf old_logs',
]

const KIND_LABEL: Record<PartKind, string> = {
  command: 'Command',
  sudo: 'Sudo',
  option: 'Option',
  argument: 'Argument',
  end: 'End of options',
  operator: 'Shell operator',
  unknown: 'Unknown',
}

const KIND_CLASS: Record<PartKind, string> = {
  command: styles.command,
  sudo: styles.sudo,
  option: styles.option,
  argument: styles.argument,
  end: styles.end,
  operator: styles.operator,
  unknown: styles.unknown,
}

function pipSays(result: LineExplanation): string {
  if (!result.ok) return 'That line has a quote that never ends, so Pip cannot split it into words yet.'
  if (result.parts.length === 0) return 'Type a command first, then Pip can take it apart.'
  const n = result.parts.length
  const unsure = result.parts.some((p) => p.kind === 'unknown' || p.kind === 'operator')
  return unsure
    ? `Pip split it into ${n} ${n === 1 ? 'part' : 'parts'}. Some of it is new to Pip too, and Pip says so instead of guessing.`
    : `Pip split it into ${n} ${n === 1 ? 'part' : 'parts'}. Here is what each one does, in order.`
}

/** Explain a Command: type or paste a line, and Pip explains every part of it. */
export function ExplainPage() {
  const [input, setInput] = useState('')
  const [shown, setShown] = useState<{ line: string; result: LineExplanation } | null>(null)

  function explain(line: string) {
    setShown({ line, result: explainLine(line) })
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    explain(input)
  }

  function tryExample(line: string) {
    setInput(line)
    explain(line)
  }

  const result = shown?.result

  return (
    <Page>
      <PageHead
        title="Explain a command"
        line="Type or paste a command and Pip takes it apart. Nothing you type here is saved or sent anywhere."
      />

      <form className={styles.form} onSubmit={onSubmit}>
        <label htmlFor="explain-input" className={styles.label}>
          Command
        </label>
        <div className={styles.row}>
          <input
            id="explain-input"
            className={styles.input}
            type="text"
            value={input}
            maxLength={500}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder='find . -name "*.log"'
            onChange={(e) => setInput(e.target.value)}
          />
          <PixelButton type="submit">Explain</PixelButton>
        </div>
      </form>

      <div className={styles.examples}>
        <span className={styles.examplesLabel}>Try one:</span>
        {EXAMPLES.map((line) => (
          <button key={line} type="button" className={styles.example} onClick={() => tryExample(line)}>
            {line}
          </button>
        ))}
      </div>

      <section className={styles.result} aria-live="polite" aria-label="Pip's explanation">
        {shown && result ? (
          <>
            <div className={styles.pipRow}>
              <Pip
                size={72}
                mood={result.ok && result.parts.every((p) => p.kind !== 'unknown') ? 'happy' : 'think'}
                className="pip-bob"
              />
              <SpeechBubble label="Pip says" className={styles.bubble}>
                {pipSays(result)}
              </SpeechBubble>
            </div>

            {!result.ok ? (
              <div className={styles.errorBox}>
                <code className={styles.code}>{result.error}</code>
                <p className={styles.explanation}>{result.explanation}</p>
              </div>
            ) : result.parts.length > 0 ? (
              <ol className={styles.parts}>
                {result.parts.map((p, i) => (
                  <li key={`${i}-${p.text}`} className={styles.part}>
                    <span className={`${styles.kind} ${KIND_CLASS[p.kind]}`}>{KIND_LABEL[p.kind]}</span>
                    <div className={styles.partBody}>
                      <code className={styles.code}>{p.text}</code>
                      <p className={styles.explanation}>{p.explanation}</p>
                      {p.notes.length > 0 ? (
                        <ul className={styles.notes}>
                          {p.notes.map((n) => (
                            <li key={n}>{n}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
          </>
        ) : null}
      </section>
    </Page>
  )
}
