import { describe, expect, it } from 'vitest'

import { EXAMPLE_CHALLENGE, EXAMPLE_QUIZ } from '../content/builderExamples'
import { meetTheShell } from '../content/builderFixtures/w1l4-meet-the-shell'
import quizLevelFile from '../content/builderFixtures/w1l4-meet-the-shell.ts?raw'
import quizTestFile from '../content/builderFixtures/w1l4-meet-the-shell.test.ts?raw'
import { packABag } from '../content/builderFixtures/w2l6-pack-a-bag'
import challengeLevelFile from '../content/builderFixtures/w2l6-pack-a-bag.ts?raw'
import challengeTestFile from '../content/builderFixtures/w2l6-pack-a-bag.test.ts?raw'
import { LEVELS } from '../content/levels'
import type { Level } from '../content/types'
import { ALL_COMMANDS, createShellState, runCommand } from '../shell'
import {
  buildLevelFile,
  buildTestFile,
  checkDraft,
  CHECKS,
  commandsOf,
  emptyDraft,
  leftToDo,
  namesFor,
  parseFiles,
  quote,
  TODO_LINE,
  toLevel,
  type LevelDraft,
  type ObjectiveDraft,
} from './levelBuilder'
import { quizPassed } from './quizScore'

// The files in src/content/builderFixtures are what the builder writes for
// the two example drafts. They are real files of the project, so the build
// type checks them against src/content/types.ts, and the two test files
// among them run with every other test. Here: the builder still writes
// exactly those files.
const lf = (text: string) => text.replaceAll('\r\n', '\n')

const quiz = (change: (draft: LevelDraft) => void): LevelDraft => {
  const draft = structuredClone(EXAMPLE_QUIZ)
  change(draft)
  return draft
}
const challenge = (change: (draft: LevelDraft) => void): LevelDraft => {
  const draft = structuredClone(EXAMPLE_CHALLENGE)
  change(draft)
  return draft
}
const objective = (over: Partial<ObjectiveDraft>): ObjectiveDraft => ({
  id: 'extra',
  label: 'Do one more thing',
  hint: 'One more.',
  answer: 'ls',
  recall: false,
  check: 'ran',
  command: 'ls',
  path: '',
  ...over,
})

const EM = String.fromCharCode(0x2014)
const EN = String.fromCharCode(0x2013)

