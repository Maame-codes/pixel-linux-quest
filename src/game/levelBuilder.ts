// The level builder: turns what a contributor types into the form on
// /builder into a level file and a test file for src/content/levels/, and
// checks it against the content rules first. Pure: no React, nothing saved.

import { namedPath, ran } from '../content/checks'
import type { Level, Objective, Test } from '../content/types'
import {
  ALL_COMMANDS,
  createShellState,
  dir,
  file,
  getNode,
  isDir,
  isFile,
  runCommand,
  type CommandResult,
  type DirNode,
  type FsNode,
  type ShellState,
} from '../shell'

// ---- The draft: the form, as typed -----------------------------------------

export type QuestionDraft = {
  prompt: string
  /** As typed. Empty ones are left out of the file. */
  options: string[]
  /** Index into options as typed, or null while none is chosen. */
  correct: number | null
  explain: string
}

/**
 * The ready-made checks. Anything else is "todo": the file gets a marked
 * TODO and the contributor writes the check by hand.
 */
export type CheckKind = 'ran' | 'ranOn' | 'dir' | 'file' | 'gone' | 'cwd' | 'todo'

export type ObjectiveDraft = {
  id: string
  label: string
  hint: string
  answer: string
  recall: boolean
  check: CheckKind
  /** The command name, for the checks "ran" and "ranOn". */
  command: string
  /** The absolute path, for every check that looks at one. */
  path: string
}

export type LevelDraft = {
  id: string
  /** Numbers are kept as typed, so the form can hold a half-typed one. */
  world: string
  level: string
  title: string
  blurb: string
  xp: string
  lessonPages: string[]
  recap: string[]
  kind: 'quiz' | 'challenge'
  questions: QuestionDraft[]
  startDir: string
  /** Command names, separated by spaces or commas. */
  commands: string
  /** The starting files, one path per line. See parseFiles. */
  files: string
  objectives: ObjectiveDraft[]
}

export const CHECKS: { kind: CheckKind; label: string; command: boolean; path: boolean }[] = [
  { kind: 'ran', label: 'The player ran this command and it worked', command: true, path: false },
  { kind: 'ranOn', label: 'The player ran this command on this path', command: true, path: true },
  { kind: 'dir', label: 'This path exists and is a folder', command: false, path: true },
  { kind: 'file', label: 'This path exists and is a file', command: false, path: true },
  { kind: 'gone', label: 'Nothing exists at this path any more', command: false, path: true },
  { kind: 'cwd', label: 'The player is standing in this folder', command: false, path: true },
  { kind: 'todo', label: 'Something else (I will write the check myself)', command: false, path: false },
]

const checkInfo = (kind: CheckKind) => CHECKS.find((c) => c.kind === kind) ?? CHECKS[CHECKS.length - 1]

export function emptyQuestion(): QuestionDraft {
  return { prompt: '', options: ['', '', '', ''], correct: null, explain: '' }
}

export function emptyObjective(): ObjectiveDraft {
  return { id: '', label: '', hint: '', answer: '', recall: false, check: 'ran', command: '', path: '' }
}

export function emptyDraft(): LevelDraft {
  return {
    id: '',
    world: '',
    level: '',
    title: '',
    blurb: '',
    xp: '',
    lessonPages: ['', ''],
    recap: ['', ''],
    kind: 'quiz',
    questions: [emptyQuestion(), emptyQuestion(), emptyQuestion(), emptyQuestion(), emptyQuestion()],
    startDir: '/home/pip',
    commands: '',
    files: '',
    objectives: [emptyObjective()],
  }
}

// ---- Names -----------------------------------------------------------------

const ID = /^w([1-9]\d*)-l([1-9]\d*)-([a-z][a-z0-9]*(?:-[a-z0-9]+)*)$/

/** Words that cannot name a const, so a level called "new" is exported as newLevel. */
const RESERVED = new Set(
  'break case catch class const continue debugger default delete do else enum export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static await'.split(
    ' ',
  ),
)

export type LevelNames = { levelFile: string; testFile: string; exportName: string }

