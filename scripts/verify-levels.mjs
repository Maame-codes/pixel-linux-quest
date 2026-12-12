// Runs the commands of every level on a real Linux system and compares what
// real bash and GNU tools print with what the site's shell engine prints.
//
//   node scripts/verify-levels.mjs            (needs Docker; made for the CI runner)
//
// A level may only carry a `lastChecked` date when this script says it is
// fully checked (see "Last checked" in CLAUDE.md). The script fails when a
// level that has a date is not fully checked any more.
//
// How a session is run for real
// -----------------------------
// For each session a fresh container of IMAGE is started. As root, a user
// `pip` with home /home/pip is made and the session's seed filesystem is
// built: every file with its text (and the newline at the end that the engine
// assumes), owner, group, mode and change time. Directories that the image
// already has (/home, /var, /var/log, /etc, /srv and so on) keep their owner,
// group and mode and what is in them; only their change time is set to the
// seed's, like every other folder's, so that the line for `..` in `ls -la`
// can be compared. / itself is left as it is.
// Then an interactive bash is started as pip inside a pseudo terminal (with
// `script`), 80 columns wide, with LANG=C.UTF-8 and no startup files, and the
// lines are typed into it. The prompt is set to a marker that carries the
// exit status and the current folder, so for every line we get, exactly as a
// person at a terminal would see it: what was printed (stdout and stderr
// together), the exit status, and the folder afterwards.
//
// What is compared, and the only changes made before comparing
// ------------------------------------------------------------
// For every line: the printed text, the exit status and the current folder
// must be the same in real bash and in the engine. Before comparing:
//
// 1. Line ends. A terminal turns each newline into CR LF; the CR is taken out.
// 2. The one newline at the very end of the output is dropped on both sides
//    (the engine keeps output without it).
// 3. `find` only: the lines are compared in sorted order. Real find prints in
//    the order the folder is stored on disk, which differs from one
//    filesystem to the next, so no order is "the" real one. The lines
//    themselves must still be identical. When the order differs, the report
//    says so.
//
// Nothing else is changed: dates in `ls -l`, sizes, totals, quote marks and
// spaces are compared as they are. (Seed files are given the same change time
// on both sides, so the dates can be compared.)

import { spawnSync } from 'node:child_process'
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { createServer } from 'vite'

import { lessonChecks } from './verify-levels.examples.mjs'

// The engine formats ls -l dates in local time, and the container runs in UTC.
process.env.TZ = 'UTC'

const IMAGE = process.env.VERIFY_IMAGE ?? 'ubuntu:24.04'
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const MARK = /@@P:(\d+):([^\n]*?)@@\r?\n/g
/** --engine-only: print what the engine says without Docker. Checks nothing. */
const ENGINE_ONLY = process.argv.includes('--engine-only')

// ---- Load the levels and the engine (TypeScript, through Vite) -------------

const server = await createServer({
  configFile: false,
  root: ROOT,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
})
const { LEVELS } = await server.ssrLoadModule('/src/content/levels/index.ts')
const shell = await server.ssrLoadModule('/src/shell/index.ts')
await server.close()

const { createShellState, runCommand, complete, shortenPath, ALL_COMMANDS, dir, file } = shell
const EXAMPLES = lessonChecks({ dir, file })

// ---- The engine side --------------------------------------------------------

const isAnswer = (line) => typeof line === 'object'
const commandLines = (lines) => lines.filter((l) => !isAnswer(l))

/** Run the lines in the engine. One result per command line: what the terminal shows, the exit status, the folder. */
function runInEngine(state, lines, commands) {
  const results = []
  for (const line of commandLines(lines)) {
    const r = runCommand(state, line, { commands })
    state = r.state
    results.push({
      line,
      text: [r.stdout, r.stderr].filter((t) => t !== '').join('\n'),
      code: r.code,
      cwd: shortenPath(state.cwd, state.home),
    })
  }
  return results
}

// ---- The real side ----------------------------------------------------------

