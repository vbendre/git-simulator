import type { GitState, ParsedCommand, CommandResult } from '../types';
import { init } from './init';
import { add } from './add';
import { commit } from './commit';
import { branch } from './branch';
import { checkout } from './checkout';
import { merge } from './merge';
import { rebase } from './rebase';
import { cherryPick } from './cherryPick';
import { push } from './push';
import { pull } from './pull';
import { fetch } from './fetch';
import { log } from './log';
import { status } from './status';
import { diff } from './diff';
import { remote } from './remote';

type CommandHandler = (state: GitState, cmd: ParsedCommand) => CommandResult;

const COMMANDS: Record<string, CommandHandler> = {
  init,
  add,
  commit,
  branch,
  checkout,
  switch: checkout, // alias
  merge,
  rebase,
  'cherry-pick': cherryPick,
  push,
  pull,
  fetch,
  log,
  status,
  diff,
  remote,
};

export function dispatch(state: GitState, cmd: ParsedCommand): CommandResult {
  const handler = COMMANDS[cmd.subcommand];
  if (!handler) {
    return {
      success: false,
      output: [
        {
          kind: 'stderr',
          text: `git: '${cmd.subcommand}' is not a git command. See 'git --help'.`,
        },
      ],
      nextState: state,
      commandName: cmd.subcommand,
    };
  }
  return handler(state, cmd);
}