/** The file names and the export name for an id, or null while the id is not a valid one. */
export function namesFor(id: string): LevelNames | null {
  const m = ID.exec(id.trim())
  if (!m) return null
  const [, world, level, slug] = m
  const camel = slug.replace(/-([a-z0-9])/g, (_all, c: string) => c.toUpperCase())
  const base = `w${world}l${level}-${slug}`
  return {
    levelFile: `${base}.ts`,
    testFile: `${base}.test.ts`,
    exportName: RESERVED.has(camel) ? `${camel}Level` : camel,
  }
}

// ---- The starting files ----------------------------------------------------

type Tree = { kind: 'dir'; children: Map<string, Tree> } | { kind: 'file'; content: string }

export type ParsedFiles = { tree: Tree & { kind: 'dir' }; problems: string[] }

/**
 * Read the "starting files" box. One absolute path per line: a path ending
 * in a slash is a folder, any other path is a file, and "PATH = TEXT" gives
 * the file one line of text. /home/pip is always there.
 */
export function parseFiles(text: string): ParsedFiles {
  const root: Tree & { kind: 'dir' } = { kind: 'dir', children: new Map() }
  const problems: string[] = []

  function add(path: string, leaf: Tree | null): string | null {
    const names = path.split('/').filter(Boolean)
    let here: Tree & { kind: 'dir' } = root
    for (let i = 0; i < names.length; i++) {
      const name = names[i]
      if (name === '.' || name === '..') return 'uses . or .. in a path. Write the full path.'
      const last = i === names.length - 1
      const found = here.children.get(name)
      if (last && leaf) {
        if (found) return 'is listed twice.'
        here.children.set(name, leaf)
        return null
      }
      if (found && found.kind === 'file') return `puts something inside ${name}, which is a file.`
      if (found) here = found
      else {
        const made: Tree & { kind: 'dir' } = { kind: 'dir', children: new Map() }
        here.children.set(name, made)
        here = made
      }
    }
    return null
  }

  add('/home/pip', null)
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim()
    if (line === '') return
    const where = `Starting files, line ${i + 1}`
    const cut = line.indexOf(' = ')
    const path = (cut === -1 ? line : line.slice(0, cut)).trim()
    const content = cut === -1 ? '' : line.slice(cut + 3).trim()
    if (!path.startsWith('/')) {
      problems.push(`${where}: a path must start with / (for example /home/pip/notes.txt).`)
      return
    }
    const isFolder = path.endsWith('/')
    if (isFolder && cut !== -1) {
      problems.push(`${where}: a folder (a path ending in /) cannot have text.`)
      return
    }
    if (path.split('/').filter(Boolean).length === 0) return
    const problem = add(path, isFolder ? null : { kind: 'file', content })
    if (problem) problems.push(`${where}: ${path} ${problem}`)
  })
  return { tree: root, problems }
}

function toNode(tree: Tree): FsNode {
  if (tree.kind === 'file') return file(tree.content)
  return dir(Object.fromEntries([...tree.children].map(([name, child]) => [name, toNode(child)])))
}

/** The starting filesystem as the shell engine takes it. */
export function seedOf(draft: LevelDraft): DirNode {
  return dir(
    Object.fromEntries([...parseFiles(draft.files).tree.children].map(([name, child]) => [name, toNode(child)])),
  )
}

/** The command names in the "commands" box. */
export function commandsOf(draft: LevelDraft): string[] {
  return draft.commands.split(/[\s,]+/).filter(Boolean)
}

// ---- The draft as a real level ---------------------------------------------

type Check = Objective['check']

function checkFor(o: ObjectiveDraft): Check {
  const path = o.path.trim()
  const command = o.command.trim()
  switch (o.check) {
    case 'ran':
      return (_shell, last) => ran(last, command)
    case 'ranOn':
      return (shell, last) => ran(last, command) && namedPath(last, shell, path)
    case 'dir':
      return (shell) => isDir(getNode(shell.fs, path))
    case 'file':
      return (shell) => isFile(getNode(shell.fs, path))
    case 'gone':
      return (shell) => getNode(shell.fs, path) === null
    case 'cwd':
      return (shell) => shell.cwd === path
    case 'todo':
      return () => false
  }
}

