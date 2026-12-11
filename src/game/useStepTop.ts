import { useLayoutEffect, useRef } from 'react'

/**
 * For a step that changes without a change of address (the pages of a lesson,
 * the questions of a quiz): when the step changes and its start is above the
 * window, bring the start back into view. Nothing moves when it is in view.
 */
export function useStepTop<T extends HTMLElement>(step: unknown) {
  const ref = useRef<T>(null)
  const first = useRef(true)
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const el = ref.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView?.({ block: 'start' })
  }, [step])
  return ref
}
