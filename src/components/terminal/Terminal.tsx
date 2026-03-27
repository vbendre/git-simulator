import { useRef, useEffect } from 'react';
import { useGitStore } from '../../store/useGitStore';
import { TerminalInput } from './TerminalInput';
import { currentBranch } from '../../engine/GitRepository';
import styles from '../../styles/terminal.module.css';

export function Terminal() {
  const { gitState, history, dispatch } = useGitStore();
  const branch = currentBranch(gitState);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  return (
    <div className={styles.terminal}>
      <div className={styles.terminalHeader}>
        <span className={styles.dot} style={{ background: '#ff5f57' }} />
        <span className={styles.dot} style={{ background: '#ffbd2e' }} />
        <span className={styles.dot} style={{ background: '#28ca41' }} />
        <span className={styles.terminalTitle}>
          {branch ? `~/repo (${branch})` : 'Terminal'}
        </span>
        {history.length > 0 && (
          <span className={styles.commandCount}>{history.length} cmd{history.length !== 1 ? 's' : ''}</span>
        )}
      </div>
      <div className={styles.terminalBody}>
        <div className={styles.historyContainer}>
          {history.map((entry, i) => (
            <div key={i} className={styles.historyEntry}>
              <div className={styles.historyInputLine}>
                <span className={styles.historyPrompt}>$ </span>
                <span className={styles.historyCmd}>{entry.input}</span>
              </div>
              {entry.result.output.map((line, j) => (
                <div
                  key={j}
                  className={`${styles.outputLine} ${
                    line.kind === 'stderr'
                      ? styles.stderr
                      : line.kind === 'info'
                      ? styles.info
                      : styles.stdout
                  }`}
                >
                  {line.text || '\u00a0'}
                </div>
              ))}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
        <TerminalInput onSubmit={(input) => dispatch(input)} currentBranch={branch} />
      </div>
    </div>
  );
}