/** The options of a question that are filled in, and where the correct one ends up among them. */
function tidyQuestion(q: QuestionDraft): { options: string[]; correct: number } {
  const kept = q.options.map((text, i) => ({ text: text.trim(), i })).filter((o) => o.text !== '')
  return { options: kept.map((o) => o.text), correct: kept.findIndex((o) => o.i === q.correct) }
}

const texts = (list: string[]) => list.map((t) => t.trim()).filter((t) => t !== '')

/**
 * The level the generated file describes, as data. The tests use it to hold
 * the builder's output to the same rules as the levels in the project.
 * Call it on a draft that has no problems.
 */
export function toLevel(draft: LevelDraft): Level {
  const test: Test =
    draft.kind === 'quiz'
      ? {
          kind: 'quiz',
          questions: draft.questions.map((q) => ({
            prompt: q.prompt.trim(),
            ...tidyQuestion(q),
            explain: q.explain.trim(),
          })),
        }
      : {
          kind: 'challenge',
          seedFs: seedOf(draft),
          startDir: draft.startDir.trim(),
          commands: commandsOf(draft),
          objectives: draft.objectives.map((o) => ({
            id: o.id.trim(),
            label: o.label.trim(),
            hint: o.hint.trim(),
            answer: o.answer.trim(),
            ...(o.recall ? { recall: true } : {}),
            check: checkFor(o),
          })),
        }
  return {
    id: draft.id.trim(),
    world: Number(draft.world),
    level: Number(draft.level),
    title: draft.title.trim(),
    blurb: draft.blurb.trim(),
    xp: Number(draft.xp),
    lessonPages: texts(draft.lessonPages),
    recap: texts(draft.recap),
    test,
  }
}

// ---- Checking --------------------------------------------------------------

export type CheckOptions = {
  /** Ids of the levels that exist already. */
  takenIds?: string[]
  /** How many worlds there are. */
  worlds?: number
}

// Written with character codes, so this file holds no dash itself.
const DASHES = new RegExp(`[${String.fromCharCode(0x2013, 0x2014)}]`)
const BACKSLASH = String.fromCharCode(92)
/** The same dashes spelled as an escape or an HTML entity. */
const SPELLED_DASHES = [
  `${BACKSLASH}u2013`,
  `${BACKSLASH}u2014`,
  `${BACKSLASH}u{2013}`,
  `${BACKSLASH}u{2014}`,
  '&' + 'mdash;',
  '&' + 'ndash;',
  '&' + '#8211;',
  '&' + '#8212;',
  '&' + '#x2013;',
  '&' + '#x2014;',
]

function hasDash(text: string): boolean {
  const lower = text.toLowerCase()
  return DASHES.test(text) || SPELLED_DASHES.some((s) => lower.includes(s))
}

const WHOLE_NUMBER = /^[1-9]\d*$/

/** Every piece of on-screen text in the draft, with the name of its field. */
function onScreenText(draft: LevelDraft): [string, string][] {
  const out: [string, string][] = [
    ['The title', draft.title],
    ['The blurb', draft.blurb],
  ]
  draft.lessonPages.forEach((t, i) => out.push([`Lesson page ${i + 1}`, t]))
  draft.recap.forEach((t, i) => out.push([`Recap point ${i + 1}`, t]))
  if (draft.kind === 'quiz') {
    draft.questions.forEach((q, i) => {
      out.push([`Question ${i + 1}`, q.prompt], [`Question ${i + 1}, the explanation`, q.explain])
      q.options.forEach((t, j) => out.push([`Question ${i + 1}, option ${j + 1}`, t]))
    })
  } else {
    out.push(['The starting files', draft.files])
    draft.objectives.forEach((o, i) => {
      out.push([`Objective ${i + 1}, the label`, o.label], [`Objective ${i + 1}, the hint`, o.hint])
      out.push([`Objective ${i + 1}, the answer`, o.answer])
    })
  }
  return out
}

