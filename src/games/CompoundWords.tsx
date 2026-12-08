import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, Volume2 } from 'lucide-react';
import {
  COMPOUND_WORDS,
  CompoundPart,
  CompoundWordItem,
  Difficulty,
  PRAISE_PHRASES,
  RETRY_PHRASES,
} from '../engine/curriculum';
import { audioEngine } from '../engine/audio';
import { GameShell } from '../components/GameShell';

interface CompoundWordsProps {
  difficulty: Difficulty;
  onRecordResult: (itemKey: string, label: string, isCorrect: boolean) => void;
  onRoundComplete: (starsEarned: number) => string[];
  onBack: () => void;
  onOpenStickerBook: () => void;
}

const TOTAL_STEPS = 5;

interface CompoundQuestion {
  item: CompoundWordItem;
  options: CompoundPart[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestion(difficulty: Difficulty, prevId?: string): CompoundQuestion {
  const exactPool = COMPOUND_WORDS.filter((w) => w.level === difficulty && w.id !== prevId);
  const fallbackPool = COMPOUND_WORDS.filter((w) => w.level <= difficulty && w.id !== prevId);
  const pool = exactPool.length > 0 ? exactPool : fallbackPool.length > 0 ? fallbackPool : COMPOUND_WORDS;
  const item = pool[Math.floor(Math.random() * pool.length)] ?? COMPOUND_WORDS[0];

  if (difficulty === 1) {
    const distractors = shuffle(
      COMPOUND_WORDS.filter((w) => w.id !== item.id).map((w) => w.result)
    ).slice(0, 2);
    return {
      item,
      options: shuffle([item.result, ...distractors]),
    };
  }

  if (difficulty === 2) {
    const distractorParts = shuffle(
      COMPOUND_WORDS.filter((w) => w.id !== item.id && w.part2.word !== item.part2.word).map(
        (w) => w.part2
      )
    );
    const chosen = new Map<string, CompoundPart>();
    chosen.set(item.part2.word, item.part2);
    for (const part of distractorParts) {
      if (chosen.size >= 4) break;
      chosen.set(part.word, part);
    }
    return {
      item,
      options: shuffle(Array.from(chosen.values())),
    };
  }

  // Stig 3: 5 ingredient parts (part1 + part2 + 3 distractors)
  const distractorParts = shuffle(
    COMPOUND_WORDS.filter((w) => w.id !== item.id).flatMap((w) => [w.part1, w.part2])
  );
  const chosen = new Map<string, CompoundPart>();
  chosen.set(item.part1.word, item.part1);
  chosen.set(item.part2.word, item.part2);
  for (const part of distractorParts) {
    if (chosen.size >= 5) break;
    if (!chosen.has(part.word)) {
      chosen.set(part.word, part);
    }
  }

  return {
    item,
    options: shuffle(Array.from(chosen.values())),
  };
}

export const CompoundWords: React.FC<CompoundWordsProps> = ({
  difficulty,
  onRecordResult,
  onRoundComplete,
  onBack,
  onOpenStickerBook,
}) => {
  const [step, setStep] = useState(0);
  const [question, setQuestion] = useState<CompoundQuestion>(() => buildQuestion(difficulty));
  const [slot1, setSlot1] = useState<CompoundPart | null>(null);
  const [slot2, setSlot2] = useState<CompoundPart | null>(null);
  const [solved, setSolved] = useState(false);
  const [wobble, setWobble] = useState(false);
  const [feedback, setFeedback] = useState('Blandaðu orðunum saman í töfrapottinum!');
  const [roundDone, setRoundDone] = useState(false);
  const [starsEarned, setStarsEarned] = useState(0);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);

  const dropRef1 = useRef<HTMLButtonElement | null>(null);
  const dropRef2 = useRef<HTMLButtonElement | null>(null);
  const cauldronDropRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<{
    part: CompoundPart;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const speakPrompt = useCallback(() => {
    if (difficulty === 1) {
      void audioEngine.speak('prompt_compound', 'Hvaða samsetta orð kemur úr töfrapottinum?');
    } else {
      void audioEngine.speak(question.item.result.audioKey, question.item.result.word);
    }
  }, [difficulty, question.item]);

  useEffect(() => {
    if (!roundDone) {
      const t = window.setTimeout(() => speakPrompt(), 220);
      return () => window.clearTimeout(t);
    }
  }, [roundDone, speakPrompt]);

  const handleSuccess = useCallback(
    (item: CompoundWordItem) => {
      setSolved(true);
      audioEngine.playMagic();
      onRecordResult(`compound-${item.id}`, item.result.word, true);
      const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
      setFeedback(`${praise.text} ${item.part1.word} + ${item.part2.word} = ${item.result.word}!`);
      void audioEngine.speak(item.result.audioKey, item.result.word);

      const t = window.setTimeout(() => {
        if (step + 1 >= TOTAL_STEPS) {
          const earned = 3;
          const unlocked = onRoundComplete(earned);
          setStarsEarned(earned);
          setNewlyUnlockedIds(unlocked);
          setRoundDone(true);
          audioEngine.playFanfare();
          void audioEngine.speak('round_done', 'Frábær umferð!');
        } else {
          setStep((s) => s + 1);
          setSlot1(null);
          setSlot2(null);
          setSolved(false);
          setQuestion(buildQuestion(difficulty, item.id));
          setFeedback('Blandaðu orðunum saman í töfrapottinum!');
        }
      }, 1250);
      timersRef.current.push(t);
    },
    [difficulty, onRecordResult, onRoundComplete, step]
  );

  const handleWrong = useCallback(
    (item: CompoundWordItem) => {
      audioEngine.playRetry();
      onRecordResult(`compound-${item.id}`, item.result.word, false);
      setWobble(true);
      const retry = RETRY_PHRASES[Math.floor(Math.random() * RETRY_PHRASES.length)];
      setFeedback(`${retry.text} Prófaðu annað hráefni í pottinn.`);
      void audioEngine.speak(retry.audioKey, retry.text);
      const t = window.setTimeout(() => setWobble(false), 360);
      timersRef.current.push(t);
    },
    [onRecordResult]
  );

  const handleChooseOption = (part: CompoundPart, targetSlot?: 1 | 2) => {
    if (solved || roundDone) return;
    const item = question.item;

    if (difficulty === 1) {
      if (part.word === item.result.word) {
        setSlot1(part);
        handleSuccess(item);
      } else {
        handleWrong(item);
      }
      return;
    }

    if (difficulty === 2) {
      if (part.word === item.part2.word) {
        setSlot2(part);
        handleSuccess(item);
      } else {
        handleWrong(item);
      }
      return;
    }

    // Stig 3: fill slot 1 & slot 2
    if (slot1?.word === part.word || slot2?.word === part.word) return;

    audioEngine.playPop();
    void audioEngine.speak(part.audioKey, part.word);

    let next1 = slot1;
    let next2 = slot2;
    if (targetSlot === 1 && !next1) {
      next1 = part;
    } else if (targetSlot === 2 && !next2) {
      next2 = part;
    } else if (!next1) {
      next1 = part;
    } else if (!next2) {
      next2 = part;
    } else {
      return;
    }

    setSlot1(next1);
    setSlot2(next2);

    if (next1 && next2) {
      if (next1.word === item.part1.word && next2.word === item.part2.word) {
        handleSuccess(item);
      } else {
        handleWrong(item);
        const resetTimer = window.setTimeout(() => {
          setSlot1(null);
          setSlot2(null);
        }, 550);
        timersRef.current.push(resetTimer);
      }
    }
  };

  const handleOptionPointerDown = (e: React.PointerEvent<HTMLDivElement>, part: CompoundPart) => {
    if (solved || roundDone) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      part,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    });
  };