/** The rules the content tests (levels.test.ts and recap.test.ts) hold every level to. */
function expectContentRules(level: Level) {
  expect(level.lessonPages.length).toBeGreaterThan(0)
  expect(level.xp).toBeGreaterThan(0)
  expect(level.recap.length).toBeGreaterThanOrEqual(2)
  expect(level.recap.length).toBeLessThanOrEqual(4)
  expect(new Set(level.recap).size).toBe(level.recap.length)
  for (const point of level.recap) {
    expect(point.length).toBeGreaterThan(15)
    expect(point.length).toBeLessThanOrEqual(170)
    expect(point.trim()).toBe(point)
    expect(point.endsWith('.')).toBe(true)
    expect(point.startsWith('- ')).toBe(false)
    expect(point).not.toContain('\n')
    expect((point.match(/`/g) ?? []).length % 2).toBe(0)
    for (const page of level.lessonPages) expect(page.includes(point)).toBe(false)
  }
  expect(JSON.stringify(level)).not.toMatch(new RegExp(`[${EM}${EN}]`))

  const test = level.test
  if (test.kind === 'quiz') {
    expect(quizPassed(test.questions.length - 1, test.questions.length)).toBe(true)
    for (const q of test.questions) {
      expect(q.options.length).toBeGreaterThanOrEqual(2)
      expect(q.correct).toBeGreaterThanOrEqual(0)
      expect(q.correct).toBeLessThan(q.options.length)
      expect(q.explain.length).toBeGreaterThan(0)
    }
  }
  if (test.kind === 'challenge') {
    // Solvable with its own answers.
    let state = createShellState({ seedFs: test.seedFs, cwd: test.startDir })
    const done = test.objectives.map(() => false)
    for (const obj of test.objectives) {
      const result = runCommand(state, obj.answer, { commands: test.commands })
      state = result.state
      expect(result.code, obj.answer).toBe(0)
      test.objectives.forEach((o, i) => {
        if (!done[i] && o.check(state, result)) done[i] = true
      })
    }
    expect(done.every(Boolean)).toBe(true)
    // The recap names commands the level really has.
    const inCode = level.recap.flatMap((p) => [...p.matchAll(/`([^`]+)`/g)].map((m) => m[1].split(' ')[0]))
    const commands = inCode.filter((word) => ALL_COMMANDS.includes(word))
    expect(commands.length).toBeGreaterThanOrEqual(1)
    for (const command of commands) expect([...test.commands, 'help']).toContain(command)
  }
}

/** A level without its check functions, to compare two levels as data. */
const asData = (level: Level) => JSON.parse(JSON.stringify(level)) as unknown

describe('the generated quiz level', () => {
  it('has no problems', () => {
    expect(checkDraft(EXAMPLE_QUIZ, { takenIds: LEVELS.map((l) => l.id) })).toEqual([])
  })

  it('is written as the level file in builderFixtures, character for character', () => {
    expect(buildLevelFile(EXAMPLE_QUIZ)).toBe(lf(quizLevelFile))
  })

  it('starts like every level file and exports a Level under the name from its id', () => {
    const text = buildLevelFile(EXAMPLE_QUIZ)
    expect(
      text.startsWith(
        "import type { Level } from '../types'\n\nexport const meetTheShell: Level = {\n  id: 'w1-l4-meet-the-shell',\n  world: 1,\n  level: 4,\n  title: 'Meet the Shell',\n",
      ),
    ).toBe(true)
    expect(text).toContain(
      "  test: {\n    kind: 'quiz',\n    questions: [\n      {\n        prompt: 'What does a shell do?',\n",
    )
    expect(text.endsWith('    ],\n  },\n}\n')).toBe(true)
  })

  it('is, once that file is loaded, the same level the builder describes as data', () => {
    expect(meetTheShell).toEqual(toLevel(EXAMPLE_QUIZ))
  })

  it('passes the rules the content tests apply to every level', () => {
    expectContentRules(meetTheShell)
    expectContentRules(toLevel(EXAMPLE_QUIZ))
  })

  it('leaves an empty option out and keeps the correct answer pointing at the same text', () => {
    const draft = quiz((d) => {
      d.questions[0].options = ['', 'No', '', 'Yes']
      d.questions[0].correct = 3
    })
    const level = toLevel(draft)
    if (level.test.kind !== 'quiz') throw new Error('expected a quiz')
    expect(level.test.questions[0].options).toEqual(['No', 'Yes'])
    expect(level.test.questions[0].correct).toBe(1)
    expect(buildLevelFile(draft)).toContain(
      "        options: [\n          'No',\n          'Yes',\n        ],\n        correct: 1,\n",
    )
  })

  it('comes with the test file in builderFixtures', () => {
    expect(buildTestFile(EXAMPLE_QUIZ)).toBe(lf(quizTestFile))
  })
})

describe('the generated challenge level', () => {
  it('has no problems', () => {
    expect(checkDraft(EXAMPLE_CHALLENGE, { takenIds: LEVELS.map((l) => l.id) })).toEqual([])
  })

  it('is written as the level file and the test file in builderFixtures', () => {
    expect(buildLevelFile(EXAMPLE_CHALLENGE)).toBe(lf(challengeLevelFile))
    expect(buildTestFile(EXAMPLE_CHALLENGE)).toBe(lf(challengeTestFile))
  })

  it('is the same level as data, and both can be played to the end with their answers', () => {
    expect(asData(packABag)).toEqual(asData(toLevel(EXAMPLE_CHALLENGE)))
    expectContentRules(packABag)
    expectContentRules(toLevel(EXAMPLE_CHALLENGE))
  })

  it('imports only the helpers its checks use', () => {
    const draft = challenge((d) => {
      d.objectives = [objective({})]
    })
    const text = buildLevelFile(draft)
    expect(text).toContain("import { ran } from '../checks'\nimport { dir, file } from '../../shell'\n")
    expect(text).toContain("        check: (_shell, last) => ran(last, 'ls'),\n")
  })

  it('writes a marked TODO for a check it cannot write, and says the test will fail', () => {
    const draft = challenge((d) => {
      d.objectives.push(objective({ check: 'todo', command: '' }))
    })
    expect(checkDraft(draft)).toEqual([])
    expect(buildLevelFile(draft)).toContain(`        ${TODO_LINE}\n        check: () => false,\n`)
    expect(leftToDo(draft)[0]).toMatch(/One objective has a check marked TODO/)
    expect(buildLevelFile(EXAMPLE_CHALLENGE)).not.toContain('TODO')
  })

  it('says a World 2 or 3 challenge still needs a predict question', () => {
    expect(leftToDo(EXAMPLE_CHALLENGE).join(' ')).toMatch(/predict question/)
    const world4 = challenge((d) => {
      d.world = '4'
      d.level = '1'
      d.id = 'w4-l1-pack-a-bag'
    })
    expect(leftToDo(world4)).toEqual([])
    expect(leftToDo(EXAMPLE_QUIZ)).toEqual([])
  })

  it('offers a "gone" check', () => {
    const draft = challenge((d) => {
      d.commands = 'ls cat rm'
      d.recap = ['`rm NAME` deletes a file for good.', '`ls` shows what is left.']
      d.objectives = [
        objective({ id: 'rm', answer: 'rm list.txt', check: 'gone', command: '', path: '/home/pip/list.txt' }),
      ]
    })
    expect(checkDraft(draft)).toEqual([])
    expect(buildLevelFile(draft)).toContain("check: (shell) => getNode(shell.fs, '/home/pip/list.txt') === null,")
    expectContentRules(toLevel(draft))
  })
})

describe('names', () => {
  it('come from the id, like the files in src/content/levels', () => {
    expect(namesFor('w2-l4-dig-a-folder')).toEqual({
      levelFile: 'w2l4-dig-a-folder.ts',
      testFile: 'w2l4-dig-a-folder.test.ts',
      exportName: 'digAFolder',
    })
    expect(namesFor('w3-l12-top-10')?.exportName).toBe('top10')
    expect(namesFor('w1-l1-new')?.exportName).toBe('newLevel')
  })

  it('are refused for an id in another shape', () => {
    const wrong = ['', 'dig-a-folder', 'w2-l4', 'W2-L4-Dig', 'w2-l4-dig a folder', 'w0-l1-x', 'w2-l4-4ever', 'w2-l4-dig--it']
    for (const id of wrong) expect(namesFor(id), id).toBeNull()
  })
})

describe('quote', () => {
  it('escapes quotes, backslashes and new lines', () => {
    expect(quote("Pip's file")).toBe("'Pip\\'s file'")
    expect(quote('a\\b')).toBe("'a\\\\b'")
    expect(quote('one\n\ntwo')).toBe("'one\\n\\ntwo'")
  })
})

describe('starting files', () => {
  it('always has /home/pip, and reads folders, files and one line of text', () => {
    const files = '/home/pip/notes.txt = hello = there\n\n/home/pip/snacks/\n/etc/hosts'
    const { tree, problems } = parseFiles(files)
    expect(problems).toEqual([])
    expect([...tree.children.keys()]).toEqual(['home', 'etc'])
    const draft: LevelDraft = { ...emptyDraft(), kind: 'challenge', files }
    expect(buildLevelFile(draft)).toContain(
      "const seedFs = dir({\n  home: dir({\n    pip: dir({\n      'notes.txt': file('hello = there'),\n      snacks: dir(),\n    }),\n  }),\n  etc: dir({\n    hosts: file(''),\n  }),\n})\n",
    )
  })

  it('reports lines it cannot read', () => {
    expect(parseFiles('notes.txt').problems[0]).toMatch(/line 1: a path must start with \//)
    expect(parseFiles('/a\n/a').problems[0]).toMatch(/line 2: \/a is listed twice/)
    expect(parseFiles('/a = text\n/a/b').problems[0]).toMatch(/puts something inside a, which is a file/)
    expect(parseFiles('/a/ = text').problems[0]).toMatch(/cannot have text/)
    expect(parseFiles('/a/../b').problems[0]).toMatch(/\. or \.\./)
  })
})

describe('checkDraft', () => {
  const problems = (draft: LevelDraft) => checkDraft(draft, { takenIds: LEVELS.map((l) => l.id) })
  const has = (draft: LevelDraft, text: RegExp) => expect(problems(draft).join('\n')).toMatch(text)

  it('lists what an empty form is missing', () => {
    const list = problems(emptyDraft())
    expect(list).toContain('The level needs an id, like w2-l4-dig-a-folder.')
    expect(list).toContain('The level needs a title.')
    expect(list).toContain('A level has 2 to 4 lesson pages. This one has 0.')
    expect(list).toContain('A level has 2 to 4 recap points. This one has 0.')
    expect(list).toContain('Question 1 has no correct answer chosen.')
    expect(list).toContain('Question 5 has no explanation.')
  })

  it('finds em dashes and en dashes, typed or spelled out, wherever they are', () => {
    has(quiz((d) => void (d.lessonPages[1] = `Linux ${EM} it is everywhere.`)), /Lesson page 2 has an em dash or an en dash/)
    has(quiz((d) => void (d.questions[2].options[1] = `1${EN}3`)), /Question 3, option 2 has an em dash/)
    has(quiz((d) => void (d.title = 'Meet &mdash; the shell')), /The title has an em dash/)
    has(quiz((d) => void (d.questions[0].explain = 'A shell \\u2014 that is it.')), /Question 1, the explanation has an em dash/)
    has(challenge((d) => void (d.objectives[0].hint = `Look ${EM} then read.`)), /Objective 1, the hint has an em dash/)
    expect(problems(quiz((d) => void (d.title = 'Meet the shell - really')))).toEqual([])
  })

  it('wants 5 or 10 quiz questions', () => {
    has(quiz((d) => void d.questions.pop()), /A quiz has 5 or 10 questions.*This one has 4/)
    has(quiz((d) => void d.questions.push(structuredClone(d.questions[0]))), /This one has 6/)
    expect(problems(quiz((d) => void d.questions.push(...structuredClone(d.questions))))).toEqual([])
  })

  it('wants every question to have text, options, one correct answer and an explanation', () => {
    has(quiz((d) => void (d.questions[0].prompt = ' ')), /Question 1 has no question text/)
    has(quiz((d) => void (d.questions[1].options = ['bash', '', '', ''])), /Question 2 needs at least 2 options/)
    has(quiz((d) => void (d.questions[1].options = ['bash', 'bash', 'zsh', ''])), /Question 2 has the same option twice/)
    has(quiz((d) => void (d.questions[3].correct = null)), /Question 4 has no correct answer chosen/)
    has(quiz((d) => void (d.questions[4].correct = 3)), /Question 5: the option marked correct is empty/)
    has(quiz((d) => void (d.questions[4].explain = '')), /Question 5 has no explanation/)
  })

  it('wants 2 to 4 lesson pages and 2 to 4 recap points', () => {
    has(quiz((d) => void (d.lessonPages = ['Only one page.'])), /2 to 4 lesson pages. This one has 1/)
    has(quiz((d) => void (d.lessonPages = ['a', 'b', 'c', 'd', 'e'])), /This one has 5/)
    has(quiz((d) => void (d.recap = [d.recap[0], ''])), /2 to 4 recap points. This one has 1/)
    has(quiz((d) => void d.recap.push('Four is fine here.', 'Five is one too many.')), /recap points. This one has 5/)
  })

  it('holds recap points to the rules of recap.test.ts', () => {
    has(quiz((d) => void (d.recap[0] = 'Too short.')), /Recap point 1 is too short/)
    has(quiz((d) => void (d.recap[0] = 'x'.repeat(170) + '.')), /Recap point 1 is 171 characters long/)
    has(quiz((d) => void (d.recap[1] = 'The prompt tells you who you are')), /Recap point 2 must end with a full stop/)
    has(quiz((d) => void (d.recap[1] = '- The prompt tells you who you are.')), /must not start with a list dash/)
    has(quiz((d) => void (d.recap[1] = 'The prompt is `pip@island:~$ here.')), /backtick that is never closed/)
    has(quiz((d) => void (d.recap[1] = 'The **prompt tells you who you are.')), /bold marker/)
    has(quiz((d) => void (d.recap[1] = d.recap[0])), /Two recap points are the same/)
    has(quiz((d) => void (d.recap[0] = 'Type a command and press Enter to run it.')), /Recap point 1 is copied from a lesson page/)
  })

  it('checks the id, and that it agrees with the world and the level number', () => {
    has(quiz((d) => void (d.id = 'Meet the shell')), /The id looks like w2-l4-dig-a-folder/)
    has(quiz((d) => void (d.id = 'w1-l1-what-is-linux')), /already a level with the id w1-l1-what-is-linux/)
    has(quiz((d) => void (d.world = '2')), /The id says world 1, but the world is 2/)
    has(quiz((d) => void (d.level = '5')), /The id says level 4, but the level number is 5/)
    has(quiz((d) => void (d.world = '7')), /The world is a number from 1 to 6/)
    has(quiz((d) => void (d.xp = 'lots')), /XP is a whole number above 0/)
    has(quiz((d) => void (d.xp = '0')), /XP is a whole number above 0/)
    has(quiz((d) => void (d.blurb = '')), /needs a blurb/)
  })

  it('wants a challenge to have commands the terminal knows and at least one objective', () => {
    has(challenge((d) => void (d.commands = '')), /List the commands the player can use/)
    has(challenge((d) => void (d.commands += ' grep')), /no command called "grep" yet/)
    has(challenge((d) => void (d.commands += ', ls')), /A command is listed twice/)
    has(challenge((d) => void (d.objectives = [])), /needs at least one objective/)
    expect(commandsOf(challenge((d) => void (d.commands = 'ls, cd  pwd')))).toEqual(['ls', 'cd', 'pwd'])
  })

  it('wants every objective to have an id, a label, a hint and an answer', () => {
    has(challenge((d) => void (d.objectives[0].id = '')), /Objective 1 has no id/)
    has(challenge((d) => void (d.objectives[1].id = 'read')), /Two objectives have the same id/)
    has(challenge((d) => void (d.objectives[1].label = '')), /Objective 2 has no label/)
    has(challenge((d) => void (d.objectives[2].hint = '')), /Objective 3 has no hint/)
    has(challenge((d) => void (d.objectives[3].answer = '')), /Objective 4 has no answer/)
  })

  it('wants a ready-made check to have what it needs', () => {
    has(challenge((d) => void (d.objectives[0].command = '')), /Objective 1: say which command its check looks for/)
    has(challenge((d) => void (d.objectives[0].command = 'head')), /looks for "head", which is not in this level's commands/)
    has(challenge((d) => void (d.objectives[1].path = 'bag')), /Objective 2: its check needs a full path/)
    for (const check of CHECKS) expect(check.label.length).toBeGreaterThan(10)
  })

  it('plays the answers in the terminal and reports one that fails or does not finish its objective', () => {
    has(
      challenge((d) => void (d.objectives[0].answer = 'cat lost.txt')),
      /Objective 1: the answer "cat lost.txt" fails in Pip's terminal \(cat: lost.txt: No such file or directory\)/,
    )
    has(
      challenge((d) => void (d.objectives[1].path = '/home/pip/sack')),
      /Objective 2: its check is still not true after its answer "mkdir bag" has run/,
    )
    has(
      challenge((d) => void (d.objectives[2].path = '/home/pip')),
      /Objective 3 is already done before the player types anything/,
    )
    has(
      challenge((d) => void (d.startDir = '/home/pip/camp')),
      /The start folder \/home\/pip\/camp is not among the starting files/,
    )
  })

  it('wants the recap of a challenge to name commands the level has', () => {
    has(
      challenge(
        (d) => void (d.recap = ['You can read files and make folders now.', 'Files live inside directories on Linux.']),
      ),
      /names at least one of its commands in backticks/,
    )
    has(
      challenge((d) => void (d.recap[0] = '`head NAME` prints the start of a file.')),
      /The recap names `head`, which is not in this level's commands/,
    )
  })
})