function checkRecap(draft: LevelDraft, problems: string[]): void {
  const points = texts(draft.recap)
  if (points.length < 2 || points.length > 4) {
    problems.push(`A level has 2 to 4 recap points. This one has ${points.length}.`)
  }
  if (new Set(points).size !== points.length) problems.push('Two recap points are the same.')
  draft.recap.forEach((raw, i) => {
    const point = raw.trim()
    if (point === '') return
    const name = `Recap point ${i + 1}`
    if (point.includes('\n')) problems.push(`${name} must be one line.`)
    if (point.length <= 15) problems.push(`${name} is too short. Write a full sentence.`)
    if (point.length > 170) problems.push(`${name} is ${point.length} characters long. The most is 170.`)
    if (!point.endsWith('.')) problems.push(`${name} must end with a full stop.`)
    if (point.startsWith('- ')) problems.push(`${name} must not start with a list dash.`)
    if ((point.match(/`/g) ?? []).length % 2 !== 0) problems.push(`${name} has a backtick that is never closed.`)
    if ((point.replace(/`[^`]*`/g, '').match(/\*\*/g) ?? []).length % 2 !== 0) {
      problems.push(`${name} has a bold marker (**) that is never closed.`)
    }
    if (draft.lessonPages.some((page) => page.includes(point))) {
      problems.push(`${name} is copied from a lesson page. Write it again in other words.`)
    }
  })
}

function checkQuiz(draft: LevelDraft, problems: string[]): void {
  const total = draft.questions.length
  if (total !== 5 && total !== 10) {
    problems.push(`A quiz has 5 or 10 questions, so that one mistake still clears it at 80%. This one has ${total}.`)
  }
  draft.questions.forEach((q, i) => {
    const name = `Question ${i + 1}`
    if (q.prompt.trim() === '') problems.push(`${name} has no question text.`)
    const { options } = tidyQuestion(q)
    if (options.length < 2) problems.push(`${name} needs at least 2 options.`)
    if (new Set(options).size !== options.length) problems.push(`${name} has the same option twice.`)
    if (q.correct === null) problems.push(`${name} has no correct answer chosen.`)
    else if ((q.options[q.correct] ?? '').trim() === '') problems.push(`${name}: the option marked correct is empty.`)
    if (q.explain.trim() === '') problems.push(`${name} has no explanation.`)
  })
}

/** Run the answers in Pip's terminal, the way the content tests do. */
function playThrough(draft: LevelDraft, problems: string[]): void {
  const level = toLevel(draft)
  if (level.test.kind !== 'challenge') return
  const test = level.test
  let state: ShellState = createShellState({ seedFs: test.seedFs, cwd: test.startDir })
  const done = test.objectives.map(() => false)
  const nothingYet: CommandResult = { input: '', stdout: '', stderr: '', code: 0, clear: false, event: null, state }
  test.objectives.forEach((o, i) => {
    if (o.check(state, nothingYet)) {
      problems.push(`Objective ${i + 1} is already done before the player types anything.`)
    }
  })
  for (let i = 0; i < test.objectives.length; i++) {
    const answer = test.objectives[i].answer
    const result = runCommand(state, answer, { commands: test.commands })
    state = result.state
    if (result.code !== 0) {
      const said = result.stderr.split('\n')[0]
      problems.push(`Objective ${i + 1}: the answer "${answer}" fails in Pip's terminal${said ? ` (${said})` : ''}.`)
      return
    }
    test.objectives.forEach((o, j) => {
      if (!done[j] && o.check(state, result)) done[j] = true
    })
    if (!done[i] && draft.objectives[i].check !== 'todo') {
      problems.push(`Objective ${i + 1}: its check is still not true after its answer "${answer}" has run.`)
    }
  }
}

function checkChallenge(draft: LevelDraft, problems: string[]): void {
  const before = problems.length
  const commands = commandsOf(draft)
  if (commands.length === 0) problems.push('List the commands the player can use in this level.')
  for (const name of commands) {
    if (!ALL_COMMANDS.includes(name)) {
      problems.push(`Pip's terminal has no command called "${name}" yet. It would have to be added to src/shell/commands first.`)
    }
  }
  if (new Set(commands).size !== commands.length) problems.push('A command is listed twice.')

  const parsed = parseFiles(draft.files)
  problems.push(...parsed.problems)
  const startDir = draft.startDir.trim()
  if (!startDir.startsWith('/')) problems.push('The start folder must be a full path, like /home/pip.')
  else if (parsed.problems.length === 0 && !isDir(getNode(seedOf(draft), startDir))) {
    problems.push(`The start folder ${startDir} is not among the starting files.`)
  }

  if (draft.objectives.length === 0) problems.push('A challenge needs at least one objective.')
  const ids = draft.objectives.map((o) => o.id.trim()).filter(Boolean)
  if (new Set(ids).size !== ids.length) problems.push('Two objectives have the same id.')
  draft.objectives.forEach((o, i) => {
    const name = `Objective ${i + 1}`
    if (o.id.trim() === '') problems.push(`${name} has no id.`)
    else if (!/^[a-z][a-z0-9-]*$/.test(o.id.trim())) {
      problems.push(`${name}: the id is a short word in small letters, like "mkdir" or "look-around".`)
    }
    if (o.label.trim() === '') problems.push(`${name} has no label.`)
    if (o.hint.trim() === '') problems.push(`${name} has no hint.`)
    const answer = o.answer.trim()
    if (answer === '') problems.push(`${name} has no answer.`)
    else if (answer.includes('\n')) problems.push(`${name}: the answer is one command line.`)
    const info = checkInfo(o.check)
    const command = o.command.trim()
    if (info.command && command === '') problems.push(`${name}: say which command its check looks for.`)
    else if (info.command && !commands.includes(command)) {
      problems.push(`${name}: its check looks for "${command}", which is not in this level's commands.`)
    }
    if (info.path && !o.path.trim().startsWith('/')) {
      problems.push(`${name}: its check needs a full path, like /home/pip/treasure.`)
    }
  })

  const inCode = texts(draft.recap).flatMap((p) => [...p.matchAll(/`([^`]+)`/g)].map((m) => m[1].split(' ')[0]))
  const recapped = inCode.filter((word) => ALL_COMMANDS.includes(word))
  if (texts(draft.recap).length > 0 && recapped.length === 0) {
    problems.push('The recap of a challenge names at least one of its commands in backticks, like `mkdir NAME`.')
  }
  for (const name of new Set(recapped)) {
    if (name !== 'help' && !commands.includes(name)) {
      problems.push(`The recap names \`${name}\`, which is not in this level's commands.`)
    }
  }

  // Only play it once everything else about the challenge is in order.
  if (problems.length === before) playThrough(draft, problems)
}

