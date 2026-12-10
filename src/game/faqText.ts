// Reads the small markup used in the FAQ answers (src/content/faq.ts):
// **bold** and [link text](target). Pure, so it is easy to test.

export type FaqPart =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; text: string }
  /** A page of this site, like "/map". */
  | { kind: 'page'; text: string; to: string }
  /** An outside address. */
  | { kind: 'outside'; text: string; href: string }

const MARK = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g

/** Splits a line of answer text into plain text, bold words and links. */
export function faqParts(text: string): FaqPart[] {
  const parts: FaqPart[] = []
  let at = 0
  for (const match of text.matchAll(MARK)) {
    if (match.index > at) parts.push({ kind: 'text', text: text.slice(at, match.index) })
    const [whole, strong, label, target] = match
    if (strong !== undefined) parts.push({ kind: 'strong', text: strong })
    else if (target.startsWith('/')) parts.push({ kind: 'page', text: label, to: target })
    else parts.push({ kind: 'outside', text: label, href: target })
    at = match.index + whole.length
  }
  if (at < text.length) parts.push({ kind: 'text', text: text.slice(at) })
  return parts
}

/** The text as a reader sees it, without the markup. */
export function faqPlainText(text: string): string {
  return faqParts(text)
    .map((part) => part.text)
    .join('')
}
