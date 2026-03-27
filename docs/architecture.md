# Architecture

## Overview

gitsim is a single-page application with no backend. All git state lives in memory in the browser.

```
┌─────────────────┬──────────────────┬──────────────────────┐
│  Commit Graph   │    Terminal      │  Feedback + Lessons  │
│  (D3 SVG)       │  (input + log)   │  (explanations)      │
└─────────────────┴──────────────────┴──────────────────────┘
         ▲                 │                    ▲
         │                 ▼                    │
         └──────── Zustand Store ───────────────┘
                       │
                       ▼
              engine/commands/*
              (pure functions)
```

## Data flow

1. User types `git merge feature` in the terminal
2. `Terminal` calls `store.dispatch("git merge feature")`
3. Store calls `parser.ts` → `ParsedCommand { subcommand: "merge", args: ["feature"], flags: {} }`
4. Store routes to `commands/merge.ts` → `CommandResult { success, output, nextState }`
5. Store sets `gitState = result.nextState` and appends to `history`
6. All subscribed components re-render: `CommitGraph`, `Terminal`, `FeedbackPanel`

## Engine layer

The engine (`src/engine/`) has **zero React imports** and is fully unit-testable without a browser.

### GitState

The canonical in-memory representation of a git repository. Immutable — every command handler returns a new state object rather than mutating the input.

Key parts:
- `commits` — a flat map of SHA → Commit. Commits reference parents by SHA, forming a DAG.
- `refs.heads` — branch tips (branch name → SHA)
- `HEAD` — either attached to a branch or detached at a specific SHA
- `stagingArea` — files staged for the next commit (path → blob SHA)
- `workingTree` — tracked files with their current status
- `remotes` — remote configurations and their ref state

### Command handlers

Each handler is a pure function:

```ts
(state: GitState, cmd: ParsedCommand) => CommandResult
```

`CommandResult` contains:
- `success` — whether the command succeeded
- `output` — array of stdout/stderr/info lines to display in the terminal
- `nextState` — the new `GitState` after applying the command
- `commandName` — used by `FeedbackPanel` to look up the explanation

### Parser

The tokeniser in `parser.ts` handles:
- Splitting on whitespace
- Single and double quoted strings (`git commit -m "hello world"`)
- Short flag aliases (`-m` → `message`, `-b` → `branch`, `-d` → `delete`)
- Boolean flags that don't consume the next token (`-b`, `-d`, `-D`, `-f`)
- Long flags with values (`--format oneline`)

### GitRepository helpers

`GitRepository.ts` contains pure utility functions used across multiple command handlers:

| Function | Purpose |
|---|---|
| `resolveHEAD` | Get current HEAD SHA |
| `resolveRef` | Resolve branch/tag/SHA to a commit SHA |
| `currentBranch` | Get current branch name (null if detached) |
| `getAncestors` | BFS to collect all reachable commits from a SHA |
| `findMergeBase` | Find the best common ancestor of two commits |
| `getLinearHistory` | Walk first-parent chain from a SHA |
| `buildTreeFromStaging` | Build a Tree object from the staging area |
| `advanceHEAD` | Advance current branch ref to a new SHA |
| `applyCommitDiff` | Apply a commit's diff onto the current staging area |

## Graph rendering

### Layout algorithm (`useGraphLayout.ts`)

Pure TypeScript hook — no DOM access. Converts `GitState` into `GraphLayout`:

1. **Collect tips** — all branch tips + detached HEAD
2. **Topological sort** — Kahn's algorithm walking parent edges, most-recent first
3. **Lane assignment** — each commit inherits the lane of its first child; new lanes allocated when none available
4. **Coordinate assignment** — `y = index × 64px`, `x = lane × 52px`
5. **Edge descriptors** — `{ fromSHA, toSHA }` pairs for D3 to draw

### D3 rendering (`CommitGraph.tsx`)

React owns the `<svg>` element; D3 owns everything inside it.

Uses the standard enter/update/exit pattern with 400ms transitions. New commit nodes slide in from below; edges animate in with opacity.

Lane colors use D3's `schemeTableau10` palette (10 distinct colors, cycling for more lanes). The current HEAD commit is highlighted with a gold ring.

## Store

`useGitStore.ts` uses Zustand with no middleware. The store shape:

```ts
{
  gitState: GitState          // current repo state
  history: HistoryEntry[]     // [{ input, result }, ...]
  activeLessonId: string | null
  dispatch(rawInput): CommandResult
  reset(): void
}
```

`dispatch` is the single entry point for all state mutations. Components only call `dispatch` — they never modify `gitState` directly.

## Lessons

Lessons are defined as plain data in `lessonData.ts`:

```ts
interface LessonStep {
  instruction: string
  hint: string
  goal: (state: GitState) => boolean   // predicate checked on every state change
}
```

`useLessonRunner` evaluates `step.goal(gitState)` after every `dispatch`. When a step's goal returns `true`, the runner advances to the next step automatically. No special lesson engine is needed — lessons are just closures over `GitState`.