/** Everything that still stops this draft from being a valid level. An empty list means it is ready. */
export function checkDraft(draft: LevelDraft, options: CheckOptions = {}): string[] {
  const problems: string[] = []
  const id = draft.id.trim()
  const names = namesFor(id)
  if (id === '') problems.push('The level needs an id, like w2-l4-dig-a-folder.')
  else if (!names) {
    problems.push(
      'The id looks like w2-l4-dig-a-folder: w and the world, l and the level, then the name in small letters with hyphens.',
    )
  } else if (options.takenIds?.includes(id)) problems.push(`There is already a level with the id ${id}.`)

  const worlds = options.worlds ?? 6
  if (!WHOLE_NUMBER.test(draft.world.trim()) || Number(draft.world) > worlds) {
    problems.push(`The world is a number from 1 to ${worlds}.`)
  }
  if (!WHOLE_NUMBER.test(draft.level.trim())) problems.push('The level number is its place in the world: 1, 2, 3 and so on.')
  if (names) {
    const [, world, level] = ID.exec(id) ?? []
    if (WHOLE_NUMBER.test(draft.world.trim()) && Number(draft.world) !== Number(world)) {
      problems.push(`The id says world ${world}, but the world is ${draft.world.trim()}.`)
    }
    if (WHOLE_NUMBER.test(draft.level.trim()) && Number(draft.level) !== Number(level)) {
      problems.push(`The id says level ${level}, but the level number is ${draft.level.trim()}.`)
    }
  }
  if (draft.title.trim() === '') problems.push('The level needs a title.')
  if (draft.blurb.trim() === '') problems.push('The level needs a blurb: one line for the map.')
  else if (draft.blurb.trim().includes('\n')) problems.push('The blurb is one line.')
  if (!WHOLE_NUMBER.test(draft.xp.trim())) problems.push('XP is a whole number above 0, like 50.')

  const pages = texts(draft.lessonPages)
  if (pages.length < 2 || pages.length > 4) {
    problems.push(`A level has 2 to 4 lesson pages. This one has ${pages.length}.`)
  }
  checkRecap(draft, problems)

  if (draft.kind === 'quiz') checkQuiz(draft, problems)
  else checkChallenge(draft, problems)

  for (const [name, text] of onScreenText(draft)) {
    if (hasDash(text)) problems.push(`${name} has an em dash or an en dash. Use a comma, a full stop or a hyphen.`)
  }
  return problems
}

