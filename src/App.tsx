import Split from 'react-split';
import { Terminal } from './components/terminal/Terminal';
import { CommitGraph } from './components/graph/CommitGraph';
import { FeedbackPanel } from './components/education/FeedbackPanel';
import { LessonPanel } from './components/lessons/LessonPanel';
import { useGitStore } from './store/useGitStore';
import styles from './styles/app.module.css';
import './styles/global.css';

export default function App() {
  const { reset } = useGitStore();

  return (
    <div className={styles.app}>
      <div className={styles.topBar}>
        <span className={styles.logo}>
          git<span className={styles.logoAccent}>sim</span>
        </span>
        <div className={styles.topBarActions}>
          <button className={styles.resetBtn} onClick={reset} title="Reset repository">
            Reset
          </button>
        </div>
      </div>

      <div className={styles.mainArea}>
        <Split
          sizes={[28, 44, 28]}
          minSize={200}
          gutterSize={4}
          direction="horizontal"
          style={{ display: 'flex', width: '100%', height: '100%' }}
        >
          {/* Left: Commit Graph */}
          <div className={styles.pane}>
            <CommitGraph />
          </div>

          {/* Center: Terminal */}
          <div className={styles.pane}>
            <Terminal />
          </div>

          {/* Right: Feedback + Lessons stacked */}
          <div className={styles.rightPanes}>
            <div className={styles.rightTop}>
              <FeedbackPanel />
            </div>
            <div className={styles.rightBottom}>
              <LessonPanel />
            </div>
          </div>
        </Split>
      </div>
    </div>
  );
}
