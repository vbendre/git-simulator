# Contributing

## Setup

```bash
git clone https://github.com/vbendre/git-simulator.git
cd git-simulator
npm install
npm run dev
```

## Project structure

```
src/
├── engine/               # Pure TS — no React
│   ├── types.ts
│   ├── parser.ts
│   ├── hash.ts
│   ├── errors.ts
│   ├── GitRepository.ts
│   └── commands/
│       ├── index.ts      # command registry
│       └── *.ts          # one file per subcommand
├── store/
│   └── useGitStore.ts
├── components/
│   ├── terminal/
│   ├── graph/
│   ├── education/
│   └── lessons/
├── hooks/
└── styles/
```

## Adding a new git command

### 1. Create the handler

```ts
// src/engine/commands/mycommand.ts
import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult, stdoutLines } from '../errors';

export function mycommand(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'mycommand');

  // ... implementation ...

  return {
    success: true,
    output: stdoutLines('Done.'),
    nextState: { ...state, /* changes */ },
    commandName: 'mycommand',
  };
}
```

Rules for handlers:
- Never mutate `state` — always return a new object
- Return `errorResult(state, message, commandName)` on failure
- The `nextState` on failure should always be the unchanged `state`

### 2. Register it

```ts
// src/engine/commands/index.ts
import { mycommand } from './mycommand';

const COMMANDS = {
  // ...existing...
  mycommand,
};
```

### 3. Add an explanation

```ts
// src/components/education/explanations.ts
const EXPLANATIONS = {
  // ...existing...
  mycommand: {
    title: 'git mycommand',
    body: 'What this command does...',
    tip: 'Optional pro tip.',
  },
};
```

### 4. Write tests

```ts
// src/engine/__tests__/commands/mycommand.test.ts
import { describe, it, expect } from 'vitest';
import { mycommand } from '../../commands/mycommand';
import { buildState, makeCommit } from '../helpers';

describe('git mycommand', () => {
  it('fails on uninitialised repo', () => {
    const state = buildState({ initialised: false });
    expect(mycommand(state, { raw: 'git mycommand', subcommand: 'mycommand', args: [], flags: {} }).success).toBe(false);
  });

  // ...
});
```

## Adding a lesson

Lessons live in `src/components/lessons/lessonData.ts`. Each step has a `goal` predicate that receives the current `GitState` and returns `true` when the step is complete.

```ts
{
  id: 'lesson-6-tags',
  title: '6. Tagging Releases',
  description: 'Learn how to tag commits.',
  steps: [
    {
      instruction: 'Create a tag called v1.0 on the current commit.',
      hint: 'Type: git tag v1.0',
      goal: (s) => 'v1.0' in s.refs.tags,
    },
  ],
},
```

## Test helpers

Use `makeCommit` and `buildState` from `src/engine/__tests__/helpers.ts`:

```ts
const c1 = makeCommit({ message: 'init', files: { 'README.md': '# hi' } })
const c2 = makeCommit({ message: 'feat', parentSHAs: [c1.sha], files: { 'README.md': '# hi', 'feat.ts': 'x' } })

const state = buildState({
  commits: [c1, c2],
  // explicit branch positions (buildState defaults main to the last commit)
  branches: { main: c1.sha, feature: c2.sha },
})
```

## Running tests

```bash
npm test           # single run
npm run test:watch # watch mode
```

All 144 tests must pass before merging.

## Code style

- No unused imports (`noUnusedLocals` is enforced by `tsc`)
- Engine files must not import from React or any component
- Prefer explicit returns over early mutation
- Keep command handlers under ~80 lines; extract helpers to `GitRepository.ts` if needed