/** What the builder leaves for the contributor to do by hand, for this draft. */
export function leftToDo(draft: LevelDraft): string[] {
  if (draft.kind !== 'challenge') return []
  const notes: string[] = []
  const todo = draft.objectives.filter((o) => o.check === 'todo').length
  if (todo > 0) {
    notes.push(
      `${todo === 1 ? 'One objective has' : `${todo} objectives have`} a check marked TODO in the level file. The generated test fails until you write ${todo === 1 ? 'it' : 'them'}.`,
    )
  }
  if (draft.world.trim() === '2' || draft.world.trim() === '3') {
    notes.push(
      'A challenge level in World 2 or World 3 needs at least one predict question, and the builder cannot write those. Add one by hand (see Predict in src/content/types.ts).',
    )
  }
  return notes
}

// ---- Writing the files -----------------------------------------------------

/** A TypeScript string in single quotes. */
export function quote(text: string): string {
  return `'${text
    .replaceAll(BACKSLASH, BACKSLASH + BACKSLASH)
    .replaceAll("'", `${BACKSLASH}'`)
    .replaceAll('\r\n', '\n')
    .replaceAll('\n', `${BACKSLASH}n`)}'`
}

const pad = (depth: number) => '  '.repeat(depth)

function stringList(name: string, items: string[], depth: number): string[] {
  return [`${pad(depth)}${name}: [`, ...items.map((t) => `${pad(depth + 1)}${quote(t)},`), `${pad(depth)}],`]
}

const key = (name: string) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : quote(name))

function seedLines(tree: Tree & { kind: 'dir' }, depth: number): string[] {
  const lines: string[] = []
  for (const [name, child] of tree.children) {
    if (child.kind === 'file') lines.push(`${pad(depth)}${key(name)}: file(${quote(child.content)}),`)
    else if (child.children.size === 0) lines.push(`${pad(depth)}${key(name)}: dir(),`)
    else lines.push(`${pad(depth)}${key(name)}: dir({`, ...seedLines(child, depth + 1), `${pad(depth)}}),`)
  }
  return lines
}

function checkCode(o: ObjectiveDraft): string {
  const path = quote(o.path.trim())
  const command = quote(o.command.trim())
  switch (o.check) {
    case 'ran':
      return `(_shell, last) => ran(last, ${command})`
    case 'ranOn':
      return `(shell, last) => ran(last, ${command}) && namedPath(last, shell, ${path})`
    case 'dir':
      return `(shell) => isDir(getNode(shell.fs, ${path}))`
    case 'file':
      return `(shell) => isFile(getNode(shell.fs, ${path}))`
    case 'gone':
      return `(shell) => getNode(shell.fs, ${path}) === null`
    case 'cwd':
      return `(shell) => shell.cwd === ${path}`
    case 'todo':
      return '() => false'
  }
}

export const TODO_LINE =
  '// TODO: the level builder could not write this check. Make it return true once the objective is done.'

