import type { Lesson, GitState } from '../../engine/types';
import { resolveHEAD, currentBranch, getLinearHistory } from '../../engine/GitRepository';

function hasAnyCommit(state: GitState): boolean {
  return Object.keys(state.commits).length > 0;
}


export const LESSONS: Lesson[] = [
  {
    id: 'lesson-1-first-commit',
    title: '1. Your First Commit',
    description: 'Learn the basic git workflow: init, add, and commit.',
    steps: [
      {
        instruction: 'Initialize a new git repository.',
        hint: 'Type: git init',
        goal: (s) => s.initialised,
      },
      {
        instruction: 'Stage a file using git add.',
        hint: 'Type: git add README.md',
        goal: (s) => Object.keys(s.stagingArea.entries).length > 0,
      },
      {
        instruction: 'Create your first commit with a message.',
        hint: 'Type: git commit -m "initial commit"',
        goal: (s) => hasAnyCommit(s),
      },
    ],
  },
  {
    id: 'lesson-2-branches',
    title: '2. Working with Branches',
    description: 'Create a feature branch and make a commit on it.',
    steps: [
      {
        instruction: 'Make sure you have at least one commit on main.',
        hint: 'Try: git init, git add README.md, git commit -m "init"',
        goal: (s) => hasAnyCommit(s),
      },
      {
        instruction: 'Create a new branch called "feature".',
        hint: 'Type: git branch feature',
        goal: (s) => 'feature' in s.refs.heads,
      },
      {
        instruction: 'Switch to the feature branch.',
        hint: 'Type: git checkout feature',
        goal: (s) => currentBranch(s) === 'feature',
      },
      {
        instruction: 'Make a commit on the feature branch.',
        hint: 'Type: git add . && git commit -m "add feature"',
        goal: (s) => {
          const b = currentBranch(s);
          if (b !== 'feature') return false;
          const head = resolveHEAD(s);
          if (!head) return false;
          const history = getLinearHistory(s, head);
          return history.length >= 2;
        },
      },
    ],
  },
  {
    id: 'lesson-3-merge',
    title: '3. Merging Branches',
    description: 'Merge a feature branch back into main.',
    steps: [
      {
        instruction: 'Ensure you have a "feature" branch with at least one commit ahead of main.',
        hint: 'Create branch, checkout, then commit on it.',
        goal: (s) => {
          const featureSHA = s.refs.heads['feature'];
          const mainSHA = s.refs.heads['main'];
          return !!(featureSHA && mainSHA && featureSHA !== mainSHA);
        },
      },
      {
        instruction: 'Switch back to main.',
        hint: 'Type: git checkout main',
        goal: (s) => currentBranch(s) === 'main',
      },
      {
        instruction: 'Merge the feature branch into main.',
        hint: 'Type: git merge feature',
        goal: (s) => {
          const mainSHA = s.refs.heads['main'];
          if (!mainSHA) return false;
          const mainCommit = s.commits[mainSHA];
          // A merge commit has 2 parents
          return mainCommit?.parentSHAs.length === 2;
        },
      },
    ],
  },
  {
    id: 'lesson-4-rebase',
    title: '4. Rebasing',
    description: 'Rebase a feature branch onto main for a clean linear history.',
    steps: [
      {
        instruction: 'Create a "feature" branch from main and make a commit on it.',
        hint: 'git checkout -b feature, git add ., git commit -m "feat"',
        goal: (s) => {
          const featureSHA = s.refs.heads['feature'];
          const mainSHA = s.refs.heads['main'];
          return !!(featureSHA && mainSHA && featureSHA !== mainSHA);
        },
      },
      {
        instruction: 'Make a new commit on main (simulating team activity).',
        hint: 'git checkout main, git add ., git commit -m "main update"',
        goal: (s) => {
          const mainSHA = s.refs.heads['main'];
          const featureSHA = s.refs.heads['feature'];
          if (!mainSHA || !featureSHA) return false;
          return mainSHA !== featureSHA;
        },
      },
      {
        instruction: 'Switch back to feature and rebase onto main.',
        hint: 'git checkout feature, then git rebase main',
        goal: (s) => {
          if (currentBranch(s) !== 'feature') return false;
          const featureSHA = s.refs.heads['feature'];
          const mainSHA = s.refs.heads['main'];
          if (!featureSHA || !mainSHA) return false;
          // After rebase, feature's parent should be main
          const featureCommit = s.commits[featureSHA];
          return featureCommit?.parentSHAs[0] === mainSHA;
        },
      },
    ],
  },
  {
    id: 'lesson-5-cherry-pick',
    title: '5. Cherry-Picking',
    description: 'Apply a specific commit from another branch onto your current branch.',
    steps: [
      {
        instruction: 'Create two branches from main with commits on each.',
        hint: 'Create "feature-a" and "feature-b", make a commit on feature-b.',
        goal: (s) => {
          return 'feature-b' in s.refs.heads && s.refs.heads['feature-b'] !== s.refs.heads['main'];
        },
      },
      {
        instruction: 'Switch to feature-a and cherry-pick the commit from feature-b.',
        hint: 'git checkout feature-a, then git cherry-pick <sha of feature-b tip>',
        goal: (s) => {
          if (currentBranch(s) !== 'feature-a') return false;
          const sha = resolveHEAD(s);
          if (!sha) return false;
          const commit = s.commits[sha];
          // cherry-pick creates a new commit (not same sha as feature-b)
          return commit?.message !== undefined && sha !== s.refs.heads['feature-b'];
        },
      },
    ],
  },
];
