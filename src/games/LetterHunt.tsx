import React, { useCallback, useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  Difficulty,
  ICELANDIC_ALPHABET,
  IcelandicLetter,
  PRAISE_PHRASES,
  RETRY_PHRASES,
} from '../engine/curriculum';
import { audioEngine } from '../engine/audio';
import { GameShell } from '../components/GameShell';
import { AppState } from '../engine/storage';
import { pickWeightedLetter } from '../engine/progress';

interface LetterHuntProps {
  difficulty: Difficulty;
  state: AppState;
  onRecordResult: (itemKey: string, label: string, isCorrect: boolean) => void;
  onRoundComplete: (starsEarned: number) => string[];
  onBack: () => void;
  onOpenStickerBook: () => void;
}

const TOTAL_STEPS = 5;

const BALLOON_PALETTES = [
  { bg: '#E4F0E8', border: '#3B7A57' },
  { bg: '#E2F0F8', border: '#4A90B8' },
  { bg: '#FDF3DF', border: '#E8A838' },
  { bg: '#FCE9E4', border: '#D96B52' },
  { bg: '#F1EAF7', border: '#7E5A9B' },
];

interface BalloonOption {
  letter: IcelandicLetter;
  displayChar: string;
  paletteIndex: number;
}

interface Question {
  target: IcelandicLetter;
  targetDisplay: string;
  options: BalloonOption[];
}

function buildQuestion(
  difficulty: Difficulty,
  state: AppState,
  prevTargetUpper?: string
): Question {
  const pool =
    difficulty === 1
      ? ICELANDIC_ALPHABET.filter((l) => !l.isSpecial || ['Á', 'Ó', 'Þ', 'Æ', 'Ö'].includes(l.upper))
      : ICELANDIC_ALPHABET;

  const stats = state.progress['letter-hunt']?.items ?? {};
  const target = pickWeightedLetter(pool, state.focusLetters, stats, prevTargetUpper);
  const optionCount = difficulty === 1 ? 4 : difficulty === 2 ? 6 : 8;

  const chosen = new Map<string, IcelandicLetter>();
  chosen.set(target.upper, target);

  // On Stig 3, prefer confusable letters first!
  if (difficulty >= 2) {
    for (const conf of target.confusables) {
      if (chosen.size >= optionCount) break;
      const found = ICELANDIC_ALPHABET.find((l) => l.upper === conf);
      if (found) chosen.set(found.upper, found);
    }
  }

  const shuffledPool = [...pool].sort(() => Math.random() - 0.5);
  for (const item of shuffledPool) {
    if (chosen.size >= optionCount) break;
    chosen.set(item.upper, item);
  }

  const useLowercase = difficulty === 3 && Math.random() < 0.55;
  const options: BalloonOption[] = Array.from(chosen.values())
    .sort(() => Math.random() - 0.5)
    .map((letter, idx) => ({
      letter,
      displayChar: useLowercase ? letter.lower : letter.upper,
      paletteIndex: idx % BALLOON_PALETTES.length,
    }));

  return {
    target,
    targetDisplay: useLowercase ? target.lower : target.upper,
    options,
  };
}

