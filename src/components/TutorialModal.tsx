import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Lesson {
  title: string;
  subtitle: string;
  steps: Array<{
    title: string;
    description: string;
    highlightTarget?: string;
    demoType: 'switch' | 'masking' | 'group';
  }>;
}

const LESSONS: Lesson[] = [
  {
    title: 'Lesson 1: Switch Layers',
    subtitle: 'Mouth & Eye Animation using Switch Groups',
    steps: [
      {
        title: 'What is a Switch Group?',
        description:
          'A Switch Group contains multiple alternate layers (like mouth shapes: Rest, A, E, I, O, U or eye states), but ONLY ONE layer shows at a time.',
        demoType: 'switch',
      },
      {
        title: 'Creating & Using Mouth Switch',
        description:
          'In Moho Rig or Draw, tap "+ Mouth (A-U)" or convert layers into a Switch Group. In Animate, the Switch Track lets you keyframe mouth shapes directly to audio!',
        demoType: 'switch',
      },
    ],
  },
  {
    title: 'Lesson 2: Masking',
    subtitle: 'Hide artwork inside shapes (Eyes behind head, hair masking)',
    steps: [
      {
        title: 'How Masking Works',
        description:
          'Masking uses a vector shape as a stencil. Anything drawn outside the mask boundaries is hidden automatically, perfect for character pupils inside eyeballs.',
        demoType: 'masking',
      },
      {
        title: 'Applying Masks in Moho',
        description:
          'Set a layer to "Mask This Layer" or "Hide All" in layer properties to clip vector strokes cleanly without messy manual erasing.',
        demoType: 'masking',
      },
    ],
  },
  {
    title: 'Lesson 3: Group & Parenting',
    subtitle: 'Organizing Character Limbs and Bone Hierarchies',
    steps: [
      {
        title: 'Grouping Limbs',
        description:
          'Grouping related layers (e.g. Head, Left Arm, Torso) allows you to move, scale, and rotate complex character parts together.',
        demoType: 'group',
      },
      {
        title: 'Bone Parenting',
        description:
          'In Moho Rig, child bones follow their parent bones automatically (Arm -> Forearm -> Hand), ensuring natural articulation and smooth animation.',
        demoType: 'group',
      },
    ],
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ isOpen, onClose }) => {
  const [currentLessonIdx, setCurrentLessonIdx] = useState(0);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);

  if (!isOpen) return null;

  const lesson = LESSONS[currentLessonIdx];
  const step = lesson.steps[currentStepIdx];
  const isLastStep =
    currentLessonIdx === LESSONS.length - 1 &&
    currentStepIdx === lesson.steps.length - 1;

  const handleNext = () => {
    if (currentStepIdx < lesson.steps.length - 1) {
      setCurrentStepIdx((s) => s + 1);
    } else if (currentLessonIdx < LESSONS.length - 1) {
      setCurrentLessonIdx((l) => l + 1);
      setCurrentStepIdx(0);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStepIdx > 0) {
      setCurrentStepIdx((s) => s - 1);
    } else if (currentLessonIdx > 0) {
      setCurrentLessonIdx((l) => l - 1);
      setCurrentStepIdx(LESSONS[currentLessonIdx - 1].steps.length - 1);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn"
    >
      <div className="w-full max-w-lg bg-[#1C1F24] border border-[#323741] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="h-14 px-5 border-b border-[#2A2E36] flex items-center justify-between bg-[#181B20]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/20 border border-[#3B82F6]/40 flex items-center justify-center text-[#60A5FA]">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 id="tutorial-modal-title" className="text-sm font-bold text-[#F1F3F5]">Moho Interactive Tutorial</h2>
              <p className="text-[11px] text-[#9CA3AF]">
                {lesson.title} ({currentStepIdx + 1}/{lesson.steps.length})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tutorial"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-white hover:bg-[#252930] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Lesson Tabs */}
        <div className="flex border-b border-[#2A2E36] bg-[#141619] px-3 py-2 gap-1.5 overflow-x-auto">
          {LESSONS.map((l, idx) => (
            <button
              key={l.title}
              type="button"
              onClick={() => {
                setCurrentLessonIdx(idx);
                setCurrentStepIdx(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                currentLessonIdx === idx
                  ? 'bg-[#3B82F6] text-white shadow-sm'
                  : 'bg-[#1C1F24] text-[#9CA3AF] hover:text-white hover:bg-[#252930]'
              }`}
            >
              {l.title.split(':')[0]}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="p-6 space-y-5 flex-1 overflow-y-auto">
          <div>
            <span className="text-[11px] font-semibold text-[#60A5FA] uppercase tracking-wider">
              {lesson.subtitle}
            </span>
            <h3 className="text-lg font-bold text-[#F1F3F5] mt-1">{step.title}</h3>
            <p className="text-sm text-[#D1D5DB] leading-relaxed mt-2">{step.description}</p>
          </div>

          {/* Interactive Visual Demo Box */}
          <div className="h-40 rounded-xl bg-[#141619] border border-[#2A2E36] flex flex-col items-center justify-center p-4 relative overflow-hidden">
            {step.demoType === 'switch' && (
              <div className="flex flex-col items-center gap-3 w-full">
                <span className="text-xs text-[#9CA3AF]">Switch Layer Active Preview</span>
                <div className="flex items-center gap-2">
                  {['Mouth Rest', 'Mouth A', 'Mouth E', 'Mouth O'].map((name, i) => (
                    <div
                      key={name}
                      className={`px-3 py-2 rounded-lg text-xs border font-medium transition-all ${
                        i === 1
                          ? 'bg-[#3B82F6] border-[#60A5FA] text-white scale-105 shadow-md'
                          : 'bg-[#1C1F24] border-[#323741] text-[#9CA3AF] opacity-60'
                      }`}
                    >
                      {name}
                    </div>
                  ))}
                </div>
                <span className="text-[11px] text-[#60A5FA]">Only 1 layer renders on stage at once!</span>
              </div>
            )}

            {step.demoType === 'masking' && (
              <div className="flex flex-col items-center gap-2">
                <div className="w-24 h-24 rounded-full border-2 border-dashed border-[#3B82F6] flex items-center justify-center bg-[#3B82F6]/10 relative">
                  <div className="w-12 h-12 rounded-full bg-[#10B981] flex items-center justify-center text-white text-xs font-bold shadow">
                    Mask
                  </div>
                </div>
                <span className="text-xs text-[#9CA3AF]">Vector Stencil Clipping</span>
              </div>
            )}

            {step.demoType === 'group' && (
              <div className="flex items-center gap-4">
                <div className="px-3 py-2 rounded-lg bg-[#252930] border border-[#323741] text-xs font-semibold text-white">
                  Torso (Group)
                </div>
                <div className="text-[#60A5FA]">→</div>
                <div className="flex flex-col gap-1.5">
                  <div className="px-2.5 py-1 rounded bg-[#1C1F24] border border-[#323741] text-[11px] text-[#D1D5DB]">
                    Head Bone
                  </div>
                  <div className="px-2.5 py-1 rounded bg-[#1C1F24] border border-[#323741] text-[11px] text-[#D1D5DB]">
                    Arm Bone
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="h-16 px-6 border-t border-[#2A2E36] bg-[#181B20] flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentLessonIdx === 0 && currentStepIdx === 0}
            className="px-4 py-2 rounded-xl text-xs font-medium text-[#D1D5DB] hover:text-white bg-[#252930] hover:bg-[#2F343E] disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            Previous
          </button>

          <div className="flex items-center gap-1.5">
            {LESSONS.map((l, lIdx) =>
              l.steps.map((_, sIdx) => {
                const isActive = lIdx === currentLessonIdx && sIdx === currentStepIdx;
                const isPast =
                  lIdx < currentLessonIdx ||
                  (lIdx === currentLessonIdx && sIdx < currentStepIdx);
                return (
                  <div
                    key={`${lIdx}-${sIdx}`}
                    className={`h-2 rounded-full transition-all ${
                      isActive
                        ? 'w-6 bg-[#3B82F6]'
                        : isPast
                          ? 'w-2 bg-[#60A5FA]'
                          : 'w-2 bg-[#323741]'
                    }`}
                  />
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] transition-colors shadow-lg shadow-blue-500/20"
          >
            {isLastStep ? 'Got It!' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
};