const q = (text) => `'${String(text).replace(/'/g, `'\\''`)}'`

/** Shell lines (run as root) that build the engine's filesystem for real. */
function seedScript(state) {
  const out = ['touch /tmp/dirtimes']
  const walk = (node, abs) => {
    // /proc belongs to the running kernel and cannot be written. A seed that
    // describes another machine's kernel there is left out, so the real
    // answer (this container's kernel) shows up as a difference, as it should.
    if (abs === '/proc') return
    const meta = `${q(`${node.owner}:${node.group}`)} ${(node.mode & 0o7777).toString(8)} ${Math.floor(node.mtime / 1000)}`
    if (node.kind === 'dir') {
      if (abs !== '/') out.push(`mk ${q(abs)} ${meta}`)
      for (const [name, child] of Object.entries(node.children)) walk(child, abs === '/' ? `/${name}` : `${abs}/${name}`)
    } else {
      // The engine takes a file's text to end with a newline, unless it is empty.
      const text = node.content === '' ? '' : `${node.content}\n`
      out.push(`wr ${q(abs)} ${meta} ${Buffer.from(text, 'utf8').toString('base64') || "''"}`)
    }
  }
  walk(state.fs, '/')
  return out.join('\n')
}

const RUN_SH = (packages) => `#!/bin/bash
# Runs as root in the container. Its own output goes to stderr: stdout is the terminal transcript.
set -eu
exec 3>&1 1>&2
${packages.length > 0 ? `apt-get update -qq >/dev/null && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ${packages.join(' ')} >/dev/null` : ''}
useradd -M -d /home/pip -s /bin/bash pip
mk() { # path owner:group mode mtime
  if [ -d "$1" ]; then echo "kept the image's own $1"; else mkdir "$1"; chown "$2" "$1"; chmod "$3" "$1"; fi
  printf '%s %s\\n' "$4" "$1" >> /tmp/dirtimes
}
wr() { # path owner:group mode mtime base64
  printf '%s' "$5" | base64 -d > "$1"; chown "$2" "$1"; chmod "$3" "$1"; touch -d "@$4" "$1"
}
. /v/seed.sh
# Folder times last: making a file in a folder changes the folder's time.
while read -r t p; do touch -d "@$t" "$p"; done < /tmp/dirtimes
rm /tmp/dirtimes
cd /
exec 1>&3 3>&-
exec runuser -u pip -- env -i HOME=/home/pip USER=pip LOGNAME=pip SHELL=/bin/bash LANG=C.UTF-8 TERM=xterm \\
  PATH=/usr/local/bin:/usr/bin:/bin bash /v/pty.sh
