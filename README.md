# gitsim

An interactive, browser-based Git simulator for learning git commands visually. Type real git commands into a terminal and watch a live animated commit graph update in real time — no installation, no real repository, no risk of breaking anything.

## Features

- **Interactive terminal** — type real git commands with history recall (↑↓ arrows)
- **Live commit graph** — animated D3 graph with colored branch lanes, merge edges, HEAD indicator
- **Educational feedback** — every command shows an explanation of what it does and why
- **Guided lessons** — 5 structured lessons from first commit to cherry-picking
- **Fully client-side** — no backend, no server, works offline after first load

## Supported Commands

| Command | Description |
|---|---|
| `git init` | Initialize a new repository |
| `git add <file>` / `git add .` | Stage files |
| `git commit -m "<msg>"` | Create a commit |
| `git branch [name]` | List or create branches |
| `git checkout <branch>` / `-b <new>` | Switch or create branches |
| `git merge <branch>` | Merge branches (fast-forward or merge commit) |
| `git rebase <branch>` | Replay commits onto another branch |
| `git cherry-pick <sha>` | Apply a specific commit to the current branch |
| `git log` / `--oneline` | View commit history |
| `git status` | Show working tree state |
| `git diff` / `--cached` | Show unstaged or staged changes |
| `git remote add/remove` | Manage remotes |
| `git push <remote> <branch>` | Push to a remote |
| `git fetch <remote>` | Fetch remote refs |
| `git pull` | Fetch + merge |

## Getting Started

```bash
git clone https://github.com/vbendre/git-simulator.git
cd git-simulator
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Quick Start (in the simulator)

```bash
git init
git add README.md
git commit -m "initial commit"
git branch feature
git checkout feature
git add app.ts
git commit -m "add feature"
git checkout main
git merge feature
```

## Lessons

Select a lesson from the bottom-right panel to follow guided exercises:

1. **Your First Commit** — init, add, commit
2. **Working with Branches** — branch, checkout
3. **Merging Branches** — merge with fast-forward and merge commits
4. **Rebasing** — rebase for clean linear history
5. **Cherry-Picking** — apply individual commits across branches

## Development

```bash
npm run dev        # start dev server
npm run build      # production build
npm test           # run unit tests (144 tests)
npm run test:watch # watch mode
```

## Architecture

```
src/
├── engine/               # Pure TypeScript — zero React imports
│   ├── types.ts          # Core data model (GitState, Commit, ParsedCommand, …)
│   ├── parser.ts         # Command tokeniser
│   ├── GitRepository.ts  # Pure helpers (resolveRef, findMergeBase, …)
│   └── commands/         # One handler per git subcommand
├── store/                # Zustand store — holds GitState + dispatch()
├── components/
│   ├── terminal/         # Terminal UI
│   ├── graph/            # D3 commit graph + layout algorithm
│   ├── education/        # Feedback panel + command explanations
│   └── lessons/          # Guided lesson UI + lesson data
└── styles/               # CSS modules
```

The engine is completely decoupled from React — all command handlers are pure functions `(GitState, ParsedCommand) → CommandResult`. The Zustand store is the only place that mutates state.

## Tech Stack

- [React 19](https://react.dev) + TypeScript
- [Vite 8](https://vite.dev) — build tool
- [D3 v7](https://d3js.org) — commit graph rendering
- [Zustand](https://zustand-demo.pmnd.rs) — state management
- [Vitest](https://vitest.dev) — unit tests (144 tests)

## License

MIT
