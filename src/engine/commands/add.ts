import type { GitState, ParsedCommand, CommandResult } from '../types';
import { errorResult } from '../errors';
import { generateSHA } from '../hash';

export function add(state: GitState, cmd: ParsedCommand): CommandResult {
  if (!state.initialised) return errorResult(state, 'not a git repository', 'add');

  const target = cmd.args[0] ?? (cmd.flags['all'] ? '.' : null);
  if (!target) return errorResult(state, 'nothing specified, nothing added', 'add');

  const isAll = target === '.' || target === '-A' || cmd.flags['all'] === true;
  const filesToStage = isAll
    ? Object.values(state.workingTree).filter(
        (f) => f.status === 'untracked' || f.status === 'modified' || f.status === 'deleted',
      )
    : Object.values(state.workingTree).filter(
        (f) => f.path === target && f.status !== 'clean' && f.status !== 'staged',
      );

  if (filesToStage.length === 0 && !isAll) {
    // If the file doesn't exist in working tree at all, simulate adding a new file
    // This is the common simulator flow: "git add README.md" even if user didn't `touch` it
    const fakePath = target;
    const blobSHA = generateSHA('blob:' + fakePath + ':placeholder');
    const newBlobs = { ...state.blobs, [blobSHA]: { content: `# ${fakePath}\n` } };
    const newWorkingTree = {
      ...state.workingTree,
      [fakePath]: { path: fakePath, content: `# ${fakePath}\n`, status: 'staged' as const },
    };
    const newStaging = {
      entries: { ...state.stagingArea.entries, [fakePath]: blobSHA },
    };
    return {
      success: true,
      output: [],
      nextState: { ...state, blobs: newBlobs, workingTree: newWorkingTree, stagingArea: newStaging },
      commandName: 'add',
    };
  }

  let newBlobs = { ...state.blobs };
  let newStaging = { ...state.stagingArea.entries };
  const newWorkingTree = { ...state.workingTree };

  for (const file of filesToStage) {
    if (file.status === 'deleted') {
      delete newStaging[file.path];
    } else {
      const blobSHA = generateSHA('blob:' + file.path + ':' + file.content);
      newBlobs = { ...newBlobs, [blobSHA]: { content: file.content } };
      newStaging = { ...newStaging, [file.path]: blobSHA };
    }
    newWorkingTree[file.path] = { ...file, status: 'staged' };
  }

  return {
    success: true,
    output: [],
    nextState: {
      ...state,
      blobs: newBlobs,
      workingTree: newWorkingTree,
      stagingArea: { entries: newStaging },
    },
    commandName: 'add',
  };
}
