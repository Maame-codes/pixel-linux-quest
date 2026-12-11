import { describe, expect, it } from 'vitest'

import { ALL_COMMANDS, registry } from './commands'
import { chmodOptionWord, describeMode } from './commands/chmod'
import { createShellState, runCommand } from './engine'
import { explainLine, type ExplainedPart } from './explainLine'
import { dir, file } from './types'
import { optionText } from './options'
import { tokenize } from './parse'

/** The parts of a line, as [text, kind] pairs, for compact checks. */
function shape(line: string): [string, string][] {
  const e = explainLine(line)
  if (!e.ok) throw new Error(e.error)
  return e.parts.map((p) => [p.text, p.kind])
}

function part(line: string, text: string): ExplainedPart {
  const e = explainLine(line)
  if (!e.ok) throw new Error(e.error)
  const found = e.parts.find((p) => p.text === text)
  if (!found) throw new Error(`no part "${text}" in ${JSON.stringify(e.parts.map((p) => p.text))}`)
  return found
}

describe('explaining example commands', () => {
  it('1. ls -la: the command and each bunched option', () => {
    expect(shape('ls -la')).toEqual([
      ['ls', 'command'],
      ['-l', 'option'],
      ['-a', 'option'],
    ])
    expect(part('ls -la', 'ls').explanation).toBe('List what is here.')
    expect(part('ls -la', '-l').explanation).toMatch(/^Long listing/)
    expect(part('ls -la', '-l').notes[0]).toBe('Short options can share one dash: -la is the same as -l -a.')
    expect(part('ls -la', '-a').explanation).toMatch(/hidden names/)
  })

  it('2. find . -name "*.log" -delete: path, quoted pattern, and an action Pip does not know', () => {
    const line = 'find . -name "*.log" -delete'
    expect(shape(line)).toEqual([
      ['find', 'command'],
      ['.', 'argument'],
      ['-name "*.log"', 'option'],
      ['-delete', 'unknown'],
    ])
    expect(part(line, '.').explanation).toMatch(/^Where to start searching/)
    expect(part(line, '.').notes).toContain('. means the folder you are in now.')
    expect(part(line, '-name "*.log"').explanation).toBe('Keeps only the names that match *.log.')
    expect(part(line, '-name "*.log"').notes[0]).toMatch(/quotes stop the shell from swapping the pattern/)
    expect(part(line, '-delete').explanation).toBe(
      "Pip doesn't know -delete for find yet. So Pip can't say how find reads the words after it.",
    )
  })

  it('3. find with an unquoted pattern warns that the shell may expand it', () => {
    expect(part('find docs -name *.txt', '-name *.txt').notes.join(' ')).toMatch(/Quote it, like '\*\.log'/)
    expect(part('find docs -type d', '-type d').explanation).toBe('Keeps only directories.')
    expect(part('find docs -type l', '-type l').kind).toBe('unknown')
  })

  it('4. rm -rf old_logs', () => {
    expect(shape('rm -rf old_logs')).toEqual([
      ['rm', 'command'],
      ['-r', 'option'],
      ['-f', 'option'],
      ['old_logs', 'argument'],
    ])
    expect(part('rm -rf old_logs', 'old_logs').explanation).toBe('A file to delete (with -r, a directory too).')
  })

  it('5. cp -rv photos backup: sources, then where the copy goes', () => {
    expect(part('cp -rv photos backup', 'photos').explanation).toBe('A file to copy (with -r, a directory too).')
    expect(part('cp -rv photos backup', 'backup').explanation).toBe(
      'Where the copy goes: a new name, or a directory to copy into.',
    )
    expect(part('cp a b c dir', 'b').explanation).toMatch(/^A file to copy/)
    expect(part('cp a b c dir', 'dir').explanation).toMatch(/^Where the copy goes/)
    expect(part('cp -i a b', '-i').explanation).toMatch(/the answer is always no/)
  })

  it('6. mv notes.txt docs/', () => {
    expect(part('mv notes.txt docs/', 'notes.txt').explanation).toBe('A file or directory to move.')
    expect(part('mv notes.txt docs/', 'docs/').explanation).toMatch(/^Where it goes/)
  })

  it('7. head and tail: -n with a value, the old -N form, -n -N and +N', () => {
    expect(part('head -n 3 app.log', '-n 3').explanation).toBe('Prints the first 3 lines instead of 10.')
    expect(part('head -n3 app.log', '-n3').explanation).toBe('Prints the first 3 lines instead of 10.')
    expect(part('head -5 app.log', '-5').explanation).toBe(
      'An old short way to write -n 5: it prints the first 5 lines instead of 10.',
    )
    expect(part('head -n -2 app.log', '-n -2').explanation).toBe('Prints every line except the last 2.')
    expect(part('tail -n +5 app.log', '-n +5').explanation).toBe('Prints from line 5 to the end.')
    expect(part('tail --lines=20 log', '--lines=20').explanation).toBe('Prints the last 20 lines instead of 10.')
    expect(part('head -n lots app.log', '-n lots').kind).toBe('unknown')
    expect(part('head -n', '-n').explanation).toMatch(/needs a value after it/)
  })

  it('8. chmod: number modes, letter modes, -x as a mode, and modes Pip does not explain', () => {
    expect(part('chmod 600 secret.txt', '600').explanation).toBe(
      'The new permissions, called the MODE. 600 means: the owner can read and write, the group has no permissions, everyone else has no permissions (4 = read, 2 = write, 1 = execute, added up).',
    )
    expect(part('chmod u+x script.sh', 'u+x').explanation).toBe(
      'The new permissions, called the MODE. u+x: gives the owner execute permission.',
    )
    expect(part('chmod -R go-w site', '-R').kind).toBe('option')
    expect(part('chmod -R go-w site', 'go-w').explanation).toMatch(/takes write permission away from the group and everyone else/)
    expect(part('chmod -x run.sh', '-x').kind).toBe('argument')
    expect(part('chmod -x run.sh', '-x').explanation).toMatch(/umask/)
    expect(shape('chmod -Rv 755 site').map(([, k]) => k)).toEqual(['command', 'option', 'option', 'argument', 'argument'])
    expect(part('chmod 4755 bin', '4755').kind).toBe('unknown')
    expect(part('chmod a=r f', 'a=r').explanation).toMatch(/gives everyone exactly read permission, and no more/)
  })

  it('9. mkdir -p with a deep path', () => {
    expect(part('mkdir -p projects/2026/notes', '-p').explanation).toMatch(/missing parent directories/)
    expect(part('mkdir -p projects/2026/notes', 'projects/2026/notes').explanation).toBe('A directory to create.')
  })

  it('10. echo with quotes keeps spaces; echo has no options in Pip\'s shell', () => {
    const quoted = part('echo "hello   world"', '"hello   world"')
    expect(quoted.notes).toContain('The quotes keep it as one word, spaces and all.')
    expect(part('echo "hello   world"', 'echo').notes).toContain('This one is built into bash itself, not a separate program.')
    expect(part('echo -n hi', '-n')).toMatchObject({ kind: 'unknown', explanation: "Pip doesn't know the option -n for echo yet." })
    expect(part('echo --help', '--help').kind).toBe('unknown')
  })

  it('11. an unquoted * pattern is expanded by the shell', () => {
    expect(part('ls *.txt', '*.txt').notes[0]).toMatch(/^\* and \? make a pattern/)
  })

  it('12. sudo, then the command it runs', () => {
    const line = 'sudo rm -rf --no-preserve-root /'
    expect(shape(line).map(([, k]) => k)).toEqual(['sudo', 'command', 'option', 'option', 'option', 'argument'])
    expect(part(line, '--no-preserve-root').explanation).toMatch(/delete \/ itself/)
    expect(part(line, '/').notes).toContain(
      'It starts with /, so it is an absolute path: it starts from the top of the filesystem.',
    )
    expect(part('sudo -u bob ls', '-u bob ls').kind).toBe('unknown')
  })

  it('13. a command Pip does not know: no guessing about it or its words', () => {
    expect(shape('grep error app.log')).toEqual([
      ['grep', 'unknown'],
      ['error app.log', 'unknown'],
    ])
    expect(part('grep error app.log', 'grep').explanation).toBe("Pip doesn't know the command grep yet.")
  })

  it('14. pipes, comments and variables: Pip names them and stops', () => {
    expect(shape('ls | wc -l')).toEqual([
      ['ls', 'command'],
      ['| wc -l', 'operator'],
    ])
    expect(part('ls | wc -l', '| wc -l').explanation).toMatch(/^In bash, \| is a pipe/)
    expect(part('cat a # note', '# note').explanation).toMatch(/starts a comment/)
    expect(part('echo $HOME', '$HOME').kind).toBe('operator')
    expect(part('echo "$HOME"', '"$HOME"').notes.join(' ')).toMatch(/Inside double quotes, bash still swaps \$/)
  })

  it('15. unknown options, a lone -, and words a command does not use', () => {
    expect(part('ls -lz', '-z').explanation).toBe("Pip doesn't know the option -z for ls yet.")
    expect(part('wc --bogus log', '--bogus').kind).toBe('unknown')
    expect(part('cat -', '-').kind).toBe('unknown')
    expect(part('pwd extra', 'extra').explanation).toBe("Pip doesn't know what pwd does with this word yet.")
    expect(part('cat -n f', '-n').kind).toBe('unknown')
  })

  it('16. -- ends the options', () => {
    expect(part('rm -- -weird', '--').kind).toBe('end')
    expect(part('rm -- -weird', '-weird').kind).toBe('argument')
  })

  it('17. paths: ~, .. and a backslash before a space', () => {
    expect(part('ls ~/docs', '~/docs').notes).toContain('~ means your home folder.')
    expect(part('cd ..', '..').notes).toContain('.. means the folder one level up.')
    expect(shape('ls my\\ folder')).toEqual([
      ['ls', 'command'],
      ['my\\ folder', 'argument'],
    ])
    expect(part('ls my\\ folder', 'my\\ folder').notes[0]).toMatch(/backslash makes the next character plain/)
  })

  it('18. --help right after the command', () => {
    expect(part('ls --help', '--help').explanation).toBe(
      'Shows a short help text for this command instead of running it.',
    )
  })

  it('19. an unclosed quote is explained, not split', () => {
    const e = explainLine("cat 'unclosed")
    expect(e.ok).toBe(false)
    if (!e.ok) expect(e.explanation).toMatch(/never closed/)
  })

  it('20. an empty line has no parts', () => {
    expect(explainLine('   ')).toEqual({ ok: true, parts: [] })
  })
})

