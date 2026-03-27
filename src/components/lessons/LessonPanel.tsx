import { useState, useEffect, useRef } from 'react';
import { useGitStore } from '../../store/useGitStore';
import { useLessonRunner } from './useLessonRunner';
import { LESSONS } from './lessonData';
import styles from '../../styles/lessons.module.css';

const CONFETTI_COLORS = ['#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#fb923c', '#22d3ee', '#f472b6'];

function Confetti() {
  const pieces = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    delay: `${Math.random() * 0.4}s`,
    size: `${6 + Math.random() * 6}px`,
  }));
  return (
    <div className={styles.confettiContainer}>
      {pieces.map((p) => (
        <div
          key={p.id}
          className={styles.confetti}
          style={{
            left: p.left,
            background: p.color,
            width: p.size,
            height: p.size,
            animationDelay: p.delay,
          }}
        />
      ))}
    </div>
  );
}

export function LessonPanel() {
  const { gitState, activeLessonId, setActiveLessonId, reset } = useGitStore();
  const [showMenu, setShowMenu] = useState(false);
  const [flashStep, setFlashStep] = useState(false);
  const prevStepRef = useRef<number>(-1);

  const activeLesson = LESSONS.find((l) => l.id === activeLessonId) ?? null;
  const { currentStep, completed, showHint, toggleHint } = useLessonRunner(
    activeLesson,
    gitState,
  );

  // Flash when step advances
  useEffect(() => {
    if (prevStepRef.current !== -1 && currentStep > prevStepRef.current) {
      setFlashStep(true);
      const t = setTimeout(() => setFlashStep(false), 800);
      return () => clearTimeout(t);
    }
    prevStepRef.current = currentStep;
  }, [currentStep]);

  if (showMenu || !activeLesson) {
    return (
      <div className={styles.panel}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <span className={styles.headerIcon}>🎓</span>
            <span className={styles.title}>Lessons</span>
          </div>
        </div>
        <div className={styles.lessonList}>
          {LESSONS.map((lesson, idx) => (
            <button
              key={lesson.id}
              className={styles.lessonBtn}
              onClick={() => {
                reset();
                setActiveLessonId(lesson.id);
                setShowMenu(false);
                prevStepRef.current = -1;
              }}
            >
              <span className={styles.lessonNum}>{idx + 1}</span>
              <div className={styles.lessonInfo}>
                <span className={styles.lessonName}>{lesson.title}</span>
                <span className={styles.lessonDesc}>{lesson.description}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const step = activeLesson.steps[currentStep];
  const progressPct = Math.round((currentStep / activeLesson.steps.length) * 100);

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.headerIcon}>🎓</span>
          <span className={styles.title}>{activeLesson.title}</span>
        </div>
        <button className={styles.menuBtn} onClick={() => setShowMenu(true)}>
          ← Lessons
        </button>
      </div>
      <div className={styles.content}>
        {completed ? (
          <div className={styles.completed}>
            <Confetti />
            <div className={styles.completedIcon}>🎉</div>
            <h3>Lesson Complete!</h3>
            <p>You finished "{activeLesson.title}"</p>
            <button className={styles.nextBtn} onClick={() => setShowMenu(true)}>
              Next lesson →
            </button>
          </div>
        ) : (
          <>
            {/* Progress bar */}
            <div className={styles.progressArea}>
              <div className={styles.progressBar}>
                <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
              </div>
              <span className={styles.progressText}>
                Step {currentStep + 1} / {activeLesson.steps.length}
              </span>
            </div>

            {/* Instruction */}
            <div className={`${styles.instruction}${flashStep ? ' ' + styles.flash : ''}`}>
              <span className={styles.stepLabel}>
                <i className={styles.stepIcon}>▶</i>
                Step {currentStep + 1}
              </span>
              <p>{step?.instruction}</p>
            </div>

            {/* Hint */}
            <button className={styles.hintBtn} onClick={toggleHint}>
              {showHint ? '↑ Hide hint' : '↓ Show hint'}
            </button>
            {showHint && step && (
              <div className={styles.hint}>
                <code>{step.hint}</code>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
