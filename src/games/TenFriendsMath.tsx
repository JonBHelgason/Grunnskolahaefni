import React, { useCallback, useEffect, useState } from 'react';
import { Difficulty, PRAISE_PHRASES, RETRY_PHRASES } from '../engine/curriculum';
import { audioEngine } from '../engine/audio';
import { GameShell } from '../components/GameShell';

interface TenFriendsMathProps {
  difficulty: Difficulty;
  onRecordResult: (itemKey: string, label: string, isCorrect: boolean) => void;
  onRoundComplete: (starsEarned: number) => string[];
  onBack: () => void;
  onOpenStickerBook: () => void;
}

const TOTAL_STEPS = 5;

interface MathQuestion {
  mode: 'ten-friends' | 'add' | 'sub';
  a: number;
  b: number;
  answer: number;
  choices: number[];
  promptText: string;
}

function buildMathQuestion(difficulty: Difficulty, prevKey?: string): MathQuestion {
  let mode: MathQuestion['mode'] = 'ten-friends';
  let a = 5;
  let b = 5;
  let answer = 5;
  let promptText = '';

  for (let tries = 0; tries < 6; tries++) {
    if (difficulty === 1) {
      mode = 'ten-friends';
      a = 1 + Math.floor(Math.random() * 9); // 1..9
      answer = 10 - a;
      b = answer;
      promptText = `${a} + ? = 10`;
    } else if (difficulty === 2) {
      if (Math.random() < 0.55) {
        mode = 'add';
        a = 1 + Math.floor(Math.random() * 6);
        b = 1 + Math.floor(Math.random() * (10 - a));
        answer = a + b;
        promptText = `${a} + ${b} = ?`;
      } else {
        mode = 'sub';
        a = 3 + Math.floor(Math.random() * 8); // 3..10
        b = 1 + Math.floor(Math.random() * (a - 1));
        answer = a - b;
        promptText = `${a} − ${b} = ?`;
      }
    } else {
      // Stig 3: 1-20 with 10-rods & unit cubes
      if (Math.random() < 0.55) {
        mode = 'add';
        a = 6 + Math.floor(Math.random() * 9); // 6..14
        b = 2 + Math.floor(Math.random() * Math.min(8, 20 - a));
        answer = a + b;
        promptText = `${a} + ${b} = ?`;
      } else {
        mode = 'sub';
        a = 11 + Math.floor(Math.random() * 9); // 11..19
        b = 2 + Math.floor(Math.random() * 8);
        answer = a - b;
        promptText = `${a} − ${b} = ?`;
      }
    }
    if (`${mode}-${a}-${b}` !== prevKey) break;
  }

  const maxChoice = difficulty === 3 ? 20 : 10;
  const choiceSet = new Set<number>([answer]);
  while (choiceSet.size < 4) {
    const offset = Math.floor(Math.random() * 5) - 2;
    const cand = Math.max(0, Math.min(maxChoice, answer + offset));
    choiceSet.add(cand);
    if (choiceSet.size < 4) {
      choiceSet.add(Math.floor(Math.random() * (maxChoice + 1)));
    }
  }

  return {
    mode,
    a,
    b,
    answer,
    choices: Array.from(choiceSet).sort((x, y) => x - y),
    promptText,
  };
}

