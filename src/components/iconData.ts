// The redesign's pixel icons, copied from design-reference/redesign/icons.md.
// Each icon is a 12 by 12 grid: one character is one pixel, a dot is empty.

/** What each letter paints. `X` is the colour passed to the icon. */
export const ICON_COLOURS: Readonly<Record<string, string>> = {
  g: '#38b764',
  L: '#a7f070',
  y: '#ffcd75',
  s: '#41a6f6',
  o: '#ef7d57',
  d: '#5d275d',
  r: '#b13e53',
  w: '#f4f4f4',
  c: '#73eff7',
  k: '#0f1020',
  e: '#94b0c2',
  b: '#3b5dc9',
  n: '#566c86',
}

export const ICON_SIZE = 12

/** The dark parts of an icon in its one-colour look. */
const MONO_DARK = '#333c57'

export const ICONS = {
  island: [
    '............',
    '......gg....',
    '....gggggg..',
    '...gg.rg.gg.',
    '......r.....',
    '......r.....',
    '.....rr.....',
    '..yyyyyyyy..',
    '.yyyyyyyyyy.',
    'ssssssssssss',
    '.ssssssssss.',
    '............',
  ],
  cave: [
    '............',
    '....oooo....',
    '...oooooo...',
    '..oooooooo..',
    '.oooooooooo.',
    '.ooodddoooo.',
    'oooddddddooo',
    'oooddddddooo',
    'oooddyyddooo',
    'oooddyyddooo',
    'oooddddddooo',
    '............',
  ],
  tree: [
    '.....gg.....',
    '....gggg....',
    '...gggggg...',
    '..gggLgggg..',
    '.gggggggLgg.',
    '.gggggggggg.',
    '..gggggggg..',
    '...gggggg...',
    '.....rr.....',
    '.....rr.....',
    '....rrrr....',
    '............',
  ],
  peak: [
    '............',
    '.....ww.....',
    '....wwww....',
    '....rwwr....',
    '...rrrrrr...',
    '...rrrrrr..r',
    '..rrrrrrrrrr',
    '.rrrrrrrrrrr',
    'rrrrrrrrrrrr',
    'rrrrrrrrrrrr',
    'rrrrrrrrrrrr',
    '............',
  ],
  snow: [
    '.....cc.....',
    '.c...cc...c.',
    '..c..cc..c..',
    '...c.cc.c...',
    '....cccc....',
    'cccccccccccc',
    'cccccccccccc',
    '....cccc....',
    '...c.cc.c...',
    '..c..cc..c..',
    '.c...cc...c.',
    '.....cc.....',
  ],
  castle: [
    '............',
    'yy.yy..yy.yy',
    'yy.yy..yy.yy',
    'yyyyyyyyyyyy',
    'yyyyyyyyyyyy',
    'yydyyyyyydyy',
    'yyyyyyyyyyyy',
    'yyyyddddyyyy',
    'yyyyddddyyyy',
    'yyyyddddyyyy',
    'yyyyddddyyyy',
    '............',
  ],
  lock: [
    '............',
    '....eeee....',
    '...e....e...',
    '...e....e...',
    '..eeeeeeee..',
    '..eeeeeeee..',
    '..eee..eee..',
    '..eee..eee..',
    '..eeeeeeee..',
    '..eeeeeeee..',
    '............',
    '............',
  ],
  star: [
    '............',
    '.....yy.....',
    '.....yy.....',
    '....yyyy....',
    'yyyyyyyyyyyy',
    '.yyyyyyyyyy.',
    '..yyyyyyyy..',
    '..yyyyyyyy..',
    '.yyyy..yyyy.',
    '.yy......yy.',
    '............',
    '............',
  ],
  check: [
    '............',
    '..........LL',
    '.........LLL',
    '........LLL.',
    '.......LLL..',
    'LL....LLL...',
    'LLL..LLL....',
    '.LLLLLL.....',
    '..LLLL......',
    '...LL.......',
    '............',
    '............',
  ],
  flag: [
    '............',
    '...kooooo...',
    '...kooooooo.',
    '...kooooooo.',
    '...kooooo...',
    '...k........',
    '...k........',
    '...k........',
    '...k........',
    '..kkk.......',
    '............',
    '............',
  ],
  cab: [
    '..kkkkkkkk..',
    '..kXXXXXXk..',
    '..kkkkkkkk..',
    '..kddddddk..',
    '..kdLLdddk..',
    '..kdddydyk..',
    '..kkkkkkkk..',
    '.kXXyXXcXXk.',
    '.kkkkkkkkkk.',
    '..kXXXXXXk..',
    '..kXXkkXXk..',
    '..kXXXXXXk..',
  ],
  cloud: [
    '............',
    '............',
    '....ww......',
    '...wwwww.w..',
    '..wwwwwwwww.',
    '.wwwwwwwwwww',
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
  ],
  book: [
    '............',
    'sssssbsssss.',
    'swwwsbswwws.',
    'swnwsbswnws.',
    'swwwsbswwws.',
    'swnwsbswnws.',
    'swwwsbswwws.',
    'swnwsbswnws.',
    'swwwsbswwws.',
    'sssssbsssss.',
    '............',
    '............',
  ],
  terminal: [
    '............',
    'nnnnnnnnnnnn',
    'noyLnnnnnnnn',
    'dddddddddddd',
    'dLdddddddddd',
    'ddLddddddddd',
    'dLddLLLddddd',
    'dddddddddddd',
    'dddddddddddd',
    'dddddddddddd',
    '............',
    '............',
  ],
  medal: [
    '..ss....ss..',
    '..sss..sss..',
    '...ssssss...',
    '....ssss....',
    '...yyyyyy...',
    '..yyyyyyyy..',
    '..yyywwyyy..',
    '..yyywwyyy..',
    '..yyyyyyyy..',
    '...yyyyyy...',
    '............',
    '............',
  ],
} as const satisfies Record<string, readonly string[]>

export type IconName = keyof typeof ICONS

export type IconRect = { x: number; y: number; w: number; fill: string }

/**
 * An icon's pixels as rectangles, one for each run of the same letter in a
 * row. `colour` paints the `X` pixels; `mono` paints every pixel one colour
 * (the grey look of something locked).
 */
export function iconRects(name: IconName, colour = ICON_COLOURS.e, mono?: string): IconRect[] {
  const rects: IconRect[] = []
  ICONS[name].forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let w = 1
      while (x + w < row.length && row[x + w] === ch) w++
      if (ch !== '.') {
        const own = ch === 'X' ? colour : ICON_COLOURS[ch]
        // In the one-colour look the outline and the dark parts (a door, a window) stay dark, so shapes still read.
        rects.push({ x, y, w, fill: !mono || ch === 'k' ? own : ch === 'd' ? MONO_DARK : mono })
      }
      x += w
    }
  })
  return rects
}
