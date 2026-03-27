import type { CommandResult, GitState, OutputLine } from './types';

export function errorResult(state: GitState, message: string, commandName = 'unknown'): CommandResult {
  return {
    success: false,
    output: [{ kind: 'stderr', text: `error: ${message}` }],
    nextState: state,
    commandName,
  };
}

export function stdoutLines(...lines: string[]): OutputLine[] {
  return lines.map((text) => ({ kind: 'stdout' as const, text }));
}

export function stderrLines(...lines: string[]): OutputLine[] {
  return lines.map((text) => ({ kind: 'stderr' as const, text }));
}

export function infoLines(...lines: string[]): OutputLine[] {
  return lines.map((text) => ({ kind: 'info' as const, text }));
}
