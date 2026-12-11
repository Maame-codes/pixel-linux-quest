// Explain a Command: Pip splits a command line into its parts (the command,
// each option, each argument, quotes and * patterns) and says what each one
// does. Everything comes from the shell's own parser (tokenize) and the
// commands' own docs (options, operands), the same data man and --help show,
// so the explanations match what Pip's shell really does. Anything the shell
// does not know gets "Pip doesn't know that one yet", never a guess.

import { lookupCommand } from './commands'
import { BUILTINS } from './commands/type'
import { tokenize, type Token } from './parse'
import type { Command, ExpressionDoc, OptionDoc } from './types'

export type PartKind = 'command' | 'sudo' | 'option' | 'argument' | 'end' | 'operator' | 'unknown'

export type ExplainedPart = {
  /** The words this part covers, as typed (an option from a bunch like -la is shown on its own, -l). */
  text: string
  kind: PartKind
  /** One line in plain English. */
  explanation: string
  /** Extra notes about quotes, * patterns and paths. */
  notes: string[]
}

export type LineExplanation =
  | { ok: true; parts: ExplainedPart[] }
  | { ok: false; error: string; explanation: string }

const HELP_TEXT = 'shows a short help text for this command instead of running it'

/** What bash does with each operator. Pip's terminal does none of these yet. */
const OPERATOR_TEXT: Record<string, string> = {
  '|': 'is a pipe: it sends the output of the command before it into the command after it',
  '>': 'is redirection: it writes the output into a file instead of the screen',
  '<': 'is redirection: it feeds a file into the command as its input',
  ';': 'ends one command, so another can follow on the same line',
  '&': 'joins commands: && runs the next one only if this one worked, and a single & runs a command in the background',
  '$': 'starts a variable or a command substitution, which bash swaps for a value before the command runs',
  '`': 'starts a command substitution: bash runs the command inside and swaps in its output',
  '(': 'has a special meaning (a subshell or a function)',
  ')': 'has a special meaning (a subshell or a function)',
  '#': 'starts a comment: bash ignores the rest of the line',
}

const dontKnow = (what: string) => `Pip doesn't know ${what} yet.`

