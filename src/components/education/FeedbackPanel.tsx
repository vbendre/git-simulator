import { useGitStore } from '../../store/useGitStore';
import { getExplanation } from './explanations';
import styles from '../../styles/feedback.module.css';

const COMMAND_ICONS: Record<string, string> = {
  init: '🌱',
  add: '📂',
  commit: '📸',
  branch: '🌿',
  checkout: '🔀',
  switch: '🔀',
  merge: '🔗',
  rebase: '♻️',
  'cherry-pick': '🍒',
  push: '⬆️',
  pull: '⬇️',
  fetch: '📡',
  log: '📋',
  status: '🔍',
  diff: '±',
  remote: '🌐',
};

const QUICK_START = [
  'git init',
  'git add .',
  'git commit -m "init"',
  'git branch feat',
  'git checkout feat',
  'git merge feat',
];

export function FeedbackPanel() {
  const { history } = useGitStore();
  const lastEntry = history[history.length - 1];

  if (!lastEntry) {
    return (
      <div className={styles.panel}>
        <div className={styles.header}>
          <span className={styles.headerIcon}>💡</span>
          <span className={styles.title}>How It Works</span>
        </div>
        <div className={styles.welcome}>
          <div className={styles.welcomeCenter}>
            <div className={styles.welcomeLogo}>⎇</div>
            <h3>Welcome to gitsim</h3>
            <p>Type git commands in the terminal and watch the graph update live.</p>
          </div>
          <span className={styles.quickStartLabel}>Quick start</span>
          <div className={styles.quickStartSteps}>
            {QUICK_START.map((cmd, i) => (
              <div key={i} className={styles.quickStartStep}>
                <span className={styles.stepPill}>{cmd}</span>
                {i < QUICK_START.length - 1 && (
                  <span className={styles.stepArrow}>↓</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const { result } = lastEntry;
  const explanation = getExplanation(result.commandName);
  const icon = COMMAND_ICONS[result.commandName] ?? '⌨️';

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.headerIcon}>💡</span>
        <span className={styles.title}>How It Works</span>
      </div>
      {/* key forces re-mount (re-animation) on each new command */}
      <div className={styles.content} key={history.length}>
        <div className={styles.cmdRow}>
          <span className={styles.cmdIcon}>{icon}</span>
          <div className={styles.cmdTitleArea}>
            <div className={styles.cmdTitle}>{explanation.title}</div>
          </div>
          <div className={`${styles.statusBadge} ${result.success ? styles.success : styles.error}`}>
            {result.success ? '✓' : '✗'} {result.success ? 'ok' : 'error'}
          </div>
        </div>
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