describe('the docs match what the shell really does', () => {
  const state = () =>
    createShellState({ seedFs: dir({ home: dir({ pip: dir({ 'a.txt': file('a'), d: dir() }) }) }), cwd: '/home/pip' })
  const run = (line: string) => runCommand(state(), line, { commands: ALL_COMMANDS })
  const rejected = (stderr: string) => /invalid option|unrecognized option|unknown predicate/.test(stderr)

  for (const name of ALL_COMMANDS) {
    const cmd = registry[name]
    for (const o of cmd.options ?? []) {
      const value = o.value ? ' 1' : ''
      if (o.short) {
        it(`${name} accepts -${o.short}`, () => expect(rejected(run(`${name} -${o.short}${value} a.txt`).stderr)).toBe(false))
      }
      if (o.long) {
        it(`${name} accepts --${o.long}`, () =>
          expect(rejected(run(`${name} --${o.long}${o.value ? '=1' : ''} a.txt`).stderr)).toBe(false))
      }
    }
    for (const e of cmd.expression ?? []) {
      it(`${name} accepts ${e.word}`, () => expect(rejected(run(`${name} . ${e.word}${e.value ? ' f' : ''}`).stderr)).toBe(false))
    }
    // Commands that read options the GNU way reject every letter they do not document.
    if (cmd.options && !cmd.optionWord) {
      it(`${name} rejects every option letter it does not document`, () => {
        const known = new Set(cmd.options?.map((o) => o.short))
        const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ' + (cmd.countShorthand ? '' : '0123456789')
        for (const c of letters) {
          if (known.has(c)) continue
          expect(rejected(run(`${name} -${c} a.txt`).stderr), `${name} -${c}`).toBe(true)
        }
      })
    }
  }

  it('find rejects a test it does not document', () => {
    expect(run('find . -delete').stderr).toContain('unknown predicate')
  })

  it("chmod's options bunch like GNU's, and any other dash word is a mode", () => {
    for (const w of ['-R', '-v', '-Rv', '-vR', '--recursive', '--verbose', '--']) expect(chmodOptionWord(w), w).toBe(true)
    for (const w of ['-x', '-w', '-rwx', '-c', '600']) expect(chmodOptionWord(w), w).toBe(false)
    expect(run('chmod -Rv 700 d').stderr).toBe('')
    expect(run('chmod -Rv 700 d').stdout).toContain("mode of 'd' changed")
  })

  it('every mode describeMode explains is one chmod accepts', () => {
    for (const m of ['600', '755', '0644', '7', 'u+x', 'go-w', 'a=r', '+x', '-x', 'u=rw,go=']) {
      expect(describeMode(m), m).not.toBeNull()
      expect(run(`chmod ${m} a.txt`).stderr, m).toBe('')
    }
    for (const m of ['4755', 'u+s', 'g=u', 'u+X']) expect(describeMode(m), m).toBeNull()
  })

  it('man and --help show the same option docs', () => {
    const man = run('man rm').stdout
    expect(man).toContain('OPTIONS')
    expect(man).toContain('-r, --recursive')
    expect(man).toContain('--no-preserve-root')
    const help = run('head --help').stdout
    expect(help).toContain('Options:')
    expect(help).toContain('-n N, --lines=N')
    expect(run('man find').stdout).toContain('-name PATTERN')
  })

  it("echo --help just prints --help, like bash's echo", () => {
    expect(run('echo --help').stdout).toBe('--help')
  })

  it('no em dashes in any option, operand or test text', () => {
    for (const name of ALL_COMMANDS) {
      const cmd = registry[name]
      const texts = [
        ...(cmd.options ?? []).map((o) => optionText(o)),
        ...(cmd.expression ?? []).map((e) => optionText(e)),
        cmd.operands?.first ?? '',
        cmd.operands?.rest ?? '',
        cmd.operands?.last ?? '',
      ]
      for (const t of texts) expect(t, name).not.toMatch(/—/)
    }
  })
})

describe('tokenize reports quotes and operators', () => {
  it('keeps the raw word and says whether it was quoted', () => {
    const t = tokenize(`find . -name "*.log" my\\ file 'a b'`)
    if (!t.ok) throw new Error(t.error)
    expect(t.tokens.map((w) => [w.text, w.raw, w.quoted, w.glob])).toEqual([
      ['find', 'find', false, false],
      ['.', '.', false, false],
      ['-name', '-name', false, false],
      ['*.log', '"*.log"', true, false],
      ['my file', 'my\\ file', true, false],
      ['a b', "'a b'", true, false],
    ])
  })

  it('finds unquoted operators, a # at the start of a word, and $ inside double quotes', () => {
    const t = tokenize(`ls|wc 'a|b' x#y #c "$HOME" '$x'`)
    if (!t.ok) throw new Error(t.error)
    expect(t.tokens.map((w) => w.operators)).toEqual([['|'], [], [], ['#'], [], []])
    expect(t.tokens.map((w) => w.expandsInQuotes)).toEqual([false, false, false, false, true, false])
  })
})