`

const RC = `PS1='@@P:$?:\\w@@\\n'
unset HISTFILE
`

/**
 * Type `feed` (pieces of text, with a wait after each) into an interactive
 * bash in a container whose filesystem is `state.fs`. Returns the transcript
 * split at the prompts.
 */
function runForReal(state, startDir, feed, { readline = false, packages = [] } = {}) {
  if (ENGINE_ONLY) return { error: 'engine only, real Linux was not asked', transcript: '', prompts: [], outputs: [] }
  const work = mkdtempSync(join(tmpdir(), 'plq-verify-'))
  try {
    writeFileSync(join(work, 'seed.sh'), seedScript(state) + '\n')
    writeFileSync(join(work, 'run.sh'), RUN_SH(packages))
    writeFileSync(join(work, 'rc'), RC)
    const feeder = ['sleep 2']
    feed.forEach((piece, i) => {
      writeFileSync(join(work, `in.${i}`), piece.send)
      feeder.push(`cat /v/in.${i}`, `sleep ${piece.wait ?? 1}`)
    })
    writeFileSync(join(work, 'feed.sh'), feeder.join('\n') + '\n')
    // Echo is switched off so that typed lines are not mixed into the output
    // (bash's own line editor echoes by itself, so it is off too, except in
    // the checks that need the Tab key).
    const bash = `bash --noprofile --rcfile /v/rc ${readline ? '' : '--noediting '}-i`
    writeFileSync(
      join(work, 'pty.sh'),
      `bash /v/feed.sh | script -qfec ${q(`stty -echo cols 80 rows 24; cd ${q(startDir)} && exec ${bash}`)} /dev/null\n`,
    )
    // pip, inside the container, must be able to read these.
    chmodSync(work, 0o755)
    for (const name of readdirSync(work)) chmodSync(join(work, name), 0o644)
    const run = spawnSync('docker', ['run', '--rm', '-v', `${work}:/v:ro`, IMAGE, 'bash', '/v/run.sh'], {
      encoding: 'utf8',
      timeout: 180_000,
      maxBuffer: 16 * 1024 * 1024,
    })
    if (run.error) return { error: String(run.error), transcript: run.stdout ?? '', prompts: [], outputs: [] }
    const transcript = run.stdout
    const prompts = []
    const outputs = []
    let from = 0
    for (const m of transcript.matchAll(MARK)) {
      outputs.push(transcript.slice(from, m.index).replace(/\r\n/g, '\n').replace(/\n$/, ''))
      prompts.push({ code: Number(m[1]), cwd: m[2] })
      from = m.index + m[0].length
    }
    // outputs[0] is what came before the first prompt; outputs[n] is what line n printed.
    return { transcript, prompts, outputs, setupLog: run.stderr, status: run.status }
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

// ---- Comparing --------------------------------------------------------------

const sortedLines = (text) => text.split('\n').sort().join('\n')

function compareSession(session) {
  const state = createShellState({ seedFs: session.seedFs, cwd: session.startDir })
  const engine = runInEngine(state, session.lines, session.commands)
  const typed = session.lines.map((l) => (isAnswer(l) ? l.answer : l)).join('\n') + '\n'
  const real = runForReal(state, session.startDir, [{ send: typed, wait: 2 }])
  const rows = []
  const problems = []
  if (real.error) problems.push(`could not run: ${real.error}`)
  else if (real.prompts.length !== engine.length + 1)
    problems.push(
      `expected ${engine.length + 1} prompts from real bash, saw ${real.prompts.length} (exit ${real.status})\n${real.setupLog}\n${real.transcript}`,
    )
  else {
    if (real.outputs[0] !== '') problems.push(`bash printed something before the first prompt: ${JSON.stringify(real.outputs[0])}`)
    engine.forEach((e, i) => {
      const r = { text: real.outputs[i + 1], code: real.prompts[i + 1].code, cwd: real.prompts[i + 1].cwd }
      const isFind = e.line.trim().split(/\s+/)[0] === 'find'
      const sameText = isFind ? sortedLines(e.text) === sortedLines(r.text) : e.text === r.text
      const row = {
        line: e.line,
        real: r,
        engine: e,
        same: sameText && e.code === r.code && e.cwd === r.cwd,
        orderDiffers: isFind && sameText && e.text !== r.text,
      }
      rows.push(row)
    })
  }
  return { ...session, engine, rows, problems, ok: problems.length === 0 && rows.every((r) => r.same) }
}

function runRealCheck(check, level, commands) {
  const seedFs = check.seed === 'level' ? levelSeed(level) : check.seed
  const state = createShellState({ seedFs, cwd: check.startDir })
  const real = runForReal(state, check.startDir, check.feed, { readline: check.readline, packages: check.packages ?? [] })
  let realOk = false
  let engineOk = false
  try {
    realOk = !real.error && check.expect(real) === true
  } catch {
    realOk = false
  }
  try {
    engineOk =
      check.engine({
        complete,
        state,
        commands,
        run: (line) => runCommand(state, line, { commands }),
      }) === true
  } catch {
    engineOk = false
  }
  return { ...check, real, realOk, engineOk, ok: realOk && engineOk }
}

// ---- Sessions of a level ----------------------------------------------------

function levelSeed(level) {
  if (level.test.kind === 'challenge') return level.test.seedFs
  throw new Error(`${level.id}: seed 'level' needs a challenge level`)
}

function sessionsOf(level) {
  const sessions = []
  const test = level.test
  // A level made of tasks: each task has a terminal and a machine of its own.
  for (const [i, task] of (level.tasks ?? []).entries()) {
    sessions.push({
      name: `task ${i + 1}, ${task.title} (the answer of every step, in order)`,
      seedFs: task.practice.seedFs,
      startDir: task.practice.startDir,
      commands: task.practice.commands,
      lines: task.practice.objectives.map((o) => o.answer),
    })
  }
  if (test.kind === 'challenge') {
    sessions.push({
      name: 'quest (the answer of every objective, in order)',
      seedFs: test.seedFs,
      startDir: test.startDir,
      commands: test.commands,
      lines: test.objectives.map((o) => o.answer),
    })
  }
  if (test.kind === 'spot') {
    test.cases.forEach((c, i) => {
      sessions.push({ name: `case ${i + 1}`, seedFs: c.seedFs, startDir: c.startDir, commands: ALL_COMMANDS, lines: c.commands, error: c.error })
    })
  }
  const commands = test.kind === 'challenge' ? test.commands : ALL_COMMANDS
  for (const s of EXAMPLES[level.id]?.sessions ?? []) {
    sessions.push({ ...s, name: `lesson examples (${s.name})`, seedFs: s.seed === 'level' ? levelSeed(level) : s.seed, commands })
  }
  return { sessions, commands }
}

/** Every piece of `code` in the lesson pages and the recap. */
function codeSpans(level) {
  const text = [...level.lessonPages, ...level.recap].join('\n')
  return [...new Set([...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]))]
}

/** Is this span of the lesson covered by something that was run and matched? Returns the problem, or null. */
function spanProblem(span, how, rows, realChecks) {
  if (!how) return 'not listed in scripts/verify-levels.examples.mjs'
  const line = how.run ?? how.usage ?? how.part ?? how.output
  if (how.real !== undefined) {
    const check = realChecks.find((c) => c.name === how.real)
    if (!check) return `no real check called ${how.real}`
    return check.ok ? null : `the real check ${how.real} did not pass`
  }
  if (line === undefined) return 'no run, usage, part, output or real'
  const ran = rows.filter((r) => r.line === line)
  if (ran.length === 0) return `the line "${line}" was not run`
  if (!ran.every((r) => r.same)) return `the line "${line}" did not match`
  if (how.run !== undefined && how.run !== span) return `"run" must be the span itself`
  if (how.part !== undefined && !line.includes(span)) return `"${span}" is not part of "${line}"`
  if (how.output !== undefined && !ran.some((r) => r.real.text.includes(span) && r.engine.text.includes(span)))
    return `"${line}" did not print "${span}"`
  return null
}

// ---- Run everything ---------------------------------------------------------

const log = (text = '') => console.log(text)
const indent = (text, pad = '      ') => (text === '' ? `${pad}(nothing)` : text.split('\n').map((l) => pad + l).join('\n'))

function versions() {
  if (ENGINE_ONLY) return ['ENGINE ONLY: nothing below was run on real Linux, so nothing is checked.']
  const probe = [
    '. /etc/os-release; echo "container: $PRETTY_NAME"',
    'echo "kernel: $(uname -sr)"',
    'echo "bash: $(bash --version | head -n 1)"',
    'echo "coreutils: $(ls --version | head -n 1)"',
    'echo "findutils: $(find --version | head -n 1)"',
    'echo "util-linux: $(script --version)"',
    'echo "date in the container: $(date -u +%Y-%m-%dT%H:%M:%SZ)"',
  ].join('; ')
  const run = spawnSync('docker', ['run', '--rm', IMAGE, 'bash', '-c', probe], { encoding: 'utf8', timeout: 180_000 })
  if (run.status !== 0) {
    console.error(`Could not start a ${IMAGE} container. Is Docker running?\n${run.stderr ?? run.error}`)
    process.exit(2)
  }
  const digest = spawnSync('docker', ['image', 'inspect', '--format', '{{index .RepoDigests 0}}', IMAGE], { encoding: 'utf8' })
  return [
    `runner image: ${process.env.ImageOS ?? 'unknown'} ${process.env.ImageVersion ?? ''} (${process.env.RUNNER_OS ?? process.platform})`,
    `container image: ${IMAGE} ${digest.stdout.trim()}`,
    ...run.stdout.trim().split('\n'),
    'locale in the session: LANG=C.UTF-8, terminal 80 columns',
  ]
}

const today = new Date().toISOString().slice(0, 10)
const env = versions()
log('== Where this ran ==')
env.forEach((l) => log(l))
log()

const summary = []
let failed = false

for (const level of LEVELS) {
  log(`== ${level.id} (World ${level.world}, Level ${level.level}: ${level.title}) ==`)
  if (level.test.kind === 'quiz') {
    log('  quiz level: no commands, so no date.')
    log()
    summary.push({ level, verdict: 'no date', why: 'quiz level, no commands to run' })
    if (level.lastChecked) failed = true
    continue
  }

  const { sessions, commands } = sessionsOf(level)
  const reasons = []
  const allRows = []
  let lineCount = 0

  for (const session of sessions) {
    const done = compareSession(session)
    allRows.push(...done.rows)
    lineCount += done.rows.length
    log(`  -- ${done.name}: ${done.ok ? 'MATCH' : 'DIFFERENT'} (start in ${done.startDir})`)
    for (const p of done.problems) {
      log(indent(p, '    ! '))
      reasons.push(`${done.name}: ${p.split('\n')[0]}`)
    }
    if (ENGINE_ONLY) for (const e of done.engine) log(`    site $ ${e.line}   [exit ${e.code}, then in ${e.cwd}]
