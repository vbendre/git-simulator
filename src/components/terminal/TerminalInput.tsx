import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import { useCommandHistory } from '../../hooks/useCommandHistory';
import styles from '../../styles/terminal.module.css';

interface Props {
  onSubmit: (input: string) => void;
  currentBranch: string | null;
}

export function TerminalInput({ onSubmit, currentBranch }: Props) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { push, navigateUp, navigateDown } = useCommandHistory();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const cmd = value.trim();
      if (cmd) {
        push(cmd);
        onSubmit(cmd);
        setValue('');
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setValue(navigateUp(value));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setValue(navigateDown());
    }
  };

  return (
    <div className={styles.inputRow} onClick={() => inputRef.current?.focus()}>
      <span className={styles.prompt}>
        <span className={styles.promptDir}>~/repo</span>
        {currentBranch && (
          <span className={styles.promptBranch}>
            {' '}
            <i className={styles.promptBranchIcon}>⎇</i>
            {currentBranch}
          </span>
        )}
        <span className={styles.promptSymbol}> $ </span>
      </span>
      <input
        ref={inputRef}
        className={styles.input}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
      />
    </div>
  );
}