function testLines(draft: LevelDraft): { imports: string[]; before: string[]; lines: string[] } {
  if (draft.kind === 'quiz') {
    const lines = [`${pad(1)}test: {`, `${pad(2)}kind: 'quiz',`, `${pad(2)}questions: [`]
    for (const q of draft.questions) {
      const tidy = tidyQuestion(q)
      lines.push(
        `${pad(3)}{`,
        `${pad(4)}prompt: ${quote(q.prompt.trim())},`,
        ...stringList('options', tidy.options, 4),
        `${pad(4)}correct: ${tidy.correct},`,
        `${pad(4)}explain: ${quote(q.explain.trim())},`,
        `${pad(3)}},`,
      )
    }
    lines.push(`${pad(2)}],`, `${pad(1)}},`)
    return { imports: [], before: [], lines }
  }

  const kinds = new Set(draft.objectives.map((o) => o.check))
  const fromChecks = [kinds.has('ranOn') ? 'namedPath' : '', kinds.has('ran') || kinds.has('ranOn') ? 'ran' : '']
  const fromShell = [
    'dir',
    'file',
    kinds.has('dir') || kinds.has('file') || kinds.has('gone') ? 'getNode' : '',
    kinds.has('dir') ? 'isDir' : '',
    kinds.has('file') ? 'isFile' : '',
  ]
  const named = (list: string[]) => list.filter(Boolean).join(', ')
  const imports = [
    ...(named(fromChecks) ? [`import { ${named(fromChecks)} } from '../checks'`] : []),
    `import { ${named(fromShell)} } from '../../shell'`,
  ]
  const before = ['const seedFs = dir({', ...seedLines(parseFiles(draft.files).tree, 1), '})', '']

  const lines = [
    `${pad(1)}test: {`,
    `${pad(2)}kind: 'challenge',`,
    `${pad(2)}seedFs,`,
    `${pad(2)}startDir: ${quote(draft.startDir.trim())},`,
    `${pad(2)}commands: [${commandsOf(draft).map(quote).join(', ')}],`,
    `${pad(2)}objectives: [`,
  ]
  for (const o of draft.objectives) {
    lines.push(
      `${pad(3)}{`,
      `${pad(4)}id: ${quote(o.id.trim())},`,
      `${pad(4)}label: ${quote(o.label.trim())},`,
      `${pad(4)}hint: ${quote(o.hint.trim())},`,
      `${pad(4)}answer: ${quote(o.answer.trim())},`,
      ...(o.recall ? [`${pad(4)}recall: true,`] : []),
      ...(o.check === 'todo' ? [`${pad(4)}${TODO_LINE}`] : []),
      `${pad(4)}check: ${checkCode(o)},`,
      `${pad(3)}},`,
    )
  }
  lines.push(`${pad(2)}],`, `${pad(1)}},`)
  return { imports, before, lines }
}

const FALLBACK: LevelNames = { levelFile: 'level.ts', testFile: 'level.test.ts', exportName: 'newLevel' }

/** The level file, for src/content/levels/. */
export function buildLevelFile(draft: LevelDraft): string {
  const names = namesFor(draft.id) ?? FALLBACK
  const test = testLines(draft)
  return [
    ...test.imports,
    "import type { Level } from '../types'",
    '',
    ...test.before,
    `export const ${names.exportName}: Level = {`,
    `${pad(1)}id: ${quote(draft.id.trim())},`,
    `${pad(1)}world: ${Number(draft.world) || 0},`,
    `${pad(1)}level: ${Number(draft.level) || 0},`,
    `${pad(1)}title: ${quote(draft.title.trim())},`,
    `${pad(1)}blurb: ${quote(draft.blurb.trim())},`,
    `${pad(1)}xp: ${Number(draft.xp) || 0},`,
    ...stringList('lessonPages', texts(draft.lessonPages), 1),
    ...stringList('recap', texts(draft.recap), 1),
    ...test.lines,
    '}',
    '',
  ].join('\n')
}

