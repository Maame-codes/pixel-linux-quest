// Secret easter eggs. They are not in the command registry, so help, the
// spellbook, type, man and tab completion never show them: they are written
// down only here and in secrets.test.ts. Both work everywhere (levels and the
// sandbox), print a few lines, change nothing and claim nothing about Linux.
//
//   waddle   Pip waddles across the screen.
//   snack    Pip shares a fish from the Break Room snack machine.

const SECRETS = new Map<string, string>([
  ['waddle', [" ^ ^   ^ ^   ^ ^   ('v')", 'Pip waddles across the screen and back.', 'You found a secret!'].join('\n')],
  ['snack', ["  ><(((('>", 'Pip shares a fish from the snack machine in the Break Room.', 'You found a secret!'].join('\n')],
])

/** What a secret command prints, or null when the name is not a secret. */
export function secretOutput(name: string): string | null {
  return SECRETS.get(name) ?? null
}

/** The names of the secret commands (for tests). */
export const SECRET_NAMES: string[] = [...SECRETS.keys()]
