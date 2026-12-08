// Remembers which lesson page the learner is on while they pop out, for
// example to look up a word in the glossary, so coming back carries on from
// the same page. Kept in memory for the visit only, nothing is saved.

const places = new Map<string, number>()

export function saveLessonPlace(levelId: string, page: number): void {
  places.set(levelId, page)
}

/** The remembered page, kept inside the lesson (0 when there is none). */
export function loadLessonPlace(levelId: string, pageCount: number): number {
  const page = places.get(levelId) ?? 0
  return Number.isInteger(page) && page >= 0 && page < pageCount ? page : 0
}

export function clearLessonPlace(levelId: string): void {
  places.delete(levelId)
}
