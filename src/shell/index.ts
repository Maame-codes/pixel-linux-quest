// Public surface of the shell engine.

export * from './types'
export { normalizePath, resolvePath, basename, dirname, shortenPath } from './path'
export { getNode, getDir, listDir, insertNode } from './fs'
export { registry, lookupCommand } from './commands'
export {
  createShellState,
  runCommand,
  availableCommands,
  type RunOptions,
  type CreateStateOptions,
} from './engine'
export { ALL_COMMANDS } from './commands'
export { tokenize, expandPattern, parseWords, type Token } from './parse'
export { analyzeDanger, isForkBomb, SYSTEM_DIRS, type Danger } from './danger'
export { explainMistake, editDistance, COMMAND_WORLDS, WORLD_NAMES, type ExplainOptions } from './explain'
export { complete, type Completion } from './complete'
export { explainLine, type ExplainedPart, type LineExplanation, type PartKind } from './explainLine'
