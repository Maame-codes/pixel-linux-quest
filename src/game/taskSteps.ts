// A level built to the Lesson standard is a row of steps: for each task its
// pages to read and then its practice, the knowledge break after the task
// the level names, and the final challenge. Pure, tested.

import type { Level, LessonTask } from '../content/types'

export type TaskStep =
  | { kind: 'read'; task: number }
  | { kind: 'practice'; task: number }
  | { kind: 'break' }
  | { kind: 'final' }

/** Every task's pages in order: what a level with tasks gives as `lessonPages`. */
export function pagesOf(tasks: readonly LessonTask[]): string[] {
  return tasks.flatMap((task) => task.pages)
}

/** The steps of a level with tasks, in play order. `hasBreak` is false when the level's comic is missing. */
export function stepsOf(level: Pick<Level, 'tasks' | 'breakAfterTask'>, hasBreak: boolean): TaskStep[] {
  const tasks = level.tasks ?? []
  const steps: TaskStep[] = []
  tasks.forEach((_, i) => {
    if (hasBreak && level.breakAfterTask === i) steps.push({ kind: 'break' })
    steps.push({ kind: 'read', task: i }, { kind: 'practice', task: i })
  })
  if (hasBreak && level.breakAfterTask === tasks.length) steps.push({ kind: 'break' })
  steps.push({ kind: 'final' })
  return steps
}

/** Where a learner who has finished `tasksDone` tasks carries on: the next task's pages, or the final challenge. */
export function resumeStep(steps: readonly TaskStep[], tasksDone: number): number {
  const at = steps.findIndex((step) => step.kind === 'read' && step.task === tasksDone)
  return at === -1 ? (tasksDone > 0 ? steps.length - 1 : 0) : at
}

/** The square of the level's trail a step belongs to: its task, or the last square for the final challenge. */
export function trailPlace(step: TaskStep, taskCount: number): number | 'break' {
  if (step.kind === 'break') return 'break'
  return step.kind === 'final' ? taskCount : step.task
}

/** The words beside the trail: "Task 2 of 6: The Debian family". */
export function stepLabel(step: TaskStep, tasks: readonly LessonTask[]): string {
  const total = tasks.length + 1
  if (step.kind === 'break') return 'Knowledge break'
  if (step.kind === 'final') return `Task ${total} of ${total}: Final challenge, no hints`
  return `Task ${step.task + 1} of ${total}: ${tasks[step.task].title}`
}

/** What a knowledge break or a finished task says comes next: "task 4, release models" or "the final challenge". */
export function nextName(steps: readonly TaskStep[], from: number, tasks: readonly LessonTask[]): string {
  const next = steps[from + 1]
  if (!next || next.kind === 'final') return 'the final challenge'
  if (next.kind === 'break') return 'a knowledge break'
  const title = tasks[next.task].title
  return `task ${next.task + 1}, ${title}`
}
