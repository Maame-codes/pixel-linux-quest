// Prints the scores of the Lighthouse runs that `lhci collect` left in
// .lighthouseci/, so they can be read in the terminal and in the CI log.
// The minimum scores themselves are checked by `lhci assert` (lighthouserc.json).
import { readdirSync, readFileSync } from 'node:fs'

const DIR = '.lighthouseci'
const CATEGORIES = ['performance', 'accessibility']

const runs = new Map()
for (const file of readdirSync(DIR).filter((name) => /^lhr-.*\.json$/.test(name))) {
  const report = JSON.parse(readFileSync(`${DIR}/${file}`, 'utf8'))
  const path = new URL(report.requestedUrl).pathname
  const scores = runs.get(path) ?? Object.fromEntries(CATEGORIES.map((c) => [c, []]))
  for (const category of CATEGORIES) scores[category].push(Math.round(report.categories[category].score * 100))
  runs.set(path, scores)
}

console.log('Lighthouse scores for each run (0 to 100):')
for (const [path, scores] of runs) {
  console.log(`  ${path}`)
  for (const category of CATEGORIES) {
    console.log(`    ${category}: ${scores[category].sort((a, b) => a - b).join(', ')}`)
  }
}
