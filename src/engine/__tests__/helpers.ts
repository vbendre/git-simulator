import type { GitState, Commit, SHA } from '../types';
import { createInitialState } from '../GitRepository';
import { generateSHA } from '../hash';

// ── Low-level primitive builders ──────────────────────────────────────────────

export function makeBlob(path: string, content: string) {
  const sha = generateSHA('blob:' + path + ':' + content);
  return { sha, blob: { content } };
}

export function makeTree(files: Record<string, string>) {
  const blobs: GitState['blobs'] = {};
  const entries: Array<{ name: string; blobSHA: SHA }> = [];

  for (const [path, content] of Object.entries(files)) {
    const { sha, blob } = makeBlob(path, content);
    blobs[sha] = blob;
    entries.push({ name: path, blobSHA: sha });
  }

  entries.sort((a, b) => a.name.localeCompare(b.name));
  const treeContent = entries.map((e) => `${e.name}:${e.blobSHA}`).join('\n');
  const sha = generateSHA('tree:' + treeContent);
  return { sha, tree: { sha, entries }, blobs };
}

export function makeCommit(opts: {
  message: string;
  parentSHAs?: SHA[];
  files?: Record<string, string>;
  author?: string;
  timestamp?: number;
}): { sha: SHA; commit: Commit; treeSHA: SHA; blobs: GitState['blobs']; tree: GitState['trees'][string] } {
  const parentSHAs = opts.parentSHAs ?? [];
  const files = opts.files ?? {};
  const author = opts.author ?? 'Test User';
  const timestamp = opts.timestamp ?? 1_700_000_000_000;

  const { sha: treeSHA, tree, blobs } = makeTree(files);
  const sha = generateSHA(
    'commit:' + treeSHA + ':' + opts.message + ':' + (parentSHAs[0] ?? '') + ':' + timestamp,
  );

  return {
    sha,
    commit: { sha, parentSHAs, message: opts.message, author, timestamp, treeSHA },
    treeSHA,
    blobs,
    tree,
  };
}

// ── buildState() — the main factory ──────────────────────────────────────────

export interface BuildStateOptions {
  initialised?: boolean;
  branch?: string;
  branches?: Record<string, SHA>;
  commits?: Array<{
    sha: SHA;
    commit: Commit;
    treeSHA: SHA;
    blobs: GitState['blobs'];
    tree: GitState['trees'][string];
  }>;
  detachedAt?: SHA;
  stagingEntries?: Record<string, SHA>;
  extraBlobs?: GitState['blobs'];
  workingTree?: GitState['workingTree'];
  remotes?: GitState['remotes'];
  remoteRefs?: Record<string, Record<string, SHA>>;
}

export function buildState(opts: BuildStateOptions = {}): GitState {
  const base = createInitialState();
  const branchName = opts.branch ?? 'main';

  let commits: GitState['commits'] = {};
  let trees: GitState['trees'] = {};
  let blobs: GitState['blobs'] = {};
  let heads: GitState['refs']['heads'] = {};

  for (const entry of opts.commits ?? []) {
    commits[entry.sha] = entry.commit;
    trees[entry.treeSHA] = entry.tree;
    blobs = { ...blobs, ...entry.blobs };
  }

  const lastCommit = opts.commits?.at(-1);
  if (lastCommit) {
    heads[branchName] = lastCommit.sha;
  }

  for (const [name, sha] of Object.entries(opts.branches ?? {})) {
    heads[name] = sha;
  }

  if (opts.extraBlobs) blobs = { ...blobs, ...opts.extraBlobs };

  return {
    ...base,
    initialised: opts.initialised !== false,
    commits,
    trees,
    blobs,
    refs: {
      heads,
      remotes: opts.remoteRefs ?? {},
      tags: {},
    },
    HEAD: opts.detachedAt
      ? { kind: 'detached', sha: opts.detachedAt }
      : { kind: 'branch', name: branchName },
    stagingArea: { entries: opts.stagingEntries ?? {} },
    workingTree: opts.workingTree ?? {},
    remotes: opts.remotes ?? {},
  };
}

// ── Assertion helpers ─────────────────────────────────────────────────────────

export function stdoutTexts(output: Array<{ kind: string; text: string }>): string[] {
  return output.filter((l) => l.kind === 'stdout').map((l) => l.text);
}

export function stderrTexts(output: Array<{ kind: string; text: string }>): string[] {
  return output.filter((l) => l.kind === 'stderr').map((l) => l.text);
}
