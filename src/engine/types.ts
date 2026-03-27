// ---- Primitives ----
export type SHA = string; // 8-char hex, e.g. "a1b2c3d4"
export type RefName = string;

// ---- Object types ----
export interface Blob {
  content: string;
}

export interface TreeEntry {
  name: string;
  blobSHA: SHA;
}

export interface Tree {
  sha: SHA;
  entries: TreeEntry[];
}

export interface Commit {
  sha: SHA;
  parentSHAs: SHA[]; // 0=root, 1=normal, 2=merge
  message: string;
  author: string;
  timestamp: number;
  treeSHA: SHA;
}

// ---- Refs ----
export type HeadState =
  | { kind: 'branch'; name: RefName }
  | { kind: 'detached'; sha: SHA };

// ---- Working tree ----
export type FileStatus = 'untracked' | 'modified' | 'deleted' | 'staged' | 'clean';

export interface WorkingFile {
  path: string;
  content: string;
  status: FileStatus;
}

// ---- Top-level repository state ----
export interface GitState {
  initialised: boolean;
  commits: Record<SHA, Commit>;
  blobs: Record<SHA, Blob>;
  trees: Record<SHA, Tree>;
  refs: {
    heads: Record<RefName, SHA>;
    remotes: Record<string, Record<RefName, SHA>>;
    tags: Record<RefName, SHA>;
  };
  HEAD: HeadState;
  stagingArea: { entries: Record<string, SHA> };
  workingTree: Record<string, WorkingFile>;
  remotes: Record<string, { name: string; url: string; refs: Record<RefName, SHA> }>;
  config: { user: { name: string; email: string } };
}

// ---- Command parsing ----
export interface ParsedCommand {
  raw: string;
  subcommand: string;
  args: string[];
  flags: Record<string, string | boolean>;
}

// ---- Command result ----
export type OutputLine =
  | { kind: 'stdout'; text: string }
  | { kind: 'stderr'; text: string }
  | { kind: 'info'; text: string };

export interface CommandResult {
  success: boolean;
  output: OutputLine[];
  nextState: GitState;
  commandName: string;
}

// ---- Lessons ----
export type GoalCondition = (state: GitState) => boolean;

export interface LessonStep {
  instruction: string;
  hint: string;
  goal: GoalCondition;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  steps: LessonStep[];
}

// ---- D3 Graph layout ----
export interface GraphNode {
  sha: SHA;
  x: number;
  y: number;
  lane: number;
  commit: Commit;
  labels: string[];
  isHead: boolean;
}

export interface GraphEdge {
  id: string;
  fromSHA: SHA;
  toSHA: SHA;
}

export interface GraphLayout {
  nodes: GraphNode[];
  edges: GraphEdge[];
  width: number;
  height: number;
}
