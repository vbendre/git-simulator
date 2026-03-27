import { useState, useCallback } from 'react';

export function useCommandHistory() {
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState(-1);

  const push = useCallback((cmd: string) => {
    if (cmd.trim()) {
      setHistory((h) => [...h, cmd]);
    }
    setCursor(-1);
  }, []);

  const navigateUp = useCallback(
    (current: string): string => {
      const h = history;
      if (h.length === 0) return current;
      const newCursor = cursor === -1 ? h.length - 1 : Math.max(0, cursor - 1);
      setCursor(newCursor);
      return h[newCursor];
    },
    [history, cursor],
  );

  const navigateDown = useCallback((): string => {
    const h = history;
    if (cursor === -1) return '';
    const newCursor = cursor + 1;
    if (newCursor >= h.length) {
      setCursor(-1);
      return '';
    }
    setCursor(newCursor);
    return h[newCursor];
  }, [history, cursor]);

  return { push, navigateUp, navigateDown };
}
