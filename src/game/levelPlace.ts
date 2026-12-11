// Remembers where the learner is inside a level while they pop out, for
// example to the settings page: the step (the lesson, the knowledge break or
// the test) and, in a
// quiz or a spot the mistake test, the question and the answers so far.
// Kept in memory for the visit only, nothing is saved. The lesson page is in
// lessonPlace.ts and an unfinished terminal challenge in levelSnapshots.ts.

export type LevelPhase = 'lesson' | 'break' | 'test'

export type QuizPlace = { answers: (number | null)[]; index: number }

const phases = new Map<string, LevelPhase>()
const quizzes = new Map<string, QuizPlace>()
/** A level made of tasks: the step the learner is on (see src/game/taskSteps.ts). */
const steps = new Map<string, number>()

export function saveStep(levelId: string, step: number): void {
  steps.set(levelId, step)
}

export function loadStep(levelId: string): number | null {
  return steps.get(levelId) ?? null
}

export function savePhase(levelId: string, phase: LevelPhase): void {
  phases.set(levelId, phase)
}

export function loadPhase(levelId: string): LevelPhase | null {
  return phases.get(levelId) ?? null
}

export function saveQuizPlace(levelId: string, place: QuizPlace): void {
  quizzes.set(levelId, { answers: [...place.answers], index: place.index })
}

/** The remembered place, only when it fits a quiz of this many questions. */
export function loadQuizPlace(levelId: string, questionCount: number): QuizPlace | null {
  const place = quizzes.get(levelId)
  if (!place || place.answers.length !== questionCount) return null
  if (!Number.isInteger(place.index) || place.index < 0 || place.index >= questionCount) return null
  return { answers: [...place.answers], index: place.index }
}

export function clearQuizPlace(levelId: string): void {
  quizzes.delete(levelId)
}

/** Forget the step and the quiz place of one level (when it is cleared). */
export function clearLevelPlace(levelId: string): void {
  phases.delete(levelId)
  quizzes.delete(levelId)
  steps.delete(levelId)
}

/** Forget every level's place (used when saved data is cleared). */
export function clearAllLevelPlaces(): void {
  phases.clear()
  quizzes.clear()
  steps.clear()
}
