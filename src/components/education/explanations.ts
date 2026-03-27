interface Explanation {
  title: string;
  body: string;
  tip?: string;
}

const EXPLANATIONS: Record<string, Explanation> = {
  init: {
    title: 'git init',
    body: 'Initializes a new Git repository by creating a hidden .git directory. This directory stores all the version history, configuration, and metadata for your project. Nothing is tracked yet — you still need to add files.',
    tip: 'You only run this once per project.',
  },
  add: {
    title: 'git add',
    body: 'Moves changes from your working directory into the staging area (also called the index). Think of the staging area as a "draft" of your next commit — you decide exactly what goes in.',
    tip: 'Use `git add .` to stage all changes, or `git add <file>` for specific files.',
  },
  commit: {
    title: 'git commit',
    body: 'Creates a permanent snapshot of everything in the staging area. Each commit gets a unique SHA hash, a message, an author, and a timestamp. Commits form a linked chain — each one points to its parent.',
    tip: 'Write commit messages in imperative mood: "Add feature" not "Added feature".',
  },
  branch: {
    title: 'git branch',
    body: 'A branch is just a lightweight movable pointer to a commit. Creating a branch doesn\'t copy any files — it just creates a new label that will advance as you make new commits. Branches let you work on multiple features in parallel.',
    tip: 'You can create a branch and switch to it in one step with `git checkout -b <name>`.',
  },
  checkout: {
    title: 'git checkout',
    body: 'Switches your working directory to a different branch or commit. When you checkout a branch, HEAD is updated to point to that branch, and your files reflect the latest commit on it.',
    tip: 'Use `git checkout -b <name>` to create AND switch in one command.',
  },
  merge: {
    title: 'git merge',
    body: 'Integrates changes from one branch into another. If the target branch is a direct ancestor, Git does a fast-forward (just moves the pointer). Otherwise, it creates a new "merge commit" that has two parents, weaving the histories together.',
    tip: 'Use `--no-ff` to always create a merge commit even when a fast-forward is possible.',
  },
  rebase: {
    title: 'git rebase',
    body: 'Replays commits from your current branch on top of another branch, producing new commits with new SHAs. This creates a linear history but rewrites commits — avoid rebasing public/shared branches.',
    tip: 'Golden rule: never rebase commits that others have already pulled.',
  },
  'cherry-pick': {
    title: 'git cherry-pick',
    body: 'Applies the changes introduced by a specific commit onto your current branch, creating a new commit with the same changes but a different SHA. Useful for pulling a single bug fix from another branch.',
    tip: 'Cherry-picking creates a copy of the commit — the original still exists on its branch.',
  },
  push: {
    title: 'git push',
    body: 'Uploads your local commits to a remote repository (like GitHub). This updates the remote branch to match your local branch. If the remote has commits you don\'t have, the push will be rejected — you need to pull first.',
    tip: 'Use `git push -u origin <branch>` to set the upstream tracking branch.',
  },
  pull: {
    title: 'git pull',
    body: 'Fetches commits from the remote repository and immediately merges them into your current branch. It\'s equivalent to running `git fetch` followed by `git merge origin/<branch>`.',
    tip: 'Use `git pull --rebase` to rebase instead of merge for a cleaner history.',
  },
  fetch: {
    title: 'git fetch',
    body: 'Downloads commits, files, and refs from a remote into your local repository, but doesn\'t merge anything. Your working directory stays untouched. Use `git log origin/main` to review fetched changes before merging.',
    tip: 'Fetch is safe — it never changes your local branches.',
  },
  log: {
    title: 'git log',
    body: 'Shows the commit history for the current branch, starting from the most recent commit and walking back through parent links. Each entry shows the SHA, author, date, and message.',
    tip: 'Use `git log --oneline` for a compact single-line view.',
  },
  status: {
    title: 'git status',
    body: 'Shows the state of your working directory and staging area. It tells you which files are modified, staged, or untracked, and which branch you\'re on.',
    tip: 'Run this frequently — it\'s your best friend for understanding what\'s going on.',
  },
  diff: {
    title: 'git diff',
    body: 'Shows the changes between different states of your repository. Without flags, it shows unstaged changes (working tree vs. staging area). With `--cached`, it shows staged changes (staging area vs. last commit).',
    tip: 'Use `git diff <branch1>..<branch2>` to compare two branches.',
  },
  remote: {
    title: 'git remote',
    body: 'Manages the set of remote repositories tracked by your local repo. A remote is just a named URL (usually "origin"). You can have multiple remotes — useful for contributing to open source (origin = your fork, upstream = original repo).',
    tip: 'Use `git remote add origin <url>` to connect your local repo to GitHub.',
  },
  unknown: {
    title: 'Unknown command',
    body: 'That command was not recognized. Try one of: init, add, commit, branch, checkout, merge, rebase, cherry-pick, push, pull, fetch, log, status, diff.',
  },
};

export function getExplanation(commandName: string): Explanation {
  return EXPLANATIONS[commandName] ?? EXPLANATIONS['unknown'];
}
