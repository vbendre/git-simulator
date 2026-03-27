import type { GitState, ParsedCommand, CommandResult } from '../types';
import { stdoutLines } from '../errors';

export function init(state: GitState, _cmd: ParsedCommand): CommandResult {
  if (state.initialised) {
    return {
      success: true,
      output: stdoutLines('Reinitialized existing Git repository in .git/'),
      nextState: state,
      commandName: 'init',
    };
  }

  const nextState: GitState = {
    ...state,
    initialised: true,
  };

  return {
    success: true,
    output: stdoutLines('Initialized empty Git repository in .git/'),
    nextState,
    commandName: 'init',
  };
}
