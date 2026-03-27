# CLAUDE.md

## Project overview

gitsim is a fully client-side Git simulator SPA. Users type real git commands into a browser terminal and see a live animated commit graph. No backend. All git state is simulated in memory.

## Commands

```bash
npm run dev        # start dev server on http://localhost:5173
npm run build      # production build (runs tsc -b first)
npm test           # run Vitest unit tests
npm run test:watch # watch mode
```

## Architecture

### Engine (`src/engine/`)

Pure TypeScript — **zero React imports**. All command handlers are pure functions:

```ts
type CommandHandler = (state: GitState, cmd: ParsedCommand) => CommandResult
```

Never mutate `state` in a handler — always return `{ ...state, ... }` with a new object.

Key files:
- `types.ts` — all core types (`GitState`, `Commit`, `ParsedCommand`, `CommandResult`, etc.)
- `parser.ts` — tokenises raw command strings into `ParsedCommand`; respects quoted strings
- `GitRepository.ts` — pure helper functions (`resolveRef`, `resolveHEAD`, `findMergeBase`, `getAncestors`, `buildTreeFromStaging`, `advanceHEAD`, `applyCommitDiff`)
- `hash.ts` — deterministic fake SHA generation via djb2
- `commands/index.ts` — `COMMANDS` registry mapping subcommand name → handler
- `commands/*.ts` — one file per git subcommand

### Store (`src/store/useGitStore.ts`)

Zustand store. Single `dispatch(rawInput: string)` entry point:

1. Parse raw string → `ParsedCommand`
2. Route to the matching handler in `COMMANDS`
3. Update `gitState` + append `{ input, result }` to `history`

### Graph (`src/components/graph/`)

- `useGraphLayout.ts` — **pure hook, no DOM**. Converts `GitState` → `GraphLayout` via topo sort + lane assignment algorithm.
- `CommitGraph.tsx` — React owns the SVG container; D3 owns everything inside it. Uses enter/update/exit with 400ms transitions.

### State shape

```ts
interface GitState {
  initialised: boolean
  commits: Record<SHA, Commit>      // SHA → Commit object
  blobs:   Record<SHA, Blob>        // SHA → file content
  trees:   Record<SHA, Tree>        // SHA → tree entries
  refs: {
    heads:   Record<RefName, SHA>   // local branches
    remotes: Record<string, Record<RefName, SHA>>  // tracking refs
    tags:    Record<RefName, SHA>
  }
  HEAD: { kind: 'branch'; name: string } | { kind: 'detached'; sha: SHA }
  stagingArea: { entries: Record<string, SHA> }
  workingTree: Record<string, WorkingFile>
  remotes: Record<string, { name: string; url: string; refs: Record<RefName, SHA> }>
  config: { user: { name: string; email: string } }
}
```

## Testing

Tests live in `src/engine/__tests__/`. All test helpers are in `helpers.ts` — use `makeCommit()` and `buildState()` to build test fixtures.

```ts
const c1 = makeCommit({ message: 'init', files: { 'README.md': '# hello' } })
const c2 = makeCommit({ message: 'feat', parentSHAs: [c1.sha] })
const state = buildState({ commits: [c1, c2], branches: { main: c1.sha, feature: c2.sha } })
```

Important: `buildState({ commits: [c1, c2] })` sets `main` to `c2.sha` (the last commit). To put different branches at different commits, use `branches: { main: c1.sha, feature: c2.sha }` explicitly.

Run tests: `npm test`

## Adding a new command

1. Create `src/engine/commands/<name>.ts` implementing `CommandHandler`
2. Register it in `src/engine/commands/index.ts`
3. Add an explanation entry in `src/components/education/explanations.ts`
4. Add tests in `src/engine/__tests__/commands/<name>.test.ts`

## Known limitations

- No real file content editing — `git add <file>` in the simulator stages a placeholder file if it doesn't exist in the working tree
- No conflict detection during merge — target branch always wins on file conflicts
- No interactive rebase (`git rebase -i`)
- Remote operations are simulated locally (push/pull share the same in-memory commit pool)
