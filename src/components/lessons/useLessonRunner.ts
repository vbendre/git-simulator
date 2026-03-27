import { useState, useEffect } from 'react';
import type { GitState, Lesson } from '../../engine/types';

export function useLessonRunner(lesson: Lesson | null, state: GitState) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // Reset when lesson changes
  useEffect(() => {
    setCurrentStep(0);
    setCompleted(false);
    setShowHint(false);
  }, [lesson?.id]);

  // Check goal on every state change
  useEffect(() => {
    if (!lesson || completed) return;
    const step = lesson.steps[currentStep];
    if (!step) {
      setCompleted(true);
      return;
    }
    if (step.goal(state)) {
      setShowHint(false);
      if (currentStep + 1 >= lesson.steps.length) {
        setCompleted(true);
      } else {
        setCurrentStep((s) => s + 1);
      }
    }
  }, [state, lesson, currentStep, completed]);

  return {
    currentStep,
    completed,
    showHint,
    toggleHint: () => setShowHint((h) => !h),
  };
}
