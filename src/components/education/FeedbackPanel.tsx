import { useGitStore } from '../../store/useGitStore';
import { getExplanation } from './explanations';
import styles from '../../styles/feedback.module.css';

export function FeedbackPanel() {
  const { history } = useGitStore();
  const lastEntry = history[history.length - 1];

  if (!lastEntry) {
    return (
      <div className={styles.panel}>
        <div className={styles.header}>
          <span className={styles.title}>How It Works</span>
        </div>
        <div className={styles.welcome}>
          <h3>Welcome to Git Simulator</h3>
          <p>Type git commands in the terminal on the left and see the commit graph update in real time.</p>
          <p>This panel will explain what each command does as you run it.</p>
          <div className={styles.quickStart}>
            <p><strong>Quick start:</strong></p>
            <ol>
              <li><code>git init</code></li>
              <li><code>git add README.md</code></li>
              <li><code>git commit -m "initial commit"</code></li>
              <li><code>git branch feature</code></li>
              <li><code>git checkout feature</code></li>
              <li><code>git commit -m "add feature"</code></li>
              <li><code>git checkout main</code></li>
              <li><code>git merge feature</code></li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  const { result } = lastEntry;
  const explanation = getExplanation(result.commandName);

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>How It Works</span>
      </div>
      <div className={styles.content}>
        <div className={`${styles.statusBadge} ${result.success ? styles.success : styles.error}`}>
          {result.success ? '✓ Success' : '✗ Error'}
        </div>
        <h3 className={styles.cmdTitle}>{explanation.title}</h3>
        <p className={styles.body}>{explanation.body}</p>
        {explanation.tip && (
          <div className={styles.tip}>
            <span className={styles.tipIcon}>💡</span>
            {explanation.tip}
          </div>
        )}
        {!result.success && result.output.length > 0 && (
          <div className={styles.errorMsg}>
            {result.output.map((l, i) => (
              <div key={i}>{l.text}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