export const LetterHunt: React.FC<LetterHuntProps> = ({
  difficulty,
  state,
  onRecordResult,
  onRoundComplete,
  onBack,
  onOpenStickerBook,
}) => {
  const [step, setStep] = useState(0);
  const [question, setQuestion] = useState<Question>(() => buildQuestion(difficulty, state));
  const [wobbleUpper, setWobbleUpper] = useState<string | null>(null);
  const [poppedUpper, setPoppedUpper] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('Hlustaðu og finndu rétta stafinn!');
  const [roundDone, setRoundDone] = useState(false);
  const [starsEarned, setStarsEarned] = useState(0);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);

  const speakTarget = useCallback((q: Question) => {
    void audioEngine.speak(q.target.audioKey, q.target.soundHint);
  }, []);

  useEffect(() => {
    if (!roundDone) {
      const t = window.setTimeout(() => speakTarget(question), 220);
      return () => window.clearTimeout(t);
    }
  }, [question, roundDone, speakTarget]);

  const handleRestart = () => {
    setStep(0);
    setRoundDone(false);
    setPoppedUpper(null);
    setWobbleUpper(null);
    setNewlyUnlockedIds([]);
    setFeedback('Hlustaðu og finndu rétta stafinn!');
    setQuestion(buildQuestion(difficulty, state));
  };

  const handlePick = (opt: BalloonOption) => {
    if (roundDone || poppedUpper) return;

    if (opt.letter.upper === question.target.upper) {
      audioEngine.playSuccess();
      setPoppedUpper(opt.letter.upper);
      onRecordResult(question.target.upper, question.target.upper, true);
      const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
      setFeedback(`${praise.text} ${question.target.upper} eins og í ${question.target.exampleWord}!`);

      window.setTimeout(() => {
        if (step + 1 >= TOTAL_STEPS) {
          const earned = 3;
          const unlocked = onRoundComplete(earned);
          setStarsEarned(earned);
          setNewlyUnlockedIds(unlocked);
          setRoundDone(true);
          audioEngine.playFanfare();
          void audioEngine.speak('round_done', 'Frábær umferð!');
        } else {
          const next = buildQuestion(difficulty, state, question.target.upper);
          setStep((s) => s + 1);
          setPoppedUpper(null);
          setFeedback('Hlustaðu og finndu rétta stafinn!');
          setQuestion(next);
        }
      }, 850);
    } else {
      audioEngine.playRetry();
      setWobbleUpper(opt.letter.upper);
      onRecordResult(question.target.upper, question.target.upper, false);
      const retry = RETRY_PHRASES[Math.floor(Math.random() * RETRY_PHRASES.length)];
      setFeedback(`${retry.text} Þetta var ${opt.letter.upper}.`);
      void audioEngine.speak(opt.letter.audioKey, opt.letter.soundHint);
      window.setTimeout(() => setWobbleUpper(null), 350);
    }
  };

  return (
    <GameShell
      title="Stafa- & hljóðaveiði"
      emoji="🎈"
      difficulty={difficulty}
      step={step}
      totalSteps={TOTAL_STEPS}
      roundDone={roundDone}
      starsEarned={starsEarned}
      newlyUnlockedStickerIds={newlyUnlockedIds}
      onBack={onBack}
      onReplayAudio={() => speakTarget(question)}
      onPlayAgain={handleRestart}
      onOpenStickerBook={onOpenStickerBook}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '860px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '24px',
        }}
      >
        {/* Prompt Banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <button
            type="button"
            className="paper-btn paper-btn-sky"
            onClick={() => speakTarget(question)}
            style={{ fontSize: '1.2rem', padding: '14px 24px' }}
          >
            <Volume2 size={26} />
            <span>Finndu: „{question.target.soundHint}“</span>
          </button>

          {difficulty === 1 && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '16px',
                backgroundColor: 'var(--bg-linen)',
                fontSize: '1.4rem',
                fontWeight: 800,
              }}
            >
              <span>{question.target.exampleEmoji}</span>
              <span style={{ fontSize: '1.05rem' }}>{question.target.exampleWord}</span>
            </div>
          )}
        </div>

        <div
          aria-live="polite"
          style={{
            fontSize: '1.15rem',
            fontWeight: 800,
            color: poppedUpper ? 'var(--sage-dark)' : 'var(--ink-muted)',
            minHeight: '28px',
            textAlign: 'center',
          }}
        >
          {feedback}
        </div>

        {/* Balloon Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              question.options.length <= 4
                ? 'repeat(2, minmax(130px, 190px))'
                : 'repeat(auto-fit, minmax(130px, 165px))',
            gap: '18px',
            width: '100%',
            justifyContent: 'center',
          }}
        >
          {question.options.map((opt) => {
            const palette = BALLOON_PALETTES[opt.paletteIndex];
            const isPopped = poppedUpper === opt.letter.upper;
            const isWobble = wobbleUpper === opt.letter.upper;
            return (
              <button
                key={opt.letter.upper}
                type="button"
                onClick={() => handlePick(opt)}
                className={isPopped ? 'animate-celebrate' : isWobble ? 'animate-wobble' : ''}
                aria-label={`Stafur ${opt.displayChar}`}
                style={{
                  height: '132px',
                  borderRadius: '50% 50% 46% 46%',
                  backgroundColor: isPopped ? 'var(--sage)' : palette.bg,
                  border: `3px solid ${isPopped ? 'var(--sage-dark)' : palette.border}`,
                  boxShadow: `0 6px 0 ${isPopped ? 'var(--sage-dark)' : palette.border}, 0 12px 20px rgba(44,42,41,0.08)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-display)',
                  fontSize: '3.2rem',
                  fontWeight: 700,
                  color: isPopped ? '#ffffff' : 'var(--ink-primary)',
                  transition: 'transform 140ms var(--ease-snappy), background-color 140ms var(--ease-snappy)',
                }}
              >
                {opt.displayChar}
              </button>
            );
          })}
        </div>
      </div>
    </GameShell>
  );
};
