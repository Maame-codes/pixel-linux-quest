import { useId } from 'react'

import { PixelButton } from '../../components/PixelButton'
import { emptyQuestion, type QuestionDraft } from '../../game/levelBuilder'
import styles from '../BuilderPage.module.css'
import { Field } from './Field'

type QuestionProps = {
  number: number
  question: QuestionDraft
  onChange: (question: QuestionDraft) => void
  onRemove?: () => void
}

function Question({ number, question, onChange, onRemove }: QuestionProps) {
  const group = useId()
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>Question {number}</legend>
      <Field label="Question" value={question.prompt} onChange={(prompt) => onChange({ ...question, prompt })} />
      {question.options.map((text, i) => (
        <div key={i} className={styles.optionRow}>
          <Field
            label={`Option ${i + 1}`}
            value={text}
            onChange={(value) =>
              onChange({ ...question, options: question.options.map((old, j) => (j === i ? value : old)) })
            }
          />
          <label className={styles.tick}>
            <input
              type="radio"
              name={group}
              checked={question.correct === i}
              onChange={() => onChange({ ...question, correct: i })}
            />
            <span>
              Correct<span className="sr-only">: option {i + 1} of question {number}</span>
            </span>
          </label>
        </div>
      ))}
      <Field
        label="Explanation, shown after the answer"
        value={question.explain}
        rows={2}
        onChange={(explain) => onChange({ ...question, explain })}
      />
      {onRemove ? (
        <div>
          <PixelButton variant="secondary" onClick={onRemove}>
            Remove question {number}
          </PixelButton>
        </div>
      ) : null}
    </fieldset>
  )
}

type QuizFieldsProps = {
  questions: QuestionDraft[]
  onChange: (questions: QuestionDraft[]) => void
}

/** The quiz part of the builder form. */
export function QuizFields({ questions, onChange }: QuizFieldsProps) {
  return (
    <div className={styles.stack}>
      <p className={styles.note}>
        A quiz has 5 or 10 questions and clears at 80%, so with 5 one mistake is allowed. Leave an option empty to
        have fewer than four.
      </p>
      {questions.map((question, i) => (
        <Question
          key={i}
          number={i + 1}
          question={question}
          onChange={(next) => onChange(questions.map((old, j) => (j === i ? next : old)))}
          onRemove={questions.length > 1 ? () => onChange(questions.filter((_old, j) => j !== i)) : undefined}
        />
      ))}
      {questions.length < 10 ? (
        <div>
          <PixelButton variant="secondary" onClick={() => onChange([...questions, emptyQuestion()])}>
            Add a question
          </PixelButton>
        </div>
      ) : null}
    </div>
  )
}
