import { useState } from 'react';
import { useGitStore } from '../../store/useGitStore';
import { useLessonRunner } from './useLessonRunner';
import { LESSONS } from './lessonData';
import styles from '../../styles/lessons.module.css';

export function LessonPanel() {
  const { gitState, activeLessonId, setActiveLessonId, reset } = useGitStore();
  const [showMenu, setShowMenu] = useState(false);

  const activeLesson = LESSONS.find((l) => l.id === activeLessonId) ?? null;
  const { currentStep, completed, showHint, toggleHint } = useLessonRunner(
    activeLesson,
    gitState,
  );

  if (showMenu || !activeLesson) {
    return (
      <div className={styles.panel}>
        <div className={styles.header}>
          <span className={styles.title}>Lessons</span>
        </div>
        <div className={styles.lessonList}>
          {LESSONS.map((lesson) => (
            <button
              key={lesson.id}
              className={styles.lessonBtn}
              onClick={() => {
                reset();
                setActiveLessonId(lesson.id);
                setShowMenu(false);
              }}
            >
              <span className={styles.lessonName}>{lesson.title}</span>
              <span className={styles.lessonDesc}>{lesson.description}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const step = activeLesson.steps[currentStep];

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>{activeLesson.title}</span>
        <button className={styles.menuBtn} onClick={() => setShowMenu(true)}>
          ← Lessons
        </button>
      </div>
      <div className={styles.content}>
        {completed ? (
          <div className={styles.completed}>
            <div className={styles.completedIcon}>🎉</div>
            <h3>Lesson Complete!</h3>
            <p>You finished "{activeLesson.title}"</p>
            <button className={styles.nextBtn} onClick={() => setShowMenu(true)}>
              Choose next lesson
            </button>
          </div>
        ) : (
          <>
            {/* Progress */}
            <div className={styles.progress}>
              {activeLesson.steps.map((_, i) => (
                <div
                  key={i}
                  className={`${styles.progressDot} ${
                    i < currentStep
                      ? styles.done
                      : i === currentStep
                      ? styles.active
                      : styles.pending
                  }`}
                />
              ))}
              <span className={styles.progressText}>
                Step {currentStep + 1} / {activeLesson.steps.length}
              </span>
            </div>

            {/* Instruction */}
            <div className={styles.instruction}>
              <span className={styles.stepLabel}>Step {currentStep + 1}</span>
              <p>{step?.instruction}</p>
            </div>

            {/* Hint */}
            <button className={styles.hintBtn} onClick={toggleHint}>
              {showHint ? 'Hide hint' : 'Show hint'}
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