${indent(e.text)}`)
    for (const row of done.rows) {
      log(`    ${row.same ? 'ok  ' : 'DIFF'} $ ${row.line}   [exit ${row.real.code}, then in ${row.real.cwd}]${row.orderDiffers ? '   (same lines, in another order)' : ''}`)
      if (row.same) log(indent(row.real.text))
      else {
        log(`      real Linux (exit ${row.real.code}, in ${row.real.cwd}):`)
        log(indent(row.real.text, '        | '))
        log(`      the site (exit ${row.engine.code}, in ${row.engine.cwd}):`)
        log(indent(row.engine.text, '        | '))
        reasons.push(`\`${row.line}\` differs`)
      }
    }
    if (done.error !== undefined) {
      const printed = done.rows.some((r) => r.real.text.split('\n').includes(done.error))
      log(`    ${printed ? 'ok  ' : 'DIFF'} real Linux printed the case's error line: ${done.error}`)
      if (!printed) reasons.push(`real Linux did not print the error line \`${done.error}\``)
    }
  }

  const realChecks = (EXAMPLES[level.id]?.real ?? []).map((c) => runRealCheck(c, level, commands))
  for (const c of realChecks) {
    log(`  -- real terminal check "${c.name}": ${c.ok ? 'PASS' : 'FAIL'} (real Linux ${c.realOk ? 'ok' : 'NOT ok'}, the site ${c.engineOk ? 'ok' : 'NOT ok'})`)
    log(`      ${c.what}`)
    if (!c.ok) {
      log(indent(JSON.stringify({ prompts: c.real.prompts, outputs: c.real.outputs, error: c.real.error, setup: c.real.setupLog }, null, 1), '        | '))
      reasons.push(`real terminal check "${c.name}" did not pass`)
    }
  }

  const spans = codeSpans(level)
  const table = EXAMPLES[level.id]?.spans ?? {}
  const spanProblems = spans.map((s) => [s, spanProblem(s, table[s], allRows, realChecks)]).filter(([, p]) => p !== null)
  log(`  -- lesson pages: ${spans.length} pieces of code, ${spans.length - spanProblems.length} checked`)
  for (const [s, p] of spanProblems) {
    log(`    DIFF \`${s}\`: ${p}`)
    reasons.push(`lesson code \`${s}\`: ${p}`)
  }

  const eligible = reasons.length === 0
  const verdict = eligible ? 'FULLY CHECKED' : 'NOT fully checked'
  log(`  => ${verdict}. lastChecked in the level file: ${level.lastChecked ?? 'none'}`)
  if (level.lastChecked && !eligible) {
    failed = true
    log(`  !! ${level.id} carries the date ${level.lastChecked} but is not fully checked. Take the date out, or fix what differs.`)
  }
  log()
  summary.push({
    level,
    verdict: eligible ? 'fully checked' : 'no date',
    why: eligible ? `${lineCount} command lines and ${spans.length} pieces of lesson code matched` : [...new Set(reasons)].join('; '),
  })
}

log('== Summary ==')
for (const s of summary) log(`${s.verdict === 'fully checked' ? 'CHECKED ' : 'NO DATE '} ${s.level.id}: ${s.why}`)
log()
log(`Levels that are fully checked may carry lastChecked: '${today}' (the day of this run, UTC).`)

if (process.env.GITHUB_STEP_SUMMARY) {
  const md = [
    '## Lessons checked on real Linux',
    '',
    ...env.map((l) => `- ${l}`),
    '',
    '| Level | Result | Date in the file | Details |',
    '| --- | --- | --- | --- |',
    ...summary.map((s) => `| ${s.level.id} | ${s.verdict} | ${s.level.lastChecked ?? ''} | ${s.why.replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`),
    '',
  ]
  mkdirSync(dirname(process.env.GITHUB_STEP_SUMMARY), { recursive: true })
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join('\n'))
}

if (failed) {
  console.error('A level carries a lastChecked date that this run does not support.')
  process.exit(1)
}
