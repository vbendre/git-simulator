import { useGitStore } from '../../store/useGitStore';
import { currentBranch, resolveHEAD } from '../../engine/GitRepository';
import { shortSHA } from '../../engine/hash';
import styles from '../../styles/statusbar.module.css';

export function StatusBar() {
  const { gitState } = useGitStore();
  const branch = currentBranch(gitState);
  const headSHA = resolveHEAD(gitState);
  const stagedCount = Object.keys(gitState.stagingArea).length;
  const commitCount = Object.keys(gitState.commits).length;

  return (
    <div className={styles.statusBar}>
      <span className={styles.branch}>● {branch ?? 'HEAD'}</span>
      <span className={styles.sep}>·</span>
      {headSHA ? (
        <>
          <span className={styles.head}>HEAD {shortSHA(headSHA)}</span>
          <span className={styles.sep}>·</span>
        </>
      ) : null}
      <span className={styles.staged}>{stagedCount} staged</span>
      <span className={styles.sep}>·</span>
      <span className={styles.commits}>{commitCount} commits</span>
    </div>
  );
}