/** Notes about how the shell reads a word: quotes and * or ? patterns. */
function wordNotes(tok: Token): string[] {
  const notes: string[] = []
  const hasPattern = /[*?]/.test(tok.text)
  if (tok.glob) {
    notes.push(
      '* and ? make a pattern: before the command runs, the shell swaps this word for every name that matches. If nothing matches, the word stays as it is.',
    )
  }
  if (/['"]/.test(tok.raw)) {
    if (hasPattern) notes.push('The quotes stop the shell from swapping the pattern for names, so the command gets the pattern itself.')
    if (/\s/.test(tok.text)) notes.push('The quotes keep it as one word, spaces and all.')
    notes.push('The quote marks are taken off before the command sees the word.')
  } else if (tok.raw.includes('\\')) {
    notes.push('A backslash makes the next character plain, so the shell does not treat it specially.')
  }
  if (tok.expandsInQuotes) {
    notes.push("Inside double quotes, bash still swaps $ and ` for values. Pip's terminal does not do that yet.")
  }
  return notes
}

/** Notes about a path: /, ~, . and .. */
function pathNotes(tok: Token): string[] {
  const notes: string[] = []
  const t = tok.text
  if (tok.raw.startsWith('~') && (t === '~' || t.startsWith('~/'))) notes.push('~ means your home folder.')
  else if (t.startsWith('/')) notes.push('It starts with /, so it is an absolute path: it starts from the top of the filesystem.')
  const segs = t.split('/')
  if (segs.includes('..')) notes.push('.. means the folder one level up.')
  if (t === '.' || t.startsWith('./')) notes.push('. means the folder you are in now.')
  return notes
}

type Pending = { tok: Token; part: ExplainedPart }

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const sentence = (s: string) => capital(s.endsWith('.') ? s : `${s}.`)

/** An option part, or an unknown part if the value cannot be explained. */
function optionPart(text: string, doc: OptionDoc | ExpressionDoc, value: string | undefined, notes: string[]): ExplainedPart {
  if (doc.value && value === undefined) {
    return { text, kind: 'unknown', explanation: `This option needs a value after it (${doc.value}), and there is none.`, notes }
  }
  const said = typeof doc.text === 'function' ? doc.text(value ?? '') : doc.text
  if (said === null) return { text, kind: 'unknown', explanation: dontKnow(`the value ${value} for ${text.split(' ')[0]}`), notes }
  return { text, kind: 'option', explanation: sentence(said), notes }
}

/** Explain the words after a known command. */
function explainArgs(cmd: Command, tokens: Token[]): ExplainedPart[] {
  const parts: ExplainedPart[] = []
  const operands: Pending[] = []
  const options = cmd.options ?? []
  let optionsDone = false
  let i = 0

  // find: paths first, then its tests.
  if (cmd.expression) {
    while (i < tokens.length && !tokens[i].text.startsWith('-')) {
      const part: ExplainedPart = { text: tokens[i].raw, kind: 'argument', explanation: '', notes: [] }
      parts.push(part)
      operands.push({ tok: tokens[i], part })
      i++
    }
    while (i < tokens.length) {
      const tok = tokens[i]
      const doc = cmd.expression.find((e) => e.word === tok.text)
      if (!doc) {
        const explanation = tok.text.startsWith('-')
          ? `${dontKnow(`${tok.text} for ${cmd.name}`)} So Pip can't say how ${cmd.name} reads the words after it.`
          : `${cmd.name} expects its paths before its tests, so it stops here with an error.`
        parts.push({ text: tokens.slice(i).map((t) => t.raw).join(' '), kind: 'unknown', explanation, notes: [] })
        break
      }
      const valueTok = doc.value ? tokens[i + 1] : undefined
      const notes = valueTok ? wordNotes(valueTok) : []
      if (valueTok?.glob && (doc.word === '-name' || doc.word === '-iname')) {
        notes.push(`Without quotes, the shell may swap the pattern for names before ${cmd.name} sees it. Quote it, like '*.log'.`)
      }
      parts.push(optionPart([tok.raw, valueTok?.raw].filter(Boolean).join(' '), doc, valueTok?.text, notes))
      i += valueTok ? 2 : 1
    }
    fillOperands(cmd, operands)
    return parts
  }

  while (i < tokens.length) {
    const tok = tokens[i]
    const word = tok.text
    i++

    if (!optionsDone && word === '--help' && i === 1 && !cmd.noHelpOption) {
      parts.push({ text: tok.raw, kind: 'option', explanation: sentence(HELP_TEXT), notes: [] })
      continue
    }
    const isDash = !optionsDone && word.startsWith('-') && word !== '-'
    if (isDash && cmd.optionWord && !cmd.optionWord(word)) {
      // chmod: -x is a mode, not an option.
      const part: ExplainedPart = { text: tok.raw, kind: 'argument', explanation: '', notes: wordNotes(tok) }
      parts.push(part)
      operands.push({ tok, part })
      continue
    }
    if (isDash && word === '--' && options.length > 0) {
      optionsDone = true
      parts.push({
        text: tok.raw,
        kind: 'end',
        explanation: 'Marks the end of the options: every word after it is a name, even one that starts with -.',
        notes: [],
      })
      continue
    }
    if (isDash && cmd.countShorthand && /^-\d+$/.test(word)) {
      const n = options.find((o) => o.short === 'n')
      if (n) {
        const said = typeof n.text === 'function' ? n.text(word.slice(1)) : n.text
        parts.push({
          text: tok.raw,
          kind: 'option',
          explanation: `An old short way to write -n ${word.slice(1)}: it ${said}.`,
          notes: [],
        })
        continue
      }
    }
    if (isDash && word.startsWith('--')) {
      const [name, glued] = word.slice(2).split(/=(.*)/s)
      const doc = options.find((o) => o.long === name)
      if (!doc) {
        parts.push({ text: tok.raw, kind: 'unknown', explanation: dontKnow(`the option --${name} for ${cmd.name}`), notes: [] })
        continue
      }
      let value = glued
      let text = tok.raw
      if (doc.value && value === undefined && i < tokens.length) {
        value = tokens[i].text
        text = `${tok.raw} ${tokens[i].raw}`
        i++
      }
      parts.push(optionPart(text, doc, doc.value ? value : undefined, []))
      continue
    }
    if (isDash) {
      const letters = word.slice(1)
      for (let j = 0; j < letters.length; j++) {
        const c = letters[j]
        const doc = options.find((o) => o.short === c)
        const notes =
          j === 0 && letters.length > 1
            ? [`Short options can share one dash: ${word} is the same as ${[...letters].map((l) => `-${l}`).join(' ')}.`]
            : []
        if (!doc) {
          parts.push({ text: `-${c}`, kind: 'unknown', explanation: dontKnow(`the option -${c} for ${cmd.name}`), notes })
          continue
        }
        if (doc.value) {
          const rest = letters.slice(j + 1)
          let value: string | undefined = rest !== '' ? rest : undefined
          let text = rest !== '' ? `-${c}${rest}` : `-${c}`
          if (value === undefined && i < tokens.length) {
            value = tokens[i].text
            text = `-${c} ${tokens[i].raw}`
            i++
          }
          parts.push(optionPart(text, doc, value, notes))
          break
        }
        parts.push(optionPart(`-${c}`, doc, undefined, notes))
      }
      continue
    }
    // cd - is bash's way back to the directory before this one.
    if (!optionsDone && word === '-' && cmd.name === 'cd') {
      parts.push({ text: tok.raw, kind: 'argument', explanation: 'Goes back to the directory you were in before, and prints its name.', notes: [] })
      continue
    }
    if (!optionsDone && word === '-') {
      parts.push({ text: tok.raw, kind: 'unknown', explanation: dontKnow(`what a lone - means for ${cmd.name}`), notes: [] })
      continue
    }
    const part: ExplainedPart = { text: tok.raw, kind: 'argument', explanation: '', notes: wordNotes(tok) }
    parts.push(part)
    operands.push({ tok, part })
  }
  fillOperands(cmd, operands)
  return parts
}

/** Say what each argument is, now that we know how many there are. */
function fillOperands(cmd: Command, operands: Pending[]): void {
  const doc = cmd.operands
  operands.forEach(({ tok, part }, k) => {
    if (cmd.expression && part.notes.length === 0) part.notes = wordNotes(tok)
    if (!doc) {
      part.kind = 'unknown'
      part.explanation = `${dontKnow(`what ${cmd.name} does with this word`)}`
      return
    }
    if (k === 0 && doc.first) {
      if (cmd.explainFirst) {
        const said = cmd.explainFirst(tok.text)
        if (said === null) {
          part.kind = 'unknown'
          part.explanation = `${sentence(doc.first)} ${dontKnow(`the mode ${tok.text}`)}`
          return
        }
        // A mode keeps its own letters: u+x, not U+x.
        part.explanation = `${sentence(doc.first)} ${said.endsWith('.') ? said : `${said}.`}`
        return
      }
      part.explanation = sentence(doc.first)
      if (doc.paths) part.notes.push(...pathNotes(tok))
      return
    }
    const role = operands.length > 1 && k === operands.length - 1 && doc.last ? doc.last : doc.rest
    if (!role) {
      part.kind = 'unknown'
      part.explanation = dontKnow(`what ${cmd.name} does with another word here`)
      return
    }
    part.explanation = sentence(role)
    if (doc.paths) part.notes.push(...pathNotes(tok))
  })
}

/** Split a command line into parts and explain each one. */
export function explainLine(line: string): LineExplanation {
  const t = tokenize(line)
  if (!t.ok) {
    return {
      ok: false,
      error: t.error,
      explanation: 'A quote mark is opened but never closed, so the shell cannot tell where the word ends. Add the closing quote.',
    }
  }
  const tokens = t.tokens
  // Stop at the first word with an operator Pip's terminal does not handle.
  const cut = tokens.findIndex((tok) => tok.operators.length > 0)
  const words = cut === -1 ? tokens : tokens.slice(0, cut)
  const parts: ExplainedPart[] = []

  // sudo and explain both take the rest of the line as a command of its own.
  let i = 0
  let prefix: 'sudo' | 'explain' | null = null
  while (i < words.length && (words[i].text === 'sudo' || words[i].text === 'explain')) {
    prefix = words[i].text === 'sudo' ? 'sudo' : 'explain'
    parts.push(
      prefix === 'sudo'
        ? {
            text: words[i].raw,
            kind: 'sudo',
            explanation:
              'sudo runs the rest of the line as root, the superuser, who may change anything on the system. A real system usually asks for your password first.',
            notes: [],
          }
        : {
            text: words[i].raw,
            kind: 'command',
            explanation: 'explain says what each part of the rest of the line does, without running it.',
            notes: ["explain is Pip's own helper. A real Linux system has no explain command."],
          },
    )
    i++
  }
  const nameTok = words[i]
  if (nameTok) {
    if (prefix === 'explain' && nameTok.text === '--help' && words.length === i + 1) {
      parts.push({ text: nameTok.raw, kind: 'option', explanation: sentence(HELP_TEXT), notes: [] })
    } else if (prefix !== null && nameTok.text.startsWith('-')) {
      parts.push({
        text: words.slice(i).map((w) => w.raw).join(' '),
        kind: 'unknown',
        explanation: dontKnow(`${prefix}'s own options`),
        notes: [],
      })
    } else {
      const cmd = lookupCommand(nameTok.text)
      if (!cmd) {
        parts.push({ text: nameTok.raw, kind: 'unknown', explanation: dontKnow(`the command ${nameTok.text}`), notes: [] })
        const rest = words.slice(i + 1)
        if (rest.length > 0) {
          parts.push({
            text: rest.map((w) => w.raw).join(' '),
            kind: 'unknown',
            explanation: "Without knowing the command, Pip can't say what these words do.",
            notes: [],
          })
        }
      } else {
        const notes = BUILTINS.includes(cmd.name) ? ['This one is built into bash itself, not a separate program.'] : []
        parts.push({ text: nameTok.raw, kind: 'command', explanation: sentence(cmd.summary), notes })
        parts.push(...explainArgs(cmd, words.slice(i + 1)))
      }
    }
  } else if (prefix !== null) {
    parts[parts.length - 1].notes.push(
      prefix === 'sudo' ? 'With nothing after it, sudo just prints how to use it.' : 'With nothing after it, explain has nothing to explain.',
    )
  }

  if (cut !== -1) {
    const tok = tokens[cut]
    const meaning = tok.operators.map((op) => `In bash, ${op} ${OPERATOR_TEXT[op]}.`).join(' ')
    parts.push({
      text: tokens.slice(cut).map((w) => w.raw).join(' '),
      kind: 'operator',
      explanation: `${meaning} Pip's terminal does not handle this yet, so Pip stops explaining here.`,
      notes: [],
    })
  }
  return { ok: true, parts }
}
