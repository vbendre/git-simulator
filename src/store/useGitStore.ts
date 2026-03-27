import { create } from 'zustand';
import type { GitState, CommandResult } from '../engine/types';
import { createInitialState } from '../engine/GitRepository';
import { parseCommand, isParseError } from '../engine/parser';
import { dispatch } from '../engine/commands';

export interface HistoryEntry {
  input: string;
  result: CommandResult;
}

interface GitStore {
  gitState: GitState;
  history: HistoryEntry[];
  activeLessonId: string | null;
  setActiveLessonId: (id: string | null) => void;
  dispatch: (rawInput: string) => CommandResult;
  reset: () => void;
}

export const useGitStore = create<GitStore>((set, get) => ({
  gitState: createInitialState(),
  history: [],
  activeLessonId: null,

  setActiveLessonId: (id) => set({ activeLessonId: id }),

  dispatch: (rawInput: string): CommandResult => {
    const parsed = parseCommand(rawInput);

    if (isParseError(parsed)) {
      const errorResult: CommandResult = {
        success: false,
        output: [{ kind: 'stderr', text: parsed.message }],
        nextState: get().gitState,
        commandName: 'unknown',
      };
      set((s) => ({ history: [...s.history, { input: rawInput, result: errorResult }] }));
      return errorResult;
    }

    const result = dispatch(get().gitState, parsed);
    set((s) => ({
      gitState: result.nextState,
      history: [...s.history, { input: rawInput, result }],
    }));
    return result;
  },

  reset: () =>
    set({
      gitState: createInitialState(),
      history: [],
      activeLessonId: null,
    }),
}));