/** The test file that goes next to it. */
export function buildTestFile(draft: LevelDraft): string {
  const names = namesFor(draft.id) ?? FALLBACK
  const from = `./${names.levelFile.replace(/\.ts$/, '')}`
  const title = quote(`${draft.title.trim() || 'New'} level`)
  const shared = [
    "  it('has 2 to 4 lesson pages and 2 to 4 recap points', () => {",
    `    expect(${names.exportName}.lessonPages.length).toBeGreaterThanOrEqual(2)`,
    `    expect(${names.exportName}.lessonPages.length).toBeLessThanOrEqual(4)`,
    `    expect(${names.exportName}.recap.length).toBeGreaterThanOrEqual(2)`,
    `    expect(${names.exportName}.recap.length).toBeLessThanOrEqual(4)`,
    '  })',
  ]

  if (draft.kind === 'quiz') {
    return [
      "import { describe, expect, it } from 'vitest'",
      '',
      "import { quizPassed } from '../../game/quizScore'",
      "import type { QuizTest } from '../types'",
      `import { ${names.exportName} } from '${from}'`,
      '',
      `if (${names.exportName}.test.kind !== 'quiz') throw new Error('expected a quiz')`,
      `const quiz: QuizTest = ${names.exportName}.test`,
      '',
      `describe(${title}, () => {`,
      ...shared,
      '',
      "  it('has 5 or 10 questions, so one mistake still clears it at 80%', () => {",
      '    const total = quiz.questions.length',
      '    expect([5, 10]).toContain(total)',
      '    expect(quizPassed(total - 1, total)).toBe(true)',
      '  })',
      '',
      "  it('gives every question different options, one correct answer and an explanation', () => {",
      '    for (const q of quiz.questions) {',
      '      expect(q.prompt.length).toBeGreaterThan(0)',
      '      expect(q.options.length).toBeGreaterThanOrEqual(2)',
      '      expect(new Set(q.options).size).toBe(q.options.length)',
      '      expect(Number.isInteger(q.correct)).toBe(true)',
      '      expect(q.correct).toBeGreaterThanOrEqual(0)',
      '      expect(q.correct).toBeLessThan(q.options.length)',
      '      expect(q.explain.length).toBeGreaterThan(0)',
      '    }',
      '  })',
      '})',
      '',
    ].join('\n')
  }

  const answers = draft.objectives.map((o) => quote(o.answer.trim())).join(', ')
  const all = (value: boolean) => `[${draft.objectives.map(() => String(value)).join(', ')}]`
  return [
    "import { describe, expect, it } from 'vitest'",
    '',
    "import { createShellState, runCommand } from '../../shell'",
    "import type { ChallengeTest } from '../types'",
    `import { ${names.exportName} } from '${from}'`,
    '',
    `if (${names.exportName}.test.kind !== 'challenge') throw new Error('expected a challenge test')`,
    `const test: ChallengeTest = ${names.exportName}.test`,
    '',
    '// The answer of every objective, in order.',
    `const ANSWERS = [${answers}]`,
    '',
    '/** Play the lines. Returns which objectives are done (they stay done, as in the level) and the exit codes. */',
    'function play(lines: string[]): { done: boolean[]; codes: number[] } {',
    '  let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir })',
    '  const done = test.objectives.map(() => false)',
    '  const codes: number[] = []',
    '  for (const line of lines) {',
    '    const r = runCommand(state, line, { commands: test.commands })',
    '    state = r.state',
    '    codes.push(r.code)',
    '    test.objectives.forEach((o, i) => {',
    '      if (!done[i] && o.check(state, r)) done[i] = true',
    '    })',
    '  }',
    '  return { done, codes }',
    '}',
    '',
    `describe(${title}, () => {`,
    ...shared,
    '',
    "  it('shows the answer of every objective', () => {",
    '    expect(test.objectives.map((o) => o.answer)).toEqual(ANSWERS)',
    '  })',
    '',
    "  it('completes when every answer is played, and every answer works', () => {",
    '    const { done, codes } = play(ANSWERS)',
    '    expect(codes.every((code) => code === 0)).toBe(true)',
    `    expect(done).toEqual(${all(true)})`,
    '  })',
    ...(draft.objectives.length > 1
      ? [
          '',
          "  it('is not complete after the first answer alone', () => {",
          '    expect(play(ANSWERS.slice(0, 1)).done.every(Boolean)).toBe(false)',
          '  })',
        ]
      : []),
    '})',
    '',
  ].join('\n')
}