export const TenFriendsMath: React.FC<TenFriendsMathProps> = ({
  difficulty,
  onRecordResult,
  onRoundComplete,
  onBack,
  onOpenStickerBook,
}) => {
  const [step, setStep] = useState(0);
  const [question, setQuestion] = useState<MathQuestion>(() => buildMathQuestion(difficulty));
  const [solved, setSolved] = useState(false);
  const [wobbleChoice, setWobbleChoice] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('Teldu kubbana og veldu réttu töluna!');
  const [roundDone, setRoundDone] = useState(false);
  const [starsEarned, setStarsEarned] = useState(0);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);

  const speakPrompt = useCallback((q: MathQuestion) => {
    if (q.mode === 'ten-friends') {
      void audioEngine.speak('prompt_ten_friends', `Þú átt ${q.a}. Hvað vantar upp í tíu?`);
    } else {
      void audioEngine.speak('prompt_math', 'Hvað er svarið?');
    }
  }, []);

  useEffect(() => {
    if (!roundDone) {
      const t = window.setTimeout(() => speakPrompt(question), 220);
      return () => window.clearTimeout(t);
    }
  }, [question, roundDone, speakPrompt]);

  const handleRestart = () => {
    setStep(0);
    setRoundDone(false);
    setSolved(false);
    setWobbleChoice(null);
    setNewlyUnlockedIds([]);
    setFeedback('Teldu kubbana og veldu réttu töluna!');
    setQuestion(buildMathQuestion(difficulty));
  };

  const handleChoose = (val: number) => {
    if (solved || roundDone) return;
    const itemKey = `${question.mode}-${question.a}-${question.b}`;

    if (val === question.answer) {
      setSolved(true);
      audioEngine.playSuccess();
      onRecordResult(itemKey, question.promptText.replace('?', String(question.answer)), true);
      const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
      setFeedback(`${praise.text} Svarið er ${question.answer}!`);
      void audioEngine.speak(praise.audioKey, praise.text);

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
          const next = buildMathQuestion(difficulty, itemKey);
          setStep((s) => s + 1);
          setSolved(false);
          setFeedback('Teldu kubbana og veldu réttu töluna!');
          setQuestion(next);
        }
      }, 1050);
    } else {
      audioEngine.playRetry();
      setWobbleChoice(val);
      onRecordResult(itemKey, question.promptText.replace('?', String(question.answer)), false);
      const retry = RETRY_PHRASES[Math.floor(Math.random() * RETRY_PHRASES.length)];
      setFeedback(`${retry.text}`);
      void audioEngine.speak(retry.audioKey, retry.text);
      window.setTimeout(() => setWobbleChoice(null), 350);
    }
  };

  return (
    <GameShell
      title="10-vinir & Kubbareikningur"
      emoji="🧱"
      difficulty={difficulty}
      step={step}
      totalSteps={TOTAL_STEPS}
      roundDone={roundDone}
      starsEarned={starsEarned}
      newlyUnlockedStickerIds={newlyUnlockedIds}
      onBack={onBack}
      onReplayAudio={() => speakPrompt(question)}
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
          gap: '22px',
        }}
      >
        {/* Big Math Expression */}
        <div
          className="font-display tabular-nums"
          style={{
            fontSize: 'clamp(2.3rem, 5vw, 3.3rem)',
            fontWeight: 700,
            padding: '10px 28px',
            borderRadius: '20px',
            backgroundColor: 'var(--bg-linen)',
            border: '2px solid var(--border-soft)',
          }}
        >
          {solved ? question.promptText.replace('?', String(question.answer)) : question.promptText}
        </div>

        {/* Visual Manipulatives Stage */}
        {question.mode === 'ten-friends' && (
          <div
            aria-label={`Tíurammi með ${question.a} kubbum`}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 58px)',
              gap: '10px',
              padding: '16px',
              borderRadius: '22px',
              backgroundColor: 'var(--bg-paper)',
              border: '3px solid var(--sky)',
            }}
          >
            {Array.from({ length: 10 }).map((_, idx) => {
              const isFirst = idx < question.a;
              const isFilledAfterSolve = solved && idx >= question.a;
              return (
                <div
                  key={idx}
                  className={isFilledAfterSolve ? 'animate-pop' : ''}
                  style={{
                    width: '58px',
                    height: '58px',
                    borderRadius: '14px',
                    backgroundColor: isFirst
                      ? 'var(--sky)'
                      : isFilledAfterSolve
                      ? 'var(--amber)'
                      : '#FFFFFF',
                    border: `2px ${isFirst || isFilledAfterSolve ? 'solid' : 'dashed'} ${
                      isFirst ? '#356D8F' : isFilledAfterSolve ? 'var(--amber-dark)' : 'var(--border-soft)'
                    }`,
                    boxShadow: isFirst || isFilledAfterSolve ? '0 3px 0 rgba(44,42,41,0.18)' : 'none',
                  }}
                />
              );
            })}
          </div>
        )}

        {question.mode === 'add' && difficulty <= 2 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', maxWidth: '280px', justifyContent: 'center' }}>
              {Array.from({ length: question.a }).map((_, idx) => (
                <div
                  key={`a-${idx}`}
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--sky)',
                    border: '2px solid #356D8F',
                    boxShadow: '0 3px 0 #356D8F',
                  }}
                />
              ))}
            </div>
            <span className="font-display" style={{ fontSize: '2.2rem', fontWeight: 700 }}>+</span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', maxWidth: '280px', justifyContent: 'center' }}>
              {Array.from({ length: question.b }).map((_, idx) => (
                <div
                  key={`b-${idx}`}
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--amber)',
                    border: '2px solid var(--amber-dark)',
                    boxShadow: '0 3px 0 var(--amber-dark)',
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {question.mode === 'sub' && difficulty <= 2 && (
          <div
            style={{
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
              maxWidth: '340px',
              justifyContent: 'center',
              padding: '14px',
              borderRadius: '18px',
              backgroundColor: 'var(--bg-paper)',
              border: '2px solid var(--border-soft)',
            }}
          >
            {Array.from({ length: question.a }).map((_, idx) => {
              const removed = idx >= question.a - question.b;
              return (
                <div
                  key={idx}
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: removed ? 'var(--coral-light)' : 'var(--sage)',
                    border: `2px ${removed ? 'dashed' : 'solid'} ${removed ? 'var(--coral)' : 'var(--sage-dark)'}`,
                    opacity: removed ? 0.45 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--coral)',
                    fontWeight: 800,
                  }}
                >
                  {removed ? '✕' : ''}
                </div>
              );
            })}
          </div>
        )}

        {/* Stig 3: 10-rod + unit cubes up to 20 */}
        {difficulty === 3 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              flexWrap: 'wrap',
              justifyContent: 'center',
              padding: '14px 20px',
              borderRadius: '20px',
              backgroundColor: 'var(--bg-paper)',
              border: '2px solid var(--border-soft)',
            }}
          >
            {/* First number rendered as 10-rod (if >=10) + units */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {question.a >= 10 && (
                <div
                  title="Tugastika (10)"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 16px)',
                    gap: '3px',
                    padding: '6px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--sky)',
                    border: '2px solid #356D8F',
                  }}
                >
                  {Array.from({ length: 10 }).map((_, i) => (
                    <span key={i} style={{ width: '16px', height: '14px', borderRadius: '3px', backgroundColor: '#E2F0F8' }} />
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', maxWidth: '170px' }}>
                {Array.from({ length: question.a >= 10 ? question.a - 10 : question.a }).map((_, i) => {
                  const isDimmed =
                    question.mode === 'sub' &&
                    question.a >= 10 &&
                    i >= Math.max(0, question.a - 10 - question.b);
                  return (
                    <span
                      key={i}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '7px',
                        backgroundColor: isDimmed ? 'var(--coral-light)' : 'var(--sky)',
                        border: `2px ${isDimmed ? 'dashed' : 'solid'} ${isDimmed ? 'var(--coral)' : '#356D8F'}`,
                        opacity: isDimmed ? 0.5 : 1,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {question.mode === 'add' && (
              <>
                <span className="font-display" style={{ fontSize: '2rem', fontWeight: 700 }}>+</span>
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', maxWidth: '170px' }}>
                  {Array.from({ length: question.b }).map((_, i) => (
                    <span
                      key={i}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '7px',
                        backgroundColor: 'var(--amber)',
                        border: '2px solid var(--amber-dark)',
                      }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <div
          aria-live="polite"
          style={{
            fontSize: '1.15rem',
            fontWeight: 800,
            color: solved ? 'var(--sage-dark)' : 'var(--ink-muted)',
            minHeight: '28px',
            textAlign: 'center',
          }}
        >
          {feedback}
        </div>

        {/* Answer Number Buttons */}
        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center' }}>
          {question.choices.map((choice) => {
            const isCorrectChoice = solved && choice === question.answer;
            const isWobble = wobbleChoice === choice;
            return (
              <button
                key={choice}
                type="button"
                onClick={() => handleChoose(choice)}
                className={`paper-btn font-display tabular-nums ${
                  isCorrectChoice ? 'paper-btn-primary animate-celebrate' : isWobble ? 'animate-wobble' : ''
                }`}
                style={{
                  minWidth: '92px',
                  minHeight: '82px',
                  fontSize: '2.2rem',
                  fontWeight: 700,
                }}
              >
                {choice}
              </button>
            );
          })}
        </div>
      </div>
    </GameShell>
  );
};
