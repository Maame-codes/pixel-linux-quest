# Redesign icons

Each icon is a 12 by 12 pixel grid. One character is one pixel. A dot is an empty pixel.
Build them the same way src/components/Pip.tsx builds Pip: rectangles in an SVG with crisp edges.

## Colour key

- `g` = #38b764
- `L` = #a7f070
- `y` = #ffcd75
- `s` = #41a6f6
- `o` = #ef7d57
- `d` = #5d275d
- `r` = #b13e53
- `w` = #f4f4f4
- `c` = #73eff7
- `k` = #0f1020
- `e` = #94b0c2
- `b` = #3b5dc9
- `n` = #566c86
- `X` = the colour passed in (used by the arcade cabinet)

Two of these colours are not in src/styles/tokens.css yet: #5d275d and #b13e53. Add them as tokens.

## island: World 1, Penguin Island

```
............
......gg....
....gggggg..
...gg.rg.gg.
......r.....
......r.....
.....rr.....
..yyyyyyyy..
.yyyyyyyyyy.
ssssssssssss
.ssssssssss.
............
```

## cave: World 2, Command Caves

```
............
....oooo....
...oooooo...
..oooooooo..
.oooooooooo.
.ooodddoooo.
oooddddddooo
oooddddddooo
oooddyyddooo
oooddyyddooo
oooddddddooo
............
```

## tree: World 3, File Forest

```
.....gg.....
....gggg....
...gggggg...
..gggLgggg..
.gggggggLgg.
.gggggggggg.
..gggggggg..
...gggggg...
.....rr.....
.....rr.....
....rrrr....
............
```

## peak: World 4, Process Peaks

```
............
.....ww.....
....wwww....
....rwwr....
...rrrrrr...
...rrrrrr..r
..rrrrrrrrrr
.rrrrrrrrrrr
rrrrrrrrrrrr
rrrrrrrrrrrr
rrrrrrrrrrrr
............
```

## snow: World 5, Text Tundra

```
.....cc.....
.c...cc...c.
..c..cc..c..
...c.cc.c...
....cccc....
cccccccccccc
cccccccccccc
....cccc....
...c.cc.c...
..c..cc..c..
.c...cc...c.
.....cc.....
```

## castle: World 6, Script Castle

```
............
yy.yy..yy.yy
yy.yy..yy.yy
yyyyyyyyyyyy
yyyyyyyyyyyy
yydyyyyyydyy
yyyyyyyyyyyy
yyyyddddyyyy
yyyyddddyyyy
yyyyddddyyyy
yyyyddddyyyy
............
```

## lock: Locked

```
............
....eeee....
...e....e...
...e....e...
..eeeeeeee..
..eeeeeeee..
..eee..eee..
..eee..eee..
..eeeeeeee..
..eeeeeeee..
............
............
```

## star: Star (XP, next level, high score)

```
............
.....yy.....
.....yy.....
....yyyy....
yyyyyyyyyyyy
.yyyyyyyyyy.
..yyyyyyyy..
..yyyyyyyy..
.yyyy..yyyy.
.yy......yy.
............
............
```

## check: Tick (done)

```
............
..........LL
.........LLL
........LLL.
.......LLL..
LL....LLL...
LLL..LLL....
.LLLLLL.....
..LLLL......
...LL.......
............
............
```

## flag: Flag (cleared world)

```
............
...kooooo...
...kooooooo.
...kooooooo.
...kooooo...
...k........
...k........
...k........
...k........
..kkk.......
............
............
```

## cab: Arcade cabinet (X = that game's colour)

```
..kkkkkkkk..
..kXXXXXXk..
..kkkkkkkk..
..kddddddk..
..kdLLdddk..
..kdddydyk..
..kkkkkkkk..
.kXXyXXcXXk.
.kkkkkkkkkk.
..kXXXXXXk..
..kXXkkXXk..
..kXXXXXXk..
```

## cloud: Cloud

```
............
............
....ww......
...wwwww.w..
..wwwwwwwww.
.wwwwwwwwwww
............
............
............
............
............
............
```

## book: Book (read a lesson)

Added with the landing page (design-reference/redesign-2).

```
............
sssssbsssss.
swwwsbswwws.
swnwsbswnws.
swwwsbswwws.
swnwsbswnws.
swwwsbswwws.
swnwsbswnws.
swwwsbswwws.
sssssbsssss.
............
............
```

## terminal: Terminal (type commands)

Added with the landing page (design-reference/redesign-2).

```
............
nnnnnnnnnnnn
noyLnnnnnnnn
dddddddddddd
dLdddddddddd
ddLddddddddd
dLddLLLddddd
dddddddddddd
dddddddddddd
dddddddddddd
............
............
```

## medal: Medal (earn badges)

Added with the landing page (design-reference/redesign-2).

```
..ss....ss..
..sss..sss..
...ssssss...
....ssss....
...yyyyyy...
..yyyyyyyy..
..yyywwyyy..
..yyywwyyy..
..yyyyyyyy..
...yyyyyy...
............
............
```