  const handleOptionPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    setDragState({
      ...dragState,
      x: e.clientX,
      y: e.clientY,
      moved: dragState.moved || dist > 10,
    });
  };

  const isInside = (el: HTMLElement | null, x: number, y: number): boolean => {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return x >= rect.left - 16 && x <= rect.right + 16 && y >= rect.top - 16 && y <= rect.bottom + 16;
  };

  const handleOptionPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!dragState.moved) {
      handleChooseOption(dragState.part);
      setDragState(null);
      return;
    }

    if (difficulty === 3) {
      if (isInside(dropRef1.current, e.clientX, e.clientY)) {
        handleChooseOption(dragState.part, 1);
      } else if (isInside(dropRef2.current, e.clientX, e.clientY)) {
        handleChooseOption(dragState.part, 2);
      } else if (isInside(cauldronDropRef.current, e.clientX, e.clientY)) {
        handleChooseOption(dragState.part);
      }
    } else if (
      isInside(cauldronDropRef.current, e.clientX, e.clientY) ||
      isInside(dropRef2.current, e.clientX, e.clientY)
    ) {
      handleChooseOption(dragState.part);
    }

    setDragState(null);
  };

  const handleRestart = () => {
    clearTimers();
    setStep(0);
    setSlot1(null);
    setSlot2(null);
    setSolved(false);
    setRoundDone(false);
    setNewlyUnlockedIds([]);
    setQuestion(buildQuestion(difficulty));
    setFeedback('Blandaðu orðunum saman í töfrapottinum!');
  };

  const { item } = question;

  return (
    <GameShell
      title="Samsett orð"
      emoji="🪄"
      difficulty={difficulty}
      step={step}
      totalSteps={TOTAL_STEPS}
      roundDone={roundDone}
      starsEarned={starsEarned}
      newlyUnlockedStickerIds={newlyUnlockedIds}
      onBack={onBack}
      onReplayAudio={speakPrompt}
      onPlayAgain={handleRestart}
      onOpenStickerBook={onOpenStickerBook}
    >
      <div
        className="drag-surface"
        style={{
          width: '100%',
          maxWidth: '880px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        {/* Magic Cauldron Stage */}
        <div
          ref={cauldronDropRef}
          className={wobble ? 'animate-wobble' : ''}
          style={{
            width: '100%',
            padding: '18px 22px',
            borderRadius: '26px',
            backgroundColor: solved ? 'var(--sage-light)' : 'var(--plum-light)',
            border: `3px solid ${solved ? 'var(--sage)' : 'var(--plum)'}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          {/* Target picture clue on Stig 2 & 3 */}
          {difficulty >= 2 && !solved && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playClick();
                void audioEngine.speak(item.result.audioKey, item.result.word);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '12px',
                padding: '8px 18px',
                borderRadius: '18px',
                backgroundColor: '#FFFDF8',
                border: '2px solid var(--border-soft)',
              }}
            >
              <span style={{ fontSize: '2.8rem', lineHeight: 1 }}>{item.result.emoji}</span>
              <span style={{ fontWeight: 800, color: 'var(--sky)' }}>
                <Volume2 size={18} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                Hlusta á orðið
              </span>
            </button>
          )}

          {/* Equation Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            {/* Slot 1 / Part 1 */}
            {difficulty <= 2 ? (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  void audioEngine.speak(item.part1.audioKey, item.part1.word);
                }}
                style={{
                  minWidth: '122px',
                  padding: '10px 14px',
                  borderRadius: '18px',
                  backgroundColor: '#FFFDF8',
                  border: '2px solid var(--plum)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px',
                }}
              >
                <span style={{ fontSize: '2.4rem', lineHeight: 1 }}>{item.part1.emoji}</span>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.15rem' }}>
                  {item.part1.word}
                </span>
              </button>
            ) : (
              <button
                ref={dropRef1}
                type="button"
                onClick={() => {
                  if (!solved && slot1) {
                    audioEngine.playClick();
                    setSlot1(null);
                  }
                }}
                style={{
                  minWidth: '126px',
                  minHeight: '86px',
                  padding: '10px 14px',
                  borderRadius: '18px',
                  backgroundColor: slot1 ? '#FFFDF8' : 'rgba(255,253,248,0.6)',
                  border: `3px ${slot1 ? 'solid' : 'dashed'} var(--plum)`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '2px',
                }}
              >
                {slot1 ? (
                  <>
                    <span style={{ fontSize: '2.2rem', lineHeight: 1 }}>{slot1.emoji}</span>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>
                      {slot1.word}
                    </span>
                  </>
                ) : (
                  <span style={{ fontWeight: 800, color: 'var(--ink-muted)' }}>? Fyrri hluti</span>
                )}
              </button>
            )}

            <span style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--plum)' }}>+</span>

            {/* Slot 2 / Part 2 */}
            {difficulty === 1 ? (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  void audioEngine.speak(item.part2.audioKey, item.part2.word);
                }}
                style={{
                  minWidth: '122px',
                  padding: '10px 14px',
                  borderRadius: '18px',
                  backgroundColor: '#FFFDF8',
                  border: '2px solid var(--plum)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px',
                }}
              >
                <span style={{ fontSize: '2.4rem', lineHeight: 1 }}>{item.part2.emoji}</span>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.15rem' }}>
                  {item.part2.word}
                </span>
              </button>
            ) : (
              <button
                ref={dropRef2}
                type="button"
                onClick={() => {
                  if (!solved && difficulty === 3 && slot2) {
                    audioEngine.playClick();
                    setSlot2(null);
                  }
                }}
                style={{
                  minWidth: '126px',
                  minHeight: '86px',
                  padding: '10px 14px',
                  borderRadius: '18px',
                  backgroundColor: slot2 ? '#FFFDF8' : 'rgba(255,253,248,0.6)',
                  border: `3px ${slot2 ? 'solid' : 'dashed'} var(--plum)`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '2px',
                }}
              >
                {slot2 ? (
                  <>
                    <span style={{ fontSize: '2.2rem', lineHeight: 1 }}>{slot2.emoji}</span>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>
                      {slot2.word}
                    </span>
                  </>
                ) : (
                  <span style={{ fontWeight: 800, color: 'var(--ink-muted)' }}>? Seinni hluti</span>
                )}
              </button>
            )}

            <span style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--plum)' }}>=</span>

            {/* Cauldron Result */}
            <div
              className={solved ? 'animate-pop' : ''}
              style={{
                minWidth: '154px',
                minHeight: '90px',
                padding: '10px 16px',
                borderRadius: '22px',
                backgroundColor: solved ? 'var(--sage)' : '#3D314A',
                border: `3px solid ${solved ? 'var(--sage-dark)' : '#2C2236'}`,
                color: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                boxShadow: '0 5px 0 rgba(44, 42, 41, 0.2)',
              }}
            >
              {solved ? (
                <>
                  <span style={{ fontSize: '2.6rem', lineHeight: 1 }}>{item.result.emoji}</span>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem' }}>
                    {item.result.word}
                  </span>
                </>
              ) : (
                <>
                  <span style={{ fontSize: '2.1rem', lineHeight: 1 }}>🪄🍲</span>
                  <span style={{ fontWeight: 800, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Sparkles size={15} /> Töfrapottur
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Feedback */}
        <div
          aria-live="polite"
          style={{
            fontSize: '1.1rem',
            fontWeight: 800,
            color: solved ? 'var(--sage-dark)' : 'var(--ink-muted)',
            minHeight: '26px',
            textAlign: 'center',
          }}
        >
          {feedback}
        </div>

        {/* Candidate Cards */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '14px',
            justifyContent: 'center',
            width: '100%',
          }}
        >
          {question.options.map((opt) => {
            const isUsed =
              difficulty === 3 && (slot1?.word === opt.word || slot2?.word === opt.word);
            const isDragged = dragState?.part.word === opt.word && dragState.moved;

            return (
              <div
                key={opt.word}
                role="button"
                tabIndex={isUsed ? -1 : 0}
                onPointerDown={(e) => {
                  if (!isUsed) handleOptionPointerDown(e, opt);
                }}
                onPointerMove={handleOptionPointerMove}
                onPointerUp={handleOptionPointerUp}
                onPointerCancel={() => setDragState(null)}
                onKeyDown={(e) => {
                  if (!isUsed && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleChooseOption(opt);
                  }
                }}
                aria-label={`Velja ${opt.word}`}
                style={{
                  position: 'relative',
                  minWidth: '146px',
                  padding: '14px 18px',
                  borderRadius: '20px',
                  backgroundColor: isUsed ? 'var(--bg-linen)' : '#FFFDF8',
                  border: `3px solid ${isUsed ? 'var(--border-soft)' : 'var(--coral)'}`,
                  boxShadow: isUsed
                    ? 'none'
                    : '0 5px 0 #B34D36, 0 8px 16px rgba(44, 42, 41, 0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: isUsed ? 'default' : 'pointer',
                  opacity: isUsed ? 0.35 : isDragged ? 0.3 : 1,
                  touchAction: 'none',
                }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    audioEngine.playClick();
                    void audioEngine.speak(opt.audioKey, opt.word);
                  }}
                  aria-label={`Hlusta á ${opt.word}`}
                  style={{
                    position: 'absolute',
                    top: '6px',
                    right: '6px',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--sky-light)',
                    color: '#295D7A',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Volume2 size={16} />
                </button>

                <span style={{ fontSize: '2.9rem', lineHeight: 1 }}>{opt.emoji}</span>
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '1.25rem',
                    color: 'var(--ink-primary)',
                  }}
                >
                  {opt.word}
                </span>
              </div>
            );
          })}
        </div>

        {/* Floating Dragged Card */}
        {dragState && dragState.moved && (
          <div
            style={{
              position: 'fixed',
              left: dragState.x,
              top: dragState.y,
              transform: 'translate(-50%, -50%) scale(1.08)',
              minWidth: '136px',
              padding: '12px 16px',
              borderRadius: '18px',
              backgroundColor: 'var(--amber-light)',
              border: '3px solid var(--amber-dark)',
              boxShadow: '0 14px 28px rgba(44, 42, 41, 0.24)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              pointerEvents: 'none',
              zIndex: 50,
            }}
          >
            <span style={{ fontSize: '2.8rem', lineHeight: 1 }}>{dragState.part.emoji}</span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem' }}>
              {dragState.part.word}
            </span>
          </div>
        )}
      </div>
    </GameShell>
  );
};
