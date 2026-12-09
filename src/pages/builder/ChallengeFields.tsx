import { useId } from 'react'

import { PixelButton } from '../../components/PixelButton'
import { CHECKS, emptyObjective, type CheckKind, type LevelDraft, type ObjectiveDraft } from '../../game/levelBuilder'
import { ALL_COMMANDS } from '../../shell'
import styles from '../BuilderPage.module.css'
import { Field } from './Field'

type ObjectiveProps = {
  number: number
  objective: ObjectiveDraft
  onChange: (objective: ObjectiveDraft) => void
  onRemove?: () => void
}

function ObjectiveFields({ number, objective, onChange, onRemove }: ObjectiveProps) {
  const id = useId()
  const set = (patch: Partial<ObjectiveDraft>) => onChange({ ...objective, ...patch })
  const check = CHECKS.find((c) => c.kind === objective.check)
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>Objective {number}</legend>
      <Field
        label="Id"
        value={objective.id}
        mono
        short
        onChange={(value) => set({ id: value })}
        hint="A short word in small letters, like mkdir."
      />
      <Field
        label="Label, shown in the quest list"
        value={objective.label}
        onChange={(label) => set({ label })}
        placeholder="Make a directory called treasure"
      />
      <Field
        label="Pip's hint"
        value={objective.hint}
        onChange={(hint) => set({ hint })}
        hint="A gentle nudge. A recall objective says only where it was learned, never the command."
      />
      <Field
        label="Answer, the command Show answer reveals"
        value={objective.answer}
        mono
        onChange={(answer) => set({ answer })}
        placeholder="mkdir treasure"
      />
      <label className={styles.tick}>
        <input type="checkbox" checked={objective.recall} onChange={(e) => set({ recall: e.target.checked })} />
        <span>A recall objective: an earlier command, with no real hint</span>
      </label>
      <div className={styles.field}>
        <label htmlFor={`${id}-check`} className={styles.label}>
          When is it done?
        </label>
        <select
          id={`${id}-check`}
          className={styles.input}
          value={objective.check}
          onChange={(e) => set({ check: e.target.value as CheckKind })}
        >
          {CHECKS.map((c) => (
            <option key={c.kind} value={c.kind}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      {check?.command ? (
        <Field
          label="Which command?"
          value={objective.command}
          mono
          short
          onChange={(command) => set({ command })}
          placeholder="ls"
        />
      ) : null}
      {check?.path ? (
        <Field
          label="Which path?"
          value={objective.path}
          mono
          onChange={(path) => set({ path })}
          placeholder="/home/pip/treasure"
          hint="The full path, starting with /."
        />
      ) : null}
      {objective.check === 'todo' ? (
        <p className={styles.note}>
          The level file will hold a check that is never true, under a line marked TODO. You write the real check
          there, and until you do the test file fails.
        </p>
      ) : null}
      {onRemove ? (
        <div>
          <PixelButton variant="secondary" onClick={onRemove}>
            Remove objective {number}
          </PixelButton>
        </div>
      ) : null}
    </fieldset>
  )
}

type ChallengeFieldsProps = {
  draft: LevelDraft
  onChange: (patch: Partial<LevelDraft>) => void
}

/** The challenge part of the builder form. */
export function ChallengeFields({ draft, onChange }: ChallengeFieldsProps) {
  const objectives = draft.objectives
  return (
    <div className={styles.stack}>
      <Field
        label="Commands the player can use"
        value={draft.commands}
        mono
        onChange={(commands) => onChange({ commands })}
        placeholder="ls cd mkdir touch"
        hint={`Separated by spaces. Pip's terminal has: ${ALL_COMMANDS.join(', ')}.`}
      />
      <Field
        label="Starting files"
        value={draft.files}
        mono
        rows={5}
        onChange={(files) => onChange({ files })}
        placeholder={'/home/pip/notes.txt = find the treasure\n/home/pip/snacks/'}
        hint="One full path per line. A path that ends in / is a folder, any other is a file. Write = and some text after a path to put one line of text in the file. /home/pip is always there."
      />
      <Field
        label="Start folder"
        value={draft.startDir}
        mono
        onChange={(startDir) => onChange({ startDir })}
        hint="Where the player stands at the start."
      />
      {objectives.map((objective, i) => (
        <ObjectiveFields
          key={i}
          number={i + 1}
          objective={objective}
          onChange={(next) => onChange({ objectives: objectives.map((old, j) => (j === i ? next : old)) })}
          onRemove={
            objectives.length > 1 ? () => onChange({ objectives: objectives.filter((_old, j) => j !== i) }) : undefined
          }
        />
      ))}
      <div>
        <PixelButton variant="secondary" onClick={() => onChange({ objectives: [...objectives, emptyObjective()] })}>
          Add an objective
        </PixelButton>
      </div>
    </div>
  )
}
