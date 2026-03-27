import type { ParsedCommand } from './types';

// Short flag → long flag name mappings
const FLAG_ALIASES: Record<string, string> = {
  m: 'message',
  b: 'branch',
  d: 'delete',
  D: 'forceDelete',
  u: 'setUpstream',
  f: 'force',
  a: 'all',
  N: 'dryRun',
  q: 'quiet',
  v: 'verbose',
};

// Short flags that are boolean — they never consume the next token as a value
const BOOLEAN_SHORT_FLAGS = new Set(['b', 'd', 'D', 'f', 'a', 'N', 'q', 'v']);

// Tokenise a raw command string, respecting single and double quotes
function tokenise(raw: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];

    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
    } else if (ch === ' ' && !inSingle && !inDouble) {
      if (current) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }

  if (current) tokens.push(current);
  return tokens;
}

export interface ParseError {
  kind: 'parse_error';
  message: string;
}

export function parseCommand(raw: string): ParsedCommand | ParseError {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { kind: 'parse_error', message: 'empty command' };
  }

  const tokens = tokenise(trimmed);

  if (tokens[0] !== 'git') {
    return { kind: 'parse_error', message: `command not found: ${tokens[0]}` };
  }

  if (tokens.length < 2) {
    return { kind: 'parse_error', message: 'usage: git <command> [options]' };
  }

  const subcommand = tokens[1];
  const args: string[] = [];
  const flags: Record<string, string | boolean> = {};

  let i = 2;
  while (i < tokens.length) {
    const tok = tokens[i];

    if (tok.startsWith('--')) {
      const key = tok.slice(2);
      // Check if next token is a value (not another flag)
      if (i + 1 < tokens.length && !tokens[i + 1].startsWith('-')) {
        flags[key] = tokens[i + 1];
        i += 2;
      } else {
        flags[key] = true;
        i++;
      }
    } else if (tok.startsWith('-') && tok.length === 2) {
      const shortKey = tok[1];
      const longKey = FLAG_ALIASES[shortKey] ?? shortKey;
      // Only consume the next token as a value for non-boolean flags (e.g. -m)
      if (
        !BOOLEAN_SHORT_FLAGS.has(shortKey) &&
        i + 1 < tokens.length &&
        !tokens[i + 1].startsWith('-')
      ) {
        flags[longKey] = tokens[i + 1];
        i += 2;
      } else {
        flags[longKey] = true;
        i++;
      }
    } else if (tok.startsWith('-') && tok.length > 2) {
      // Combined short flags like -am — just treat as bool flags
      for (const ch of tok.slice(1)) {
        flags[FLAG_ALIASES[ch] ?? ch] = true;
      }
      i++;
    } else {
      args.push(tok);
      i++;
    }
  }

  return { raw: trimmed, subcommand, args, flags };
}

export function isParseError(result: ParsedCommand | ParseError): result is ParseError {
  return (result as ParseError).kind === 'parse_error';
}
