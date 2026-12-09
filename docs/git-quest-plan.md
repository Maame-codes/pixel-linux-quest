# Git Quest: plan

This is a plan only. Nothing in it is built yet. It says which git commands Pip's terminal would simulate, how a pretend repository would be stored, how the worlds would be laid out and what to build first.

Status: draft for the maintainer to review (issue #57).

## How the git facts in this plan were checked

Every git message in this plan was copied from a real git, run in throwaway repositories in an empty temp folder.

| What | Value |
| --- | --- |
| Git version | `git version 2.52.0.windows.1` (Git for Windows) |
| Config | An empty global config and no system config, so every default and every `hint:` line is git's own |
| Identity | `git -c user.name=Pip -c user.email=pip@example.com` |
| Output | Captured through a pipe, not a real terminal |

Three things follow from that setup. They are repeated in "Facts to check" at the end.

1. **Wording changes between git versions.** The messages below are those of git 2.52. Older versions word some of them differently.
2. **`hint:` lines depend on config.** Each hint can be turned off with an `advice.*` setting, and git prints the name of that setting in the hint.
3. **Some behaviour only happens in a real terminal.** Colours, the pager, the editor and the `(HEAD -> main)` decoration of `git log` were not seen through the pipe. Where the plan relies on them, it says so.

In the code blocks below, the lines that list file names in `git status` start with one tab character in real git. They are shown here with 8 spaces.

## 1. Goal and scope

**Goal.** Git Quest is the next learning path after the Linux worlds. It is the first topic of the "DevOps Engineer roadmap" on the site's roadmap. A learner who can move around a terminal learns to save their work with git: make a repository, commit, look at history, undo a mistake, work on a branch and merge it.

**Same recipe as the Linux path.** Short lessons, then a test in the pocket terminal. Real-world missions, recall objectives and a boss level per world, as in the design rules for World 3 onwards.

**In scope for the first release of Git Quest.**

- Local git only, in one pretend repository at a time.
- Nine commands: `init`, `status`, `add`, `commit`, `log`, `branch`, `switch`, `merge`, `restore`.
- Two worlds (section 5).

**Out of scope for now.**

- Anything that needs a second repository: `clone`, `remote`, `push`, `pull`, `fetch`. These need a pretend remote and get their own world later.
- GitHub, pull requests and code review. Git is not GitHub, and a lesson says so.
- The commands in the "later" list in section 2.

**No promises.** Git Quest is coming later. This plan sets no dates. It says nothing about certificates: whether Git Quest has one, and whether it changes the Linux certificate, is an open question in section 7.

## 2. Commands

`git` is one program with subcommands. The plan calls each one by its full name, like `git status`.

### 2.1 Every git command

These apply to all subcommands.

| Situation | What git prints | Exit code |
| --- | --- | --- |
| Any subcommand outside a repository (except `init`) | `fatal: not a git repository (or any of the parent directories): .git` | 128 |
| Unknown subcommand, nothing close | `git: 'frobnicate' is not a git command. See 'git --help'.` | 1 |
| Unknown subcommand, one close match | The same line for `stauts`, an empty line, `The most similar command is`, then a tab and `status` | 1 |
| Unknown option | ``error: unknown option `foo'`` then the usage text of that subcommand | 129 |
| `git --version` or `git version` | `git version 2.52.0.windows.1` on the test machine. The simulation needs its own version string (open question) | 0 |
| `git` with no words | A usage summary and the list of common commands | 1 |

A repository is found by walking up from the current folder, so every command works from a subfolder too. `git status` then shows paths relative to the folder you are in (checked: in `css/`, the file shows as `site.css`, not `css/site.css`).

**Where messages go.** Real git writes some harmless messages to the error stream. `Switched to branch 'main'` and `Already on 'main'` go to stderr with exit code 0. Status, commit summaries, merge output (also the conflict lines) and `Deleted branch` go to stdout. Errors (`fatal:`, `error:`, `hint:`) go to stderr. The engine should keep the same streams, and the terminal should colour a line as an error by exit code, not by stream, so "Switched to branch" does not look like a failure.

### 2.2 First list

For each command: the options the simulation would support, what it prints and its common errors. Anything not listed is not supported and gets git's own "unknown option" error.

#### git init

| Form | Supported |
| --- | --- |
| `git init` | Make the current folder a repository |
| `git init DIRECTORY` | Make (and create, if missing) that folder a repository |
| `git init -b NAME`, `--initial-branch=NAME` | Choose the name of the first branch |

Output with `-b main`:

```
Initialized empty Git repository in /home/pip/site/.git/
```

Run again in the same folder, it deletes nothing:

```
Reinitialized existing Git repository in /home/pip/site/.git/
```

**The name of the first branch is not fixed.** It comes from the `init.defaultBranch` setting. With that setting empty, git 2.52 uses `master` and prints this after the first line:

```
hint: Using 'master' as the name for the initial branch. This default branch name
hint: will change to "main" in Git 3.0. To configure the initial branch name
hint: to use in all of your new repositories, which will suppress this warning,
hint: call:
hint:
hint: 	git config --global init.defaultBranch <name>
hint:
hint: Names commonly chosen instead of 'master' are 'main', 'trunk' and
hint: 'development'. The just-created branch can be renamed via this command:
hint:
hint: 	git branch -m <name>
hint:
hint: Disable this message with "git config set advice.defaultBranchName false"
```

Many systems and hosting sites set `main`. Lessons must say "the first branch is usually called `main` or `master`, depending on the git version and its settings", never "git calls it main". Which name the simulation uses is an open question (section 7). The recommendation is to behave like a machine where `init.defaultBranch` is set to `main`, and to say so in the lesson.

#### git status

| Form | Supported |
| --- | --- |
| `git status` | The long form |
| `git status -s`, `--short` | One line per file with two status letters (maybe later, see below) |

Fresh repository:

```
On branch main

No commits yet

nothing to commit (create/copy files and use "git add" to track)
```

One new file, not added:

```
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        notes.txt

nothing added to commit but untracked files present (use "git add" to track)
```

After `git add notes.txt`, before the first commit:

```
On branch main

No commits yet

Changes to be committed:
  (use "git rm --cached <file>..." to unstage)
        new file:   notes.txt

```

After the commit:

```
On branch main
nothing to commit, working tree clean
```

Later, with one staged file, one changed file and one new file:

```
On branch main
Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
        new file:   todo.txt

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
        modified:   notes.txt

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        plan.txt

```

Details that the simulation must get right:

- Before the first commit the unstage hint is `git rm --cached`. After it, the hint is `git restore --staged`.
- When a tracked file was deleted, the line is `deleted:    about.md` and the first hint becomes `(use "git add/rm <file>..." to update what will be committed)`.
- The closing line is `no changes added to commit (use "git add" and/or "git commit -a")` when files are changed but nothing is staged. There is no closing line when something is staged.
- A new folder shows as one line with a slash, `docs/`, not as its files. An empty folder is not shown at all: git tracks files, not folders.
- A file moved with `mv` shows as `deleted:` plus an untracked file. Once both are staged it shows as `renamed:    keep.txt -> kept.txt`.
- On a detached HEAD the first line is `HEAD detached at 7144779`.
- During a conflicted merge, see `git merge`.

`--short` prints lines like ` M README.md` and `A  z.txt`, and nothing at all when the tree is clean. It is useful but adds a second format to teach. Recommendation: leave it out of the first build.

#### git add

| Form | Supported |
| --- | --- |
| `git add FILE...` | Stage files or folders |
| `git add .` | Stage everything in this folder and below |
| `git add -A`, `--all` | Stage everything in the repository |

It prints nothing when it works. Adding a deleted file stages the deletion. Adding an empty folder does nothing and prints nothing.

| Mistake | What git prints | Exit code |
| --- | --- | --- |
| A name that does not exist | `fatal: pathspec 'nope.txt' did not match any files` | 128 |
| No names | `Nothing specified, nothing added.` then `hint: Maybe you wanted to say 'git add .'?` and a "Disable this message" hint | 0 |

#### git commit

| Form | Supported |
| --- | --- |
| `git commit -m "MESSAGE"` | Commit what is staged |
| `git commit -a -m "MESSAGE"`, `-am` | First stage every changed or deleted tracked file (not new files), then commit |
| `-m` twice | The second message becomes a second paragraph |

First commit:

```
[main (root-commit) 53fdda7] Add notes
 1 file changed, 1 insertion(+)
 create mode 100644 notes.txt
```

Later commits:

```
[main 7e65f5e] Make it red
 1 file changed, 1 insertion(+), 1 deletion(-)
```

Other lines seen: `2 files changed, 2 insertions(+)`, `1 file changed, 0 insertions(+), 0 deletions(-)` for an empty file, ` delete mode 100644 kept.txt` and ` rename keep.txt => kept.txt (100%)`. On a detached HEAD the first line starts with `[detached HEAD 1a7bbab]`.

| Mistake | What git prints | Exit code |
| --- | --- | --- |
| Nothing staged, clean tree | `On branch main` and `nothing to commit, working tree clean` | 1 |
| Nothing staged, but changes exist | The whole `git status` text, ending in `no changes added to commit ...` or `nothing added to commit but untracked files present ...` | 1 |
| Nothing staged, before the first commit | The status text with `Initial commit` in place of `No commits yet` | 1 |
| `-m` with no message after it | ``error: switch `m' requires a value`` | 129 |
| `-m ""` | `Aborting commit due to empty commit message.` | 1 |
| Files still in conflict | `error: Committing is not possible because you have unmerged files.`, two `hint:` lines, `fatal: Exiting because of an unresolved conflict.` | 128 |

**No editor.** Real `git commit` without `-m` opens a text editor for the message. The pocket terminal has no editor. A real git prints `Aborting commit due to empty commit message.` when the editor is closed with nothing typed, so the simulation prints that line, and Pip explains that a real git would have opened an editor and that `-m` gives the message on the command line. The one exception is finishing a merge: there git already has a message ("Merge branch 'blue'"), so plain `git commit` works.

**Identity.** A real git refuses to commit until it knows a name and an email (`Author identity unknown`, `*** Please tell me who you are.`). The simulation acts like a machine where that is already set to Pip. A lesson page shows the two `git config --global` lines a learner needs on their own computer. `git config` itself is on the later list.

#### git log

| Form | Supported |
| --- | --- |
| `git log` | The full form, newest first |
| `git log --oneline` | Short id and first line of the message |
| `git log -n N`, `-N` | Only the newest N commits |
| `git log --graph` (with `--oneline`) | Draw the branch lines. Needed for the merge levels |

```
commit 53fdda7247d51dde47cc5f0546b0aa64c93e2bf5
Author: Pip <pip@example.com>
Date:   Wed Dec 9 18:03:54 2026 +0000

    Add notes
```

```
7074003 Add todo
53fdda7 Add notes
```

A merge commit has one more line, after the `commit` line: `Merge: 9f9e955 079ccc0`.

`--oneline --graph` after a merge:

```
*   aa3508a Merge branch 'contact'
|\  
| * 079ccc0 Add contact page
* | 9f9e955 Welcome line
|/  
* 5094153 Grow about page
```

**Decoration.** In a real terminal, git adds branch names to the newest lines: `commit cf2c432... (HEAD -> main)` and `5094153 (HEAD -> main, about) Grow about page`. Through a pipe it leaves them out, and that is what the test captured. With `--decorate=short` the test showed the exact form, also `(HEAD)` alone on a detached HEAD. The pocket terminal is a terminal, so the simulation should show the decoration. This is the default `log.decorate=auto` behaviour and is listed under "Facts to check".

**Pager.** In a real terminal a long `git log` opens in a pager (`less`), and `q` leaves it. The simulation prints everything at once. A lesson says so, as the Linux path does for `less`.

| Mistake | What git prints | Exit code |
| --- | --- | --- |
| No commits yet | `fatal: your current branch 'main' does not have any commits yet` | 128 |
| A name git does not know | `fatal: ambiguous argument 'nope': unknown revision or path not in the working tree.` and two more lines | 128 |
| `-n` with no number | `error: -n requires an argument` | 128 |

#### git branch

| Form | Supported |
| --- | --- |
| `git branch` | List branches, `*` marks the current one |
| `git branch NAME` | Make a branch at the current commit (does not switch) |
| `git branch -d NAME` | Delete a merged branch |
| `git branch -D NAME` | Delete a branch even if it is not merged |
| `git branch -m NEW`, `-m OLD NEW` | Rename (maybe later: only `git init` hints at it) |

```
  feature
* main
```

Before the first commit `git branch` prints nothing. On a detached HEAD the first line is `* (HEAD detached at 7144779)`. Deleting prints `Deleted branch fix (was 7074003).`

| Mistake | What git prints | Exit code |
| --- | --- | --- |
| The name is taken | `fatal: a branch named 'feature' already exists` | 128 |
| New branch before the first commit | `fatal: not a valid object name: 'main'` | 128 |
| A space in the name | `fatal: 'bad name' is not a valid branch name` and two `hint:` lines | 128 |
| Delete a missing branch | `error: branch 'nope' not found` | 1 |
| Delete a branch that is not merged | `error: the branch 'wip' is not fully merged`, then `hint: If you are sure you want to delete it, run 'git branch -D wip'` and a "Disable this message" hint | 1 |
| Delete the branch you are on | `error: cannot delete branch 'main' used by worktree at '/home/pip/site'` | 1 |
| `-d` with no name | `fatal: branch name required` | 128 |

#### git switch

| Form | Supported |
| --- | --- |
| `git switch NAME` | Go to a branch |
| `git switch -c NAME`, `--create` | Make a branch and go to it |
| `git switch -` | Go back to the branch you were on before |
| `git switch --detach COMMIT` | Look at an old commit (detached HEAD) |

Prints `Switched to branch 'feature'`, `Switched to a new branch 'fix'` or `Already on 'feature'`.

Changes that are not committed travel with you when the other branch does not touch those files. Git then lists them first, for example `M	README.md` (letter, tab, name), then the "Switched" line.

Detached HEAD:

- `git switch --detach 7144779` prints `HEAD is now at 7144779 Start the site`.
- Switching from one detached commit to a branch prints `Previous HEAD position was 7e65f5e Make it red` first.
- Leaving behind a commit that no branch holds prints a warning that starts `Warning: you are leaving 1 commit behind, not connected to` and ends by suggesting `git branch <new-branch-name> 1a7bbab`.

| Mistake | What git prints | Exit code |
| --- | --- | --- |
| No such branch | `fatal: invalid reference: nope` | 128 |
| `-c` with a name that is taken | `fatal: a branch named 'feature' already exists` | 128 |
| No name | `fatal: missing branch or commit argument` | 128 |
| A commit id without `--detach` | `fatal: a branch is expected, got commit '7144779'` then `hint: If you want to detach HEAD at the commit, try again with the --detach option.` | 128 |
| Your changes would be lost | `error: Your local changes to the following files would be overwritten by checkout:`, a tab and the file name, `Please commit your changes or stash them before you switch branches.`, `Aborting` | 1 |
| In the middle of a merge | `fatal: cannot switch branch while merging` then `Consider "git merge --quit" or "git worktree add".` | 128 |

Note the word `checkout` in the "would be overwritten" message, even though the command was `switch`. That is real git, not a typo.

#### git merge

| Form | Supported |
| --- | --- |
| `git merge BRANCH` | Bring that branch into the current one |
| `git merge --abort` | Give up a conflicted merge and go back |
| `git merge --no-ff BRANCH`, `-m "MESSAGE"` | Maybe later |

There are four outcomes.

**Nothing to do.** `Already up to date.`

**Fast-forward.** The current branch has no commits of its own since the two split, so git just moves it forward. No new commit is made.

```
Updating cf2c432..5094153
Fast-forward
 about.md | 2 ++
 1 file changed, 2 insertions(+)
 create mode 100644 about.md
```

**Merge commit.** Both branches have new commits and they do not clash. Git makes a commit with two parents, with the message `Merge branch 'contact'`.

```
Merge made by the 'ort' strategy.
 contact.md | 1 +
 1 file changed, 1 insertion(+)
 create mode 100644 contact.md
```

When both sides changed different lines of the same file, git joins them and prints `Auto-merging list.txt` first. In a real terminal git opens the editor so the message can be changed. The simulation keeps the message as it is.

**Conflict.** Both sides changed the same lines. Exit code 1, and these lines go to stdout:

```
Auto-merging css/site.css
CONFLICT (content): Merge conflict in css/site.css
Automatic merge failed; fix conflicts and then commit the result.
```

The file then holds both versions between markers. Lines outside the clash are merged as usual.

```
<<<<<<< HEAD
body { color: red }
=======
body { color: blue }
>>>>>>> blue
```

`git status` during the conflict:

```
On branch main
You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)

Unmerged paths:
  (use "git add <file>..." to mark resolution)
        both modified:   css/site.css

no changes added to commit (use "git add" and/or "git commit -a")
```

After fixing the file and `git add`:

```
On branch main
All conflicts fixed but you are still merging.
  (use "git commit" to conclude merge)

Changes to be committed:
        modified:   css/site.css

```

`git commit` then finishes the merge and prints only `[main 698a503] Merge branch 'blue'` (or the message given with `-m`). `git merge --abort` prints nothing and puts everything back.

| Mistake | What git prints | Exit code |
| --- | --- | --- |
| No such branch | `merge: nope - not something we can merge` | 1 |
| No branch name | `fatal: No remote for the current branch.` | 128 |
| Your changes would be lost | `error: Your local changes to the following files would be overwritten by merge:`, the file, `Please commit your changes or stash them before you merge.`, then `Updating 698a503..df4fe9c` (fast-forward case) and `Aborting` | 1 |
| Merge again during a conflict | `error: Merging is not possible because you have unmerged files.`, two `hint:` lines, `fatal: Exiting because of an unresolved conflict.` | 128 |
| `--abort` with no merge going on | `fatal: There is no merge to abort (MERGE_HEAD missing).` | 128 |

#### git restore

| Form | Supported |
| --- | --- |
| `git restore FILE...` | Throw away changes in the working tree: the file goes back to what is staged (or the last commit, when nothing is staged) |
| `git restore --staged FILE...` | Unstage: the file keeps its changes but leaves the staging area |
| `git restore .` | Every file in this folder and below |

It prints nothing when it works. It also brings back a tracked file that was deleted with `rm`.

**`git restore FILE` cannot be undone.** The changes were never committed, so git has no copy. The lesson must say this plainly, and Pip's line on the objective should too.

| Mistake | What git prints | Exit code |
| --- | --- | --- |
| A file git does not track (also a new, untracked one) | `error: pathspec 'nope.txt' did not match any file(s) known to git` | 1 |
| No names | `fatal: you must specify path(s) to restore` | 128 |
| `--staged` before the first commit | `fatal: could not resolve HEAD` | 128 |
| A file that is in conflict | `error: path 'list.txt' is unmerged` | 1 |

### 2.3 Later list

Not in the first build. Typing one of these before it exists is covered in section 4.5.

| Command | Why later |
| --- | --- |
| `git diff` | Needs the unified diff format, which is a lesson of its own. The line counting it needs is built for `commit` and `merge` anyway, so it is the likely first addition |
| `git checkout` | The older way to do what `switch` and `restore` do. Learners will meet it in old tutorials, so a lesson names it. Simulating it means teaching one command with two jobs |
| `git reset` | Moves branches and can lose work. Needs careful lessons on `--soft`, `--mixed` and `--hard` |
| `git stash` | A second store of saved changes |
| `git remote`, `clone`, `push`, `pull`, `fetch` | Need a pretend remote repository and the idea of remote-tracking branches |
| `git rebase` | Rewrites history. After merge is well understood |
| `git tag` | Small, but only useful once there are releases to mark |
| `git config`, `git rm`, `git mv`, `git show`, `.gitignore` | Small additions. `status` hints at `git rm --cached`, and real commit needs `config`, so these come soon after the first build |

## 3. The repository model

### 3.1 Where the repository lives

The engine's state (`ShellState` in `src/shell/types.ts`) holds the filesystem, the current folder, the user and the history. A repository adds four things: the staging area, the commits, the branches and HEAD.

**Recommendation: keep the repository on the `.git` folder node itself.** `DirNode` gets one optional field, `repo?: GitRepo`, that is only ever set on a folder named `.git`.

Why there, and not in a new list on `ShellState`:

- The existing commands then do the right thing with no changes. `mv site shop` moves the repository with its folder. `cp -r site copy` makes a second, separate repository. `rm -rf .git` turns the folder back into plain files, with the history gone. All three are what real git does.
- `runCommand` already copies the whole state with `structuredClone` for every command, and level snapshots (`levelSnapshots.ts`) keep the state in memory, so the repository is carried along for free. It is plain data: no classes, no functions.
- Finding the repository is the same walk real git does: from the current folder up, the first folder that has a `.git` with a `repo`.

Only one repository per folder tree is supported. A repository inside another one (nested repositories, submodules) is not simulated.

### 3.2 The parts

```ts
type GitRepo = {
  /** Every commit ever made here, by full id. */
  commits: Record<string, GitCommit>
  /** Branch name to commit id. Empty before the first commit. */
  branches: Record<string, string>
  /** Where HEAD points: a branch (also one with no commit yet), or a commit when detached. */
  head: { kind: 'branch'; name: string } | { kind: 'detached'; commit: string }
  /** The staging area: path (from the repository's top folder) to staged file. */
  index: Record<string, GitFile>
  /** Set while a merge has stopped on a conflict. */
  merge?: { theirs: string; branch: string; unmerged: string[] }
  /** The branch before the last switch, for "git switch -". */
  previous?: string
  /** How many commits were made, used for ids. */
  counter: number
}

type GitFile = { content: string; mode: number }

type GitCommit = {
  id: string
  /** No parent for the first commit, one normally, two for a merge. */
  parents: string[]
  message: string
  author: string
  /** ms since 1970, shown by git log. */
  time: number
  /** The whole project at that moment: path to file. */
  files: Record<string, GitFile>
}
```

| Git idea | In the simulation |
| --- | --- |
| Working tree | The existing virtual filesystem: the folder that holds `.git`, and everything below it except `.git` |
| Staging area (index) | `index`: one entry per staged path, holding the staged text. After a commit it equals the commit's files |
| Commit | A full snapshot of every tracked file, plus its parents and message. Real git also stores snapshots, not differences, so this is honest |
| Branch | A name that points at one commit |
| HEAD | Points at a branch, or straight at a commit when detached |
| Unborn branch | After `git init`, HEAD names a branch that has no commit yet. `branches` is empty, which is why `git branch` prints nothing |

Everything the commands print is worked out from these parts, never stored:

- **Status** compares three things: the HEAD commit's files, the index and the working tree. HEAD against index gives "Changes to be committed". Index against working tree gives "Changes not staged for commit". Files in the working tree that are not in the index are "Untracked files".
- **Fast-forward or not** is a question about parents: if the current commit is an ancestor of the other branch, it is a fast-forward.
- **"Not fully merged"** in `git branch -d` asks whether the branch's commit is an ancestor of HEAD.

Files are compared by text and by the execute bit. Real git stores only two file modes for normal files, 100644 and 100755, so `chmod 600 diary.txt` is not a change for git, and `chmod u+x script.sh` is.

### 3.3 Commit ids

Real git names a commit by hashing its content: the file tree, the parent ids, the author, the committer, both dates and the message. It uses SHA-1 (40 hex characters), or SHA-256 in repositories created with that format. The short id is the first 7 characters by default, and gets longer in big repositories where 7 would not be unique.

The simulation cannot match real ids and should not try. Even on two real machines the ids differ, because the date is part of the hash. So:

- The id is 40 hex characters from a small hash function written in the engine. It is not SHA-1. The Web Crypto API is no use here because it is asynchronous and the engine is pure and synchronous.
- The input is the parent ids, the message, the files and the repository's commit counter. **The clock is left out.** The same commands in the same level then always give the same ids, which makes unit tests, predict questions and spot the mistake cases stable.
- The short id is the first 7 characters. If two commits in one repository ever share them, the engine shows one more character, as git does.
- The date shown by `git log` is the real time of the command, in UTC, in git's format (`Wed Dec 9 18:03:54 2026 +0000`).

A lesson says in one line: "Your ids will be different from Pip's, and different again on a real computer. That is normal."

### 3.4 What `.git` looks like

Real git makes a hidden folder called `.git`. `ls` does not show it and `ls -a` does. The engine's `ls` already hides dot names without `-a`, so nothing changes there.

A fresh real `.git` holds `HEAD`, `config`, `description`, `hooks`, `info`, `objects` and `refs`. After the first commit it also has `COMMIT_EDITMSG`, `index` and `logs`. The real `HEAD` file holds one line, `ref: refs/heads/main`, or a full commit id when detached. `refs/heads/main` holds the full id of the commit the branch points at.

Recommendation: the simulated `.git` shows the same names, so `ls -a .git` looks right, and `cat .git/HEAD` and `cat .git/refs/heads/main` print the true values (the engine rewrites those two files whenever HEAD or a branch moves). The other entries are empty folders or short text files. Editing files inside `.git` by hand has no effect on the simulated repository, and a lesson says "never change things in `.git` yourself", which is good advice on a real system too.

### 3.5 Deliberately not simulated

| Not simulated | What the learner sees instead |
| --- | --- |
| The object store (blobs, trees, packs) | `.git/objects` exists and is empty |
| Real SHA-1 or SHA-256 ids | Stable pretend ids (3.3) |
| The editor | `-m` is needed, see `git commit` |
| The pager | `git log` prints everything |
| Colours | Plain text. Real git colours status and log in a terminal |
| Remotes | Later world |
| `.gitignore` | Later. Until then every file is seen by `git status` |
| Config files, `git config`, missing identity | The identity is always Pip |
| Hooks, submodules, worktrees, reflog, garbage collection | Not there |
| Binary files, symlinks, line ending conversion | The filesystem has text files only |
| Rename detection for files that were moved and changed | See open questions. A move with no change (`rename ... (100%)`) is simulated |
| Merges of three or more branches, other merge strategies | One branch at a time, as in everyday use |

## 4. How it fits the engine

### 4.1 One command with subcommands

Every command is a file in `src/shell/commands/` that exports a `Command`, listed in `commands/index.ts`. Git follows that:

- `src/shell/commands/git.ts` is the `git` command. It handles `git`, `git --version` and unknown subcommands, finds the repository, then hands over to a subcommand.
- `src/shell/git/` holds the pure model (`repo.ts`, `status.ts`, `merge.ts`, `ids.ts`, `lineDiff.ts`) and one file per subcommand (`init.ts`, `status.ts` and so on). Each subcommand is a `Command` of its own, with `summary`, `usage`, `options`, `example` and `run`, so everything that reads command data keeps working.
- `Command` gets one optional field: `subcommands?: Record<string, Command>`.

Options are read by the existing `parseOptions` with `specFrom(options)`. It already handles `-m "text"`, `-am "text"` and `-n 2`. Git's errors for a bad option are worded differently from GNU's (``error: unknown option `foo'`` and exit 129), so the git commands need their own small wrapper for the error text.

### 4.2 Unlocking

A level lists the commands it unlocks in `commands`. For git the entries are the full names: `'git init'`, `'git status'`. The engine treats `git` as available when at least one `git ...` entry is unlocked, and a subcommand that is not unlocked yet gets a friendly Pip line, as `rm` does before World 3.

This matters beyond the levels, because three features count things per command name:

- **Weak spots** store a count per command. With `'git commit'` as the name, mistakes with commit and with merge are counted apart, and the practice round can pick tasks for the right one.
- **Spaced review** schedules each learned command. Same names.
- **The spellbook** shows one card per command, grouped by the world that unlocks it. `ALL_COMMANDS` would list the nine git names, not one `git`.

### 4.3 `--help`, `man` and `explain`

- **`git status -h`** in real git prints a short usage text (exit code 129). **`git status --help`** and **`git help status`** open the manual page, the same page as `man git-status`. The engine's rule is that `COMMAND --help` prints help text built from the command's own option list (`helpText.ts`). For git, both `-h` and `--help` print that text, and `man git-status` shows the manual in the engine's usual layout. A lesson says that on a real system `--help` opens the full manual.
- **`explain git commit -m "Add notes"`** should say what `git` is, what `commit` does, what `-m` does and what the message is. `explainLine.ts` looks a command up by its first word, so it needs to step into the subcommand. Unknown subcommands get "Pip doesn't know ... yet", as today.
- `help.ts` lists the unlocked commands with a padded name column of 9 characters. `git restore` is 11, so the padding needs a look.

### 4.4 Tap pieces and Tab

`tapPieces.ts` offers commands at the start of a line, then options and file names. For git:

- After `git`: the unlocked subcommands.
- After `git add` and `git restore`: file names, with changed and new files first.
- After `git switch`, `git merge` and `git branch -d`: branch names.
- Options come from the subcommand's own `options`, as for every command.

`complete.ts` (the Tab key) gets the same additions. A branch name must be a real button at least 44px high whose label starts with its text, like every piece.

### 4.5 Pip explains mistakes

`explain.ts` has one rule per mistake, each with a test. New rules, each pointing at the mistake and never at the answer:

| The terminal says | Pip adds |
| --- | --- |
| `fatal: not a git repository ...` | This folder is not a repository, and neither is any folder above it. Git only works inside one |
| `nothing added to commit but untracked files present` | Git only commits what was staged first. The new files are still untracked |
| `no changes added to commit` | The files changed, but the changes were not staged |
| `Aborting commit due to empty commit message.` | Every commit needs a message. A real git would have opened an editor here |
| `fatal: pathspec ... did not match any files` | Git found no file with that name here. Check the spelling and the folder |
| `fatal: invalid reference: nope` | There is no branch with that name. Branch names are case sensitive |
| `error: Your local changes ... would be overwritten` | Switching would wipe changes that are not committed yet, so git stopped. Nothing was lost |
| `CONFLICT (content)` | Both branches changed the same lines. Git put both versions in the file and waits for a person to choose |
| `error: the branch ... is not fully merged` | That branch has commits that are nowhere else. Git will not throw them away by accident |
| `Warning: you are leaving 1 commit behind` | That commit was made on no branch. Git says how to keep it |
| `git: 'stauts' is not a git command` | A typing slip. Git even suggests the closest name |
| `git checkout ...` before it exists | checkout is the older command for this. Newer git splits its two jobs into switch and restore |
| A later-list command (`git push`, `git stash` and so on) | It is a real git command, and Pip's terminal does not know it yet |

`COMMAND_WORLDS` and `WORLD_NAMES` in `explain.ts` are keyed by the six Linux world numbers. Git Quest worlds need a place in that data (see 5.1).

### 4.6 The folder map and a branch map

The live folder map (`folderMapModel.ts`) draws every name in a folder, so it would draw `.git`. It should leave it out, or draw it as one closed, marked tile: open question.

Two additions, both as pure, tested models first:

- **File marks on the folder map.** A small mark on each file: new, changed, staged. It shows the three places (working tree, staging area, commit) without words.
- **A branch map.** `src/game/branchMapModel.ts` turns a `GitRepo` into rows of commits in lanes, with branch labels and Pip standing on HEAD. It appears next to the folder map from the first branch level. Short ids and the first words of each message as text, so it is readable by screen readers too.

### 4.7 Objective checks

`checks.ts` has helpers like `ran(last, 'ls')`. New ones for git, so level files stay short:

| Helper | Answers |
| --- | --- |
| `ranGit(last, 'commit')` | Did the last command run this subcommand successfully? |
| `repoAt(shell, path)` | The repository that holds this path, or null |
| `isStaged(shell, path)`, `isTracked`, `isClean` | The state of a file or of the whole tree |
| `currentBranch(shell)`, `branchExists(shell, name)` | Where HEAD is |
| `commitCount(shell)`, `headMessage(shell)`, `isMergeCommit(shell)` | Facts about the history |
| `isMerged(shell, 'about')` | Is that branch part of the current one? |

Checks should look at the state, not at the exact command. "Commit the recipe" is done when a new commit holds `recipe.txt`, whether the player typed `git add .` or `git add recipe.txt`.

### 4.8 Practice, spot the mistake, predict

- **Practice pool** (`practice.ts`): at least two tasks per unlocked command, and a test plays every task. Git tasks need a repository that already has history. A task has `preRun` (commands run before the player starts), which is enough, but a small `seedRepo` helper that builds a repository from a list of commits would be clearer and faster.
- **Spot the mistake** (`spot.ts`): the session is run by the engine, never typed into the content, and a test checks the `error` line word for word. That fits git well. Cases: a commit with nothing staged, a misspelled branch in `git switch`, `git add` with a wrong file name, a git command outside the repository, `git branch -d` on an unmerged branch, a switch stopped by local changes. Some of these lines are on stdout in real git (the commit one), so the test must look at both streams.
- **Predict, then run**: every challenge level has at least one. Good ones: "What will `git status` call this new file?", "Will this merge make a new commit?", "After `git restore --staged`, are your changes still in the file?". The proof line is a line of the output, built with `firstLine`, `lastLine` and `lineWhere`.
- **Daily Terminal** stays as it is: its puzzles use World 2 commands only.
- **Sandbox**: unlocks every command, so git works there. `rm -rf .git` deletes the history and keeps the files, as on a real system. No special screen.

### 4.9 A gap to close first: changing a file

Git lessons need the learner to change the text of a file. The engine cannot do that yet. There is no editor, and `>` and `>>` are planned for World 5 and not built (`parse.ts` only notes these characters). Today a file can be created (`touch`), copied, moved and deleted, and nothing else.

Three ways to deal with it:

1. Build `>` and `>>` for `echo` first. `echo "Add salt" >> recipe.txt` is how many real tutorials do it. This is World 5 work pulled forward.
2. Wait until World 4 (`nano`) or World 5 exists.
3. Avoid it: levels start with changes already made, and the learner swaps files with `cp`. This works for the first world but makes conflict levels clumsy.

Recommendation: option 1. It is listed as the first pull request in section 6 and as a decision in section 7.

## 5. World layout

### 5.1 A second path

Levels today belong to worlds 1 to 6 and have ids like `w3-l1-copy-and-move`. Git Quest is a second path with its own worlds. The plan assumes:

- Ids start with `g`: `g1-l3-stage-and-commit`. Ids never change once published.
- `Level` gets a `path` field (`'linux'` or `'git'`), and the map shows one path at a time.
- Progress is keyed by level id, so the save format does not change.

How paths appear on the map, and what unlocks Git Quest, are open questions.

Each world follows the design rules for World 3 onwards: missions, at least two non-boss levels with a recall objective, at least one predict question per challenge level, and a timed boss with at least two recall objectives from the world before. World names are suggestions.

### 5.2 Git World 1: Snapshot Springs

**Mission.** Pip keeps a recipe folder for the island cafe and keeps losing good versions to copies called `recipe-final2.txt`. Time to keep history properly.

| # | Title | Test | Teaches | Unlocks |
| --- | --- | --- | --- | --- |
| 1 | Why Git? | Quiz, 5 questions | What version control is. Repository, commit, history. Git is not GitHub. Git works without the internet | Nothing |
| 2 | Start a Repo | Challenge | Turn a folder into a repository, find `.git` with `ls -a`, read a first `git status`. The first branch name depends on git's settings. Recall: `cd`, `ls -a` | `git init`, `git status` |
| 3 | Stage and Commit | Challenge | The three places: working tree, staging area, repository. Stage one file, then all. Write a good short message | `git add`, `git commit` |
| 4 | Read the History | Challenge | `git log`, `--oneline`, `-n`. What an id is and why it differs between machines. Recall: `cat`, `tail` | `git log` |
| 5 | Undo a Mistake | Challenge | Unstage with `--staged`. Throw away a change. Bring back a deleted file. What cannot be undone. Fails if the one good recipe is thrown away | `git restore` |
| 6 | What Went Wrong? | Spot the mistake, 5 cases | Nothing staged, wrong file name, outside the repository, `-m` with no message, restore on an untracked file | Nothing |
| 7 | Boss: Opening Day | Timed challenge | A new menu folder from nothing to three clean commits, with one mistake to undo on the way. Recall from the Linux worlds: `mkdir`, `cp`, `find` | Nothing new |

### 5.3 Git World 2: Branch Bay

**Mission.** The cafe gets a website. Pip wants to try a new menu page without breaking the page customers see.

| # | Title | Test | Teaches | Unlocks |
| --- | --- | --- | --- | --- |
| 1 | A Safe Place to Try | Challenge | What a branch is: a name on a commit. Make one, list them, commit on it. Recall: `git status`, `git add` | `git branch`, `git switch` |
| 2 | Hop Between Branches | Challenge | Files change when you switch. `switch -c`, `switch -`. Why git sometimes refuses to switch | Nothing new |
| 3 | Bring It Home | Challenge | Fast-forward merge. Delete the merged branch. "Already up to date." | `git merge` |
| 4 | Two Roads Meet | Challenge | Both branches moved on: a merge commit with two parents. Read it with `git log --oneline --graph`. Recall: `git log` | Nothing new |
| 5 | Conflict! | Challenge | Read the markers, choose, `git add`, `git commit`. Or back out with `git merge --abort`. A conflict is normal, not an error | Nothing new |
| 6 | Lost in Time | Challenge | Look at an old commit with `--detach`. What "detached HEAD" means and how to get back. Recall: `git restore` | Nothing new |
| 7 | What Went Wrong? | Spot the mistake, 5 cases | Misspelled branch, unmerged branch delete, switch blocked by changes, merge of a missing branch, commit during a conflict | Nothing |
| 8 | Boss: Launch Night | Timed challenge | Two feature branches into `main`, one clean and one with a conflict, then tidy up. Recall from Git World 1: `git restore --staged`, `git log --oneline` | Nothing new |

### 5.4 Later worlds, as an outline only

- **Git World 3:** sharing work. A pretend remote, `clone`, `push`, `pull`, `fetch`, and what a pull request is (as a quiz: it is a feature of hosting sites, not of git).
- **Git World 4:** `diff`, `stash`, `.gitignore`, `tag`, `reset`, and a first look at `rebase`.

## 6. What to build first

Small pull requests, in order. Each one has unit tests and leaves the site working.

| # | Pull request | Tests |
| --- | --- | --- |
| 1 | `>` and `>>` for `echo` (if the decision in 4.9 is option 1) | Bash's behaviour and error lines, checked against a real bash |
| 2 | The repository model, pure: types, snapshot of a working tree, status from HEAD, index and tree, ancestors, ids | Status for every mix of new, changed, deleted, staged. Ids are stable and unique |
| 3 | `git` itself, `git init`, `git status`, and `.git` in `ls -a`. Subcommand unlocking | Every message in 2.1 and the two tables |
| 4 | `git add`, `git commit`, `git log`. Line counting for the summary lines | Every message. `-am`. Renames at 100% |
| 5 | `git restore` | Every message. A restored file equals the staged one |
| 6 | `git branch`, `git switch`, detached HEAD | Every message. Carrying changes across a switch, and the refusal |
| 7 | `git merge`: up to date, fast-forward, merge commit, conflict, `--abort`. The three-way line merge | The riskiest part. Many small cases compared with files a real git produced |
| 8 | Help, `man`, `explain`, spellbook, tap pieces and Tab for subcommands | `helpText.test.ts` runs every `example`. Tap pieces offer branch names |
| 9 | Pip's mistake explanations | One test per rule, as today |
| 10 | Check helpers, `seedRepo`, the branch map model and its drawing | Model tests. Browser checks at 390px and 1280px, axe |
| 11 | The second path: `path` on levels, the map, unlock rules, recaps | Progress tests. No change to the save format |
| 12 | Git World 1 content, with practice tasks and glossary words | A test plays every level with its own answers, as `world3.test.ts` does |
| 13 | Git World 2 content | The same |

### A test that every message matches real git

The Linux commands are checked by eye against GNU tools. Git prints much more text, so this needs a firmer check.

- **Golden transcripts.** A folder of fixture files, each a list of commands and the exact output a real git printed for them, with the git version written at the top of the file. The scripts that made this plan's examples are the start of that set.
- **One test replays every transcript in the engine** and compares the output line for line, after replacing the things that are allowed to differ: commit ids, dates and the temp folder path.
- **A script, not run in CI,** makes the transcripts again with whatever git is installed. Running it after a new git release shows exactly which messages changed.
- Hints are part of the transcripts. If the maintainer decides to hide some hints (open question), the test strips those and nothing else.

## 7. Open questions and decisions for the maintainer

1. **First branch name.** Simulate a machine with `init.defaultBranch=main` (recommended, and the hint-free output), or git 2.52's own default, `master`, with the 13 line hint?
2. **Which git version to follow.** Pin one version (2.52 here) and write it in the lessons and in `git --version`? What should the simulated `git --version` print? The real string on the test machine ends in `.windows.1`, which is wrong for a pretend Linux.
3. **Hints.** Show every `hint:` line as real git does with default settings, or hide the "Disable this message with ..." lines, which a learner cannot act on in the simulation? Hiding them is the same as a real config setting, so both are honest.
4. **Changing files (4.9).** Build `>` and `>>` early, wait for World 4 or 5, or design around it?
5. **Does Git Quest wait for Linux Worlds 4 to 6?** It needs nothing from them except, perhaps, redirection.
6. **What unlocks Git Quest.** Finishing a Linux world, a skip test, or open to everyone? Recall objectives in Git World 1 assume the commands of Worlds 2 and 3.
7. **The map.** How two paths are shown, and how world numbers work in `explain.ts`, the spellbook and the recap page.
8. **Certificate.** Does the Linux certificate stay as it is when Git Quest is released, and does Git Quest get its own? The code today says "every level of every released world".
9. **`git checkout`.** Explain only (recommended for the first build), or simulate it too?
10. **`git status --short`, `git branch -m`, `git merge --no-ff` and `-m`.** In the first build or later?
11. **`.git` on the folder map.** Hidden, or one closed tile?
12. **Moved and changed files.** Real git reports a rename when the old and new file are at least half the same. Matching that rule exactly is hard. Options: build git's rule, or keep levels to plain moves and accept that the sandbox may differ from real git in this one corner (and say so in this doc).
13. **World names.** "Snapshot Springs" and "Branch Bay" are placeholders.
14. **Weak spots and review names.** Count per subcommand (`git commit`), as recommended, or one count for `git`?

## Facts to check

Everything in sections 2 and 3 was run on git 2.52.0.windows.1 unless it is listed here.

1. **`git log` decoration in a terminal.** That `(HEAD -> main)` is shown by default in a real terminal and left out through a pipe is the documented `log.decorate=auto` behaviour. The test only saw the pipe, and the decorated form with `--decorate=short`.
2. **The editor and the pager.** That `git commit` without `-m` opens an editor, that a merge commit opens one in a terminal, and that `git log` uses a pager were not run (no terminal in the test). `Aborting commit due to empty commit message.` was seen with an editor that saves nothing and with `-m ""`.
3. **`--help` opens the manual.** `git status -h` was run. That `git status --help` and `git help status` open the same page as `man git-status` on Linux was not.
4. **Linux paths in messages.** The test ran on Windows, where git prints `C:/.../.git/`. That Linux prints `/home/pip/site/.git/` in the same place is assumed. The same goes for the path in `cannot delete branch 'main' used by worktree at '...'`.
5. **Execute bit.** That git on Linux shows `create mode 100755` for an executable file, and treats `chmod u+x` as a change, was not run: Git for Windows ignores the execute bit by default.
6. **Older wording.** Git versions before 2.52 word some messages differently (for example the `git init` hint, the "Disable this message" lines and the "cannot delete branch" error). The plan does not list those older texts.
7. **Git 3.0.** The hint says the default branch name "will change to main in Git 3.0". That is git's own statement about a future version, not something tested.
8. **SHA-256 repositories and short id length.** That git can use SHA-256, and that short ids grow past 7 characters in big repositories, come from git's documentation, not from the test.
9. **Line counts.** The insertion and deletion counts come from git's diff. For small files any shortest diff gives the same counts. Whether the simulation's simple line diff matches git on every odd case (many repeated lines) needs the golden transcripts.
10. **Rename detection.** A plain move showed `rename keep.txt => kept.txt (100%)`. The 50% rule for moved and changed files is from the documentation and was not run.
11. **Identity error.** The `Author identity unknown` text was seen on Windows, ending in `fatal: unable to auto-detect email address`. On Linux, git may instead guess an identity from the user and host name, depending on the machine.
12. **`git add` with one wrong name among good ones.** The `fatal: pathspec` error was seen. Whether the good names on the same line are still staged was not checked (expected: nothing is staged).
13. **`git` with no words.** The list of common commands it prints changes between versions (2.52 lists `backfill`, for example). The simulation would print a short list of its own.
