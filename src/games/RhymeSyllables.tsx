import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, Volume2 } from 'lucide-react';
import {
  Difficulty,
  PRAISE_PHRASES,
  RETRY_PHRASES,
  RHYME_PAIRS,
  RhymePair,
  RhymeWord,
  SYLLABLE_WORDS,
  SyllableWord,
} from '../engine/curriculum';
import { audioEngine } from '../engine/audio';
import { GameShell } from '../components/GameShell';

interface RhymeSyllablesProps {
  difficulty: Difficulty;
  onRecordResult: (itemKey: string, label: string, isCorrect: boolean) => void;
  onRoundComplete: (starsEarned: number) => string[];
  onBack: () => void;
  onOpenStickerBook: () => void;
}

type Mode = 'rhyme' | 'syllables';

const TOTAL_STEPS = 5;

const SYLLABLE_PILL_COLORS = [
  { bg: '#E4F0E8', border: '#3B7A57', text: '#2B5C40' },
  { bg: '#E2F0F8', border: '#4A90B8', text: '#295D7A' },
  { bg: '#FDF3DF', border: '#E8A838', text: '#8C5B09' },
  { bg: '#F1EAF7', border: '#7E5A9B', text: '#573B6E' },
];

interface RhymeQuestion {
  pairId: string;
  anchor: RhymeWord;
  target: RhymeWord;
  options: RhymeWord[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRhymeQuestion(difficulty: Difficulty, prevPairId?: string): RhymeQuestion {
  const exactLevel = RHYME_PAIRS.filter((p) => p.level === difficulty && p.id !== prevPairId);
  const upToLevel = RHYME_PAIRS.filter((p) => p.level <= difficulty && p.id !== prevPairId);
  const pool = exactLevel.length > 0 ? exactLevel : upToLevel.length > 0 ? upToLevel : RHYME_PAIRS;
  const pair: RhymePair = pool[Math.floor(Math.random() * pool.length)] ?? RHYME_PAIRS[0];

  const flip = Math.random() < 0.5;
  const anchor = flip ? pair.a : pair.b;
  const target = flip ? pair.b : pair.a;

  const optionCount = difficulty === 3 ? 4 : 3;
  const distractorPool = shuffle(
    RHYME_PAIRS.filter((p) => p.id !== pair.id).flatMap((p) => [p.a, p.b])
  );

  const chosen = new Map<string, RhymeWord>();
  chosen.set(target.word, target);
  for (const cand of distractorPool) {
    if (chosen.size >= optionCount) break;
    if (cand.word !== anchor.word && !chosen.has(cand.word)) {
      chosen.set(cand.word, cand);
    }
  }

  return {
    pairId: pair.id,
    anchor,
    target,
    options: shuffle(Array.from(chosen.values())),
  };
}

function pickSyllableWord(difficulty: Difficulty, prevWord?: string): SyllableWord {
  const levelPool = SYLLABLE_WORDS.filter((w) => w.level === difficulty && w.word !== prevWord);
  const fallback = SYLLABLE_WORDS.filter((w) => w.level === difficulty);
  const pool = levelPool.length > 0 ? levelPool : fallback.length > 0 ? fallback : SYLLABLE_WORDS;
  return pool[Math.floor(Math.random() * pool.length)] ?? SYLLABLE_WORDS[0];
}

export const RhymeSyllables: React.FC<RhymeSyllablesProps> = ({
  difficulty,
  onRecordResult,
  onRoundComplete,
  onBack,
  onOpenStickerBook,
}) => {
  const [mode, setMode] = useState<Mode>('rhyme');
  const [step, setStep] = useState(0);
  const [rhymeQ, setRhymeQ] = useState<RhymeQuestion>(() => buildRhymeQuestion(difficulty));
  const [syllableWord, setSyllableWord] = useState<SyllableWord>(() => pickSyllableWord(difficulty));

  const [dockedWord, setDockedWord] = useState<RhymeWord | null>(null);
  const [wobbleWord, setWobbleWord] = useState<string | null>(null);

  const [claps, setClaps] = useState(0);
  const [drumPulse, setDrumPulse] = useState(false);
  const [wobbleDrum, setWobbleDrum] = useState(false);

  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState('Finndu orðið sem rímar og settu það í vagninn!');
  const [roundDone, setRoundDone] = useState(false);
  const [starsEarned, setStarsEarned] = useState(0);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);

  // Drag-and-drop state for Rhyme train
  const dropRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<{
    word: RhymeWord;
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

  const speakCurrentPrompt = useCallback(() => {
    if (mode === 'rhyme') {
      void audioEngine.speak(rhymeQ.anchor.audioKey, rhymeQ.anchor.word);
    } else {
      void audioEngine.speak(syllableWord.audioKey, syllableWord.word);
    }
  }, [mode, rhymeQ.anchor, syllableWord]);

  useEffect(() => {
    if (!roundDone) {
      const t = window.setTimeout(() => speakCurrentPrompt(), 240);
      return () => window.clearTimeout(t);
    }
  }, [roundDone, speakCurrentPrompt]);

  const advanceOrFinish = useCallback(
    (delayMs: number) => {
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
          setSolved(false);
          setDockedWord(null);
          setClaps(0);
          if (mode === 'rhyme') {
            setRhymeQ((prev) => buildRhymeQuestion(difficulty, prev.pairId));
            setFeedback('Finndu orðið sem rímar og settu það í vagninn!');
          } else {
            setSyllableWord((prev) => pickSyllableWord(difficulty, prev.word));
            setFeedback('Klappaðu á trommuna fyrir hvert atkvæði!');
          }
        }
      }, delayMs);
      timersRef.current.push(t);
    },
    [difficulty, mode, onRoundComplete, step]
  );

  const resetMode = (nextMode: Mode) => {
    clearTimers();
    setMode(nextMode);
    setStep(0);
    setSolved(false);
    setDockedWord(null);
    setWobbleWord(null);
    setClaps(0);
    setRoundDone(false);
    setNewlyUnlockedIds([]);
    setDragState(null);
    if (nextMode === 'rhyme') {
      setRhymeQ(buildRhymeQuestion(difficulty));
      setFeedback('Finndu orðið sem rímar og settu það í vagninn!');
    } else {
      setSyllableWord(pickSyllableWord(difficulty));
      setFeedback('Klappaðu á trommuna fyrir hvert atkvæði!');
    }
  };

  // Mode 1: Rhyme selection
  const handleSelectRhyme = (choice: RhymeWord) => {
    if (solved || roundDone) return;
    if (choice.word === rhymeQ.target.word) {
      setSolved(true);
      setDockedWord(choice);
      audioEngine.playSuccess();
      onRecordResult(
        `rhyme-${rhymeQ.pairId}`,
        `${rhymeQ.anchor.word}/${rhymeQ.target.word}`,
        true
      );
      const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
      setFeedback(`${praise.text} ${rhymeQ.anchor.word} og ${choice.word} ríma!`);
      void audioEngine.speak(choice.audioKey, choice.word);
      advanceOrFinish(1050);
    } else {
      audioEngine.playRetry();
      onRecordResult(
        `rhyme-${rhymeQ.pairId}`,
        `${rhymeQ.anchor.word}/${rhymeQ.target.word}`,
        false
      );
      setWobbleWord(choice.word);
      const retry = RETRY_PHRASES[Math.floor(Math.random() * RETRY_PHRASES.length)];
      setFeedback(`${retry.text} Hlustaðu aftur á „${rhymeQ.anchor.word}“.`);
      void audioEngine.speak(retry.audioKey, retry.text);
      const t = window.setTimeout(() => setWobbleWord(null), 350);
      timersRef.current.push(t);
    }
  };

  const handleOptionPointerDown = (e: React.PointerEvent<HTMLDivElement>, word: RhymeWord) => {
    if (solved || roundDone) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      word,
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

  const handleOptionPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!dragState.moved) {
      handleSelectRhyme(dragState.word);
      setDragState(null);
      return;
    }

    if (dropRef.current) {
      const rect = dropRef.current.getBoundingClientRect();
      if (
        e.clientX >= rect.left - 18 &&
        e.clientX <= rect.right + 18 &&
        e.clientY >= rect.top - 18 &&
        e.clientY <= rect.bottom + 18
      ) {
        handleSelectRhyme(dragState.word);
      }
    }
    setDragState(null);
  };

  // Mode 2: Syllable clapping
  const handleDrumTap = () => {
    if (solved || roundDone) return;
    audioEngine.playDrum();
    setDrumPulse(true);
    setClaps((c) => (c >= 4 ? 1 : c + 1));
    const t = window.setTimeout(() => setDrumPulse(false), 160);
    timersRef.current.push(t);
  };

  const handleCheckSyllables = (countToCheck: number) => {
    if (solved || roundDone || countToCheck <= 0) return;
    const targetCount = syllableWord.syllables.length;
    if (countToCheck === targetCount) {
      setSolved(true);
      setClaps(targetCount);
      audioEngine.playSuccess();
      onRecordResult(`syllable-${syllableWord.word}`, syllableWord.word, true);
      const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
      setFeedback(`${praise.text} „${syllableWord.word}“ hefur ${targetCount} atkvæði!`);
      void audioEngine.speak(praise.audioKey, praise.text);
      advanceOrFinish(1200);
    } else {
      audioEngine.playRetry();
      onRecordResult(`syllable-${syllableWord.word}`, syllableWord.word, false);
      setWobbleDrum(true);
      const retry = RETRY_PHRASES[Math.floor(Math.random() * RETRY_PHRASES.length)];
      setFeedback(`${retry.text} Prófaðu að klappa orðið aftur.`);
      void audioEngine.speak(retry.audioKey, retry.text);
      const t = window.setTimeout(() => setWobbleDrum(false), 340);
      timersRef.current.push(t);
    }
  };

  return (
    <GameShell
      title="Rím-lestin & atkvæði"
      emoji="🥁"
      difficulty={difficulty}
      step={step}
      totalSteps={TOTAL_STEPS}
      roundDone={roundDone}
      starsEarned={starsEarned}
      newlyUnlockedStickerIds={newlyUnlockedIds}
      onBack={onBack}
      onReplayAudio={speakCurrentPrompt}
      onPlayAgain={() => resetMode(mode)}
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
        {/* Mode Segmented Selector */}
        <div
          role="radiogroup"
          aria-label="Velja ham"
          style={{
            display: 'flex',
            gap: '8px',
            backgroundColor: 'var(--bg-linen)',
            padding: '5px',
            borderRadius: '16px',
            border: '2px solid var(--border-soft)',
          }}
        >
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'rhyme'}
            onClick={() => {
              audioEngine.playClick();
              resetMode('rhyme');
            }}
            style={{
              minHeight: '44px',
              padding: '8px 18px',
              borderRadius: '12px',
              fontWeight: 800,
              fontSize: '1rem',
              backgroundColor: mode === 'rhyme' ? 'var(--plum)' : 'transparent',
              color: mode === 'rhyme' ? '#ffffff' : 'var(--ink-primary)',
            }}
          >
            🚂 Rím-lestin
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'syllables'}
            onClick={() => {
              audioEngine.playClick();
              resetMode('syllables');
            }}
            style={{
              minHeight: '44px',
              padding: '8px 18px',
              borderRadius: '12px',
              fontWeight: 800,
              fontSize: '1rem',
              backgroundColor: mode === 'syllables' ? 'var(--plum)' : 'transparent',
              color: mode === 'syllables' ? '#ffffff' : 'var(--ink-primary)',
            }}
          >
            🥁 Klappa atkvæði
          </button>
        </div>

        {mode === 'rhyme' ? (
          <>
            {/* Paper-craft Train */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                padding: '16px 20px',
                borderRadius: '24px',
                backgroundColor: 'var(--plum-light)',
                border: '2px solid var(--plum)',
                width: '100%',
              }}
            >
              {/* Locomotive */}
              <div
                aria-hidden="true"
                style={{
                  fontSize: '3.6rem',
                  lineHeight: 1,
                  paddingRight: '4px',
                }}
              >
                🚂
              </div>

              {/* Coupling */}
              <div style={{ width: '16px', height: '6px', backgroundColor: 'var(--ink-muted)', borderRadius: '3px' }} />

              {/* Anchor Car */}
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  void audioEngine.speak(rhymeQ.anchor.audioKey, rhymeQ.anchor.word);
                }}
                aria-label={`Hlusta á ${rhymeQ.anchor.word}`}
                style={{
                  minWidth: '148px',
                  padding: '12px 18px',
                  borderRadius: '20px',
                  backgroundColor: '#FFFDF8',
                  border: '3px solid var(--plum)',
                  boxShadow: '0 4px 0 var(--plum)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <span style={{ fontSize: '2.8rem', lineHeight: 1 }}>{rhymeQ.anchor.emoji}</span>
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '1.35rem',
                    color: 'var(--ink-primary)',
                  }}
                >
                  {rhymeQ.anchor.word}
                </span>
              </button>

              {/* Coupling */}
              <div style={{ width: '16px', height: '6px', backgroundColor: 'var(--ink-muted)', borderRadius: '3px' }} />

              {/* Target Drop Wagon */}
              <div
                ref={dropRef}
                aria-label={dockedWord ? `Rímorð ${dockedWord.word}` : 'Vagn fyrir rímorð'}
                className={dockedWord ? 'animate-pop' : ''}
                style={{
                  minWidth: '148px',
                  minHeight: '106px',
                  padding: '12px 18px',
                  borderRadius: '20px',
                  backgroundColor: dockedWord ? 'var(--sage)' : '#FFFDF8',
                  border: `3px ${dockedWord ? 'solid' : 'dashed'} ${
                    dockedWord ? 'var(--sage-dark)' : 'var(--plum)'
                  }`,
                  boxShadow: dockedWord ? '0 4px 0 var(--sage-dark)' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  color: dockedWord ? '#ffffff' : 'var(--ink-muted)',
                }}
              >
                {dockedWord ? (
                  <>
                    <span style={{ fontSize: '2.8rem', lineHeight: 1 }}>{dockedWord.emoji}</span>
                    <span
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: '1.35rem',
                      }}
                    >
                      {dockedWord.word}
                    </span>
                  </>
                ) : (
                  <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>? Rímar</span>
                )}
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

            {/* Rhyme Candidate Cards */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '16px',
                justifyContent: 'center',
                width: '100%',
              }}
            >
              {rhymeQ.options.map((opt) => {
                const isDragged = dragState?.word.word === opt.word && dragState.moved;
                const isWobbling = wobbleWord === opt.word;
                const isChosen = dockedWord?.word === opt.word;

                return (
                  <div
                    key={opt.word}
                    role="button"
                    tabIndex={0}
                    onPointerDown={(e) => handleOptionPointerDown(e, opt)}
                    onPointerMove={handleOptionPointerMove}
                    onPointerUp={handleOptionPointerUp}
                    onPointerCancel={() => setDragState(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectRhyme(opt);
                      }
                    }}
                    aria-label={`Velja ${opt.word}`}
                    className={isWobbling ? 'animate-wobble' : ''}
                    style={{
                      position: 'relative',
                      minWidth: '150px',
                      padding: '16px 20px 14px',
                      borderRadius: '22px',
                      backgroundColor: isChosen ? 'var(--sage-light)' : '#FFFDF8',
                      border: `3px solid ${isChosen ? 'var(--sage)' : 'var(--amber)'}`,
                      boxShadow: '0 5px 0 var(--amber-dark), 0 8px 16px rgba(44, 42, 41, 0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                      opacity: isDragged ? 0.3 : 1,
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
                        top: '8px',
                        right: '8px',
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--sky-light)',
                        color: '#295D7A',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Volume2 size={17} />
                    </button>

                    <span style={{ fontSize: '3.2rem', lineHeight: 1 }}>{opt.emoji}</span>
                    <span
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 700,
                        fontSize: '1.45rem',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      {opt.word}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Floating dragged card */}
            {dragState && dragState.moved && (
              <div
                style={{
                  position: 'fixed',
                  left: dragState.x,
                  top: dragState.y,
                  transform: 'translate(-50%, -50%) scale(1.08)',
                  minWidth: '140px',
                  padding: '14px 18px',
                  borderRadius: '20px',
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
                <span style={{ fontSize: '3rem', lineHeight: 1 }}>{dragState.word.emoji}</span>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.35rem' }}>
                  {dragState.word.word}
                </span>
              </div>
            )}
          </>
        ) : (
          /* Mode 2: Syllable Clapping */
          <>
            {/* Picture & Word Card */}
            <button
              type="button"
              onClick={() => {
                audioEngine.playClick();
                void audioEngine.speak(syllableWord.audioKey, syllableWord.word);
              }}
              aria-label={`Hlusta á ${syllableWord.word}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '18px',
                padding: '14px 26px',
                borderRadius: '22px',
                backgroundColor: 'var(--bg-linen)',
                border: '2px solid var(--border-soft)',
              }}
            >
              <span style={{ fontSize: '3.8rem', lineHeight: 1 }}>{syllableWord.emoji}</span>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                {solved ? (
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {syllableWord.syllables.map((syl, idx) => {
                      const pal = SYLLABLE_PILL_COLORS[idx % SYLLABLE_PILL_COLORS.length];
                      return (
                        <span
                          key={idx}
                          className="animate-pop"
                          style={{
                            padding: '4px 12px',
                            borderRadius: '12px',
                            backgroundColor: pal.bg,
                            border: `2px solid ${pal.border}`,
                            color: pal.text,
                            fontFamily: 'var(--font-display)',
                            fontWeight: 700,
                            fontSize: '1.5rem',
                          }}
                        >
                          {syl}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    {syllableWord.word}
                  </span>
                )}
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--sky)' }}>
                  🔊 Smelltu til að hlusta
                </span>
              </div>
            </button>

            {/* Drum + Beat Dots */}
            <div
              className={wobbleDrum ? 'animate-wobble' : ''}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <button
                type="button"
                onClick={handleDrumTap}
                aria-label="Klappa á trommuna"
                style={{
                  minWidth: '210px',
                  minHeight: '86px',
                  padding: '14px 28px',
                  borderRadius: '26px',
                  backgroundColor: 'var(--amber)',
                  border: '3px solid var(--amber-dark)',
                  boxShadow: drumPulse
                    ? '0 2px 0 var(--amber-dark)'
                    : '0 7px 0 var(--amber-dark), 0 12px 20px rgba(232, 168, 56, 0.25)',
                  transform: drumPulse ? 'translateY(4px) scale(0.97)' : 'translateY(0)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '1.55rem',
                  color: 'var(--ink-primary)',
                  transition: 'transform 100ms var(--ease-snappy), box-shadow 100ms var(--ease-snappy)',
                }}
              >
                <span style={{ fontSize: '2.3rem', lineHeight: 1 }} aria-hidden="true">
                  🥁
                </span>
                <span>Klappa!</span>
              </button>

              {/* Visual Beat Dots + Reset */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }} aria-label={`Klöpp: ${claps}`}>
                  {[1, 2, 3, 4].map((dot) => {
                    const active = dot <= claps;
                    return (
                      <span
                        key={dot}
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          backgroundColor: active ? 'var(--plum)' : 'var(--bg-linen)',
                          border: `2px solid ${active ? 'var(--plum)' : 'var(--border-soft)'}`,
                          transform: active ? 'scale(1.12)' : 'scale(1)',
                          transition: 'transform 140ms var(--ease-snappy), background-color 140ms var(--ease-snappy)',
                        }}
                      />
                    );
                  })}
                </div>

                {claps > 0 && !solved && (
                  <button
                    type="button"
                    className="paper-btn"
                    onClick={() => {
                      audioEngine.playClick();
                      setClaps(0);
                    }}
                    aria-label="Núllstilla klöpp"
                    style={{ minHeight: '40px', minWidth: '40px', padding: '6px 10px' }}
                  >
                    <RotateCcw size={18} />
                  </button>
                )}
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

            {/* Number Quick-Select + Athuga Button */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {[1, 2, 3, 4].map((n) => {
                const selected = claps === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      if (solved || roundDone) return;
                      audioEngine.playDrum();
                      setClaps(n);
                      handleCheckSyllables(n);
                    }}
                    aria-label={`${n} atkvæði`}
                    style={{
                      width: '66px',
                      height: '66px',
                      borderRadius: '18px',
                      backgroundColor: selected ? 'var(--plum-light)' : '#FFFDF8',
                      border: `3px solid ${selected ? 'var(--plum)' : 'var(--border-soft)'}`,
                      boxShadow: `0 4px 0 ${selected ? 'var(--plum)' : 'var(--border-soft)'}`,
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: '1.7rem',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    {n}
                  </button>
                );
              })}

              <button
                type="button"
                className="paper-btn paper-btn-primary"
                disabled={claps === 0 || solved}
                onClick={() => handleCheckSyllables(claps)}
                style={{
                  minHeight: '66px',
                  padding: '12px 22px',
                  fontSize: '1.15rem',
                  opacity: claps === 0 || solved ? 0.55 : 1,
                }}
              >
                <Check size={22} />
                <span>Athuga!</span>
              </button>
            </div>
          </>
        )}
      </div>
    </GameShell>
  );
};
