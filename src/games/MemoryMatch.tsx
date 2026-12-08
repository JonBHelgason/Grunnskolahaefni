import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Difficulty,
  ICELANDIC_ALPHABET,
  NUMBER_WORDS,
  WORDS,
} from '../engine/curriculum';
import { audioEngine } from '../engine/audio';
import { GameShell } from '../components/GameShell';

interface MemoryMatchProps {
  difficulty: Difficulty;
  onRecordResult: (itemKey: string, label: string, isCorrect: boolean) => void;
  onRoundComplete: (starsEarned: number) => string[];
  onBack: () => void;
  onOpenStickerBook: () => void;
}

type MemoryTheme = 'letters' | 'numbers' | 'words';

interface MemoryCard {
  uid: string;
  pairId: string;
  pairLabel: string;
  kind: 'text' | 'emoji' | 'dots';
  display: string;
  dotCount?: number;
  audioKey: string;
  spokenText: string;
}

const THEME_OPTIONS: { id: MemoryTheme; label: string }[] = [
  { id: 'letters', label: 'Aa Stafir' },
  { id: 'numbers', label: '🎲 Tölur' },
  { id: 'words', label: '🖼️ Mynd & orð' },
];

const DOT_POSITIONS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[28, 22], [72, 22], [28, 50], [72, 50], [28, 78], [72, 78]],
  7: [[25, 20], [75, 20], [25, 50], [50, 50], [75, 50], [25, 80], [75, 80]],
  8: [[25, 18], [50, 18], [75, 18], [25, 50], [75, 50], [25, 82], [50, 82], [75, 82]],
  9: [[24, 20], [50, 20], [76, 20], [24, 50], [50, 50], [76, 50], [24, 80], [50, 80], [76, 80]],
};

const DotPatternSvg: React.FC<{ count: number }> = ({ count }) => {
  const dots = DOT_POSITIONS[count] ?? DOT_POSITIONS[1];
  return (
    <svg
      viewBox="0 0 100 100"
      aria-label={`${count} punktar`}
      style={{ width: '64px', height: '64px', display: 'block' }}
    >
      <rect
        x="6"
        y="6"
        width="88"
        height="88"
        rx="18"
        fill="#FFFDF8"
        stroke="#4A90B8"
        strokeWidth="4"
      />
      {dots.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="9" fill="#2C2A29" />
      ))}
    </svg>
  );
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildDeck(difficulty: Difficulty, theme: MemoryTheme): { cards: MemoryCard[]; pairCount: number } {
  const pairCount = difficulty === 1 ? 3 : difficulty === 2 ? 4 : 6;
  const cards: MemoryCard[] = [];

  if (theme === 'letters') {
    let pool = ICELANDIC_ALPHABET;
    if (difficulty === 1) {
      pool = ICELANDIC_ALPHABET.filter((l) => !l.isSpecial);
    } else if (difficulty === 3) {
      const priority = ICELANDIC_ALPHABET.filter(
        (l) => l.isSpecial || ['B', 'D', 'P', 'M', 'N', 'K', 'G'].includes(l.upper)
      );
      pool = priority.length >= pairCount ? priority : ICELANDIC_ALPHABET;
    }

    const picked = shuffle(pool).slice(0, pairCount);
    picked.forEach((letter) => {
      const charKey = letter.audioKey.replace('letter_', 'char_');
      const pairId = `letter-${letter.upper}`;
      const pairLabel = `${letter.upper}/${letter.lower}`;
      cards.push(
        {
          uid: `${pairId}-upper-${Math.random().toString(36).slice(2, 6)}`,
          pairId,
          pairLabel,
          kind: 'text',
          display: letter.upper,
          audioKey: charKey,
          spokenText: letter.upper,
        },
        {
          uid: `${pairId}-lower-${Math.random().toString(36).slice(2, 6)}`,
          pairId,
          pairLabel,
          kind: 'text',
          display: letter.lower,
          audioKey: charKey,
          spokenText: letter.upper,
        }
      );
    });
  } else if (theme === 'numbers') {
    const maxNum = difficulty === 3 ? 9 : 6;
    const nums = shuffle(Array.from({ length: maxNum }, (_, i) => i + 1)).slice(0, pairCount);
    nums.forEach((n) => {
      const wordInfo = NUMBER_WORDS[n] ?? { text: String(n), audioKey: `num_${n}` };
      const pairId = `num-${n}`;
      const pairLabel = String(n);
      cards.push(
        {
          uid: `${pairId}-digit-${Math.random().toString(36).slice(2, 6)}`,
          pairId,
          pairLabel,
          kind: 'text',
          display: String(n),
          audioKey: wordInfo.audioKey,
          spokenText: wordInfo.text,
        },
        {
          uid: `${pairId}-dots-${Math.random().toString(36).slice(2, 6)}`,
          pairId,
          pairLabel,
          kind: 'dots',
          display: String(n),
          dotCount: n,
          audioKey: wordInfo.audioKey,
          spokenText: wordInfo.text,
        }
      );
    });
  } else {
    const levelWords = WORDS.filter((w) => w.level <= difficulty);
    const preferred = WORDS.filter((w) => w.level === difficulty);
    const pool = preferred.length >= pairCount ? preferred : levelWords;
    const picked = shuffle(pool).slice(0, pairCount);
    picked.forEach((w) => {
      const pairId = `word-${w.word}`;
      cards.push(
        {
          uid: `${pairId}-emoji-${Math.random().toString(36).slice(2, 6)}`,
          pairId,
          pairLabel: w.word,
          kind: 'emoji',
          display: w.emoji,
          audioKey: w.audioKey,
          spokenText: w.word,
        },
        {
          uid: `${pairId}-text-${Math.random().toString(36).slice(2, 6)}`,
          pairId,
          pairLabel: w.word,
          kind: 'text',
          display: w.word,
          audioKey: w.audioKey,
          spokenText: w.word,
        }
      );
    });
  }

  return { cards: shuffle(cards), pairCount };
}

export const MemoryMatch: React.FC<MemoryMatchProps> = ({
  difficulty,
  onRecordResult,
  onRoundComplete,
  onBack,
  onOpenStickerBook,
}) => {
  const [theme, setTheme] = useState<MemoryTheme>('words');
  const [{ cards, pairCount }, setDeck] = useState(() => buildDeck(difficulty, 'words'));
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState('Snúðu tveimur spilum við og finndu pörin!');
  const [roundDone, setRoundDone] = useState(false);
  const [starsEarned, setStarsEarned] = useState(0);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void audioEngine.speak('prompt_memory', 'Finndu pörin sem passa saman!');
    }, 240);
    return () => window.clearTimeout(t);
  }, []);

  const resetBoard = useCallback(
    (nextTheme: MemoryTheme) => {
      clearTimers();
      setTheme(nextTheme);
      setDeck(buildDeck(difficulty, nextTheme));
      setFlippedUids([]);
      setMatchedPairIds([]);
      setChecking(false);
      setRoundDone(false);
      setNewlyUnlockedIds([]);
      setFeedback('Snúðu tveimur spilum við og finndu pörin!');
    },
    [clearTimers, difficulty]
  );

  const handleCardClick = (card: MemoryCard) => {
    if (checking || roundDone) return;
    if (flippedUids.includes(card.uid) || matchedPairIds.includes(card.pairId)) return;

    audioEngine.playPop();
    void audioEngine.speak(card.audioKey, card.spokenText);

    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length < 2) return;

    const first = cards.find((c) => c.uid === nextFlipped[0]);
    const second = card;
    if (!first) return;

    setChecking(true);

    if (first.pairId === second.pairId) {
      const nextMatched = [...matchedPairIds, first.pairId];
      const matchTimer = window.setTimeout(() => {
        audioEngine.playSuccess();
        onRecordResult(first.pairId, first.pairLabel, true);
        setMatchedPairIds(nextMatched);
        setFlippedUids([]);
        setChecking(false);
        setFeedback(`Flott par: ${first.pairLabel}!`);

        if (nextMatched.length >= pairCount) {
          const doneTimer = window.setTimeout(() => {
            const earned = 3;
            const unlocked = onRoundComplete(earned);
            setStarsEarned(earned);
            setNewlyUnlockedIds(unlocked);
            setRoundDone(true);
            audioEngine.playFanfare();
            void audioEngine.speak('round_done', 'Frábær umferð!');
          }, 550);
          timersRef.current.push(doneTimer);
        }
      }, 450);
      timersRef.current.push(matchTimer);
    } else {
      onRecordResult(first.pairId, first.pairLabel, false);
      const mismatchTimer = window.setTimeout(() => {
        audioEngine.playRetry();
        setFlippedUids([]);
        setChecking(false);
        setFeedback('Næstum því — reyndu annað par!');
      }, 850);
      timersRef.current.push(mismatchTimer);
    }
  };

  const columns = difficulty === 1 ? 3 : 4;

  return (
    <GameShell
      title="Samstæðuspil"
      emoji="🃏"
      difficulty={difficulty}
      step={matchedPairIds.length}
      totalSteps={pairCount}
      roundDone={roundDone}
      starsEarned={starsEarned}
      newlyUnlockedStickerIds={newlyUnlockedIds}
      onBack={onBack}
      onReplayAudio={() => void audioEngine.speak('prompt_memory', 'Finndu pörin sem passa saman!')}
      onPlayAgain={() => resetBoard(theme)}
      onOpenStickerBook={onOpenStickerBook}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '860px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        {/* Theme Selector */}
        <div
          role="radiogroup"
          aria-label="Þema í samstæðuspili"
          style={{
            display: 'flex',
            gap: '8px',
            backgroundColor: 'var(--bg-linen)',
            padding: '5px',
            borderRadius: '16px',
            border: '2px solid var(--border-soft)',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          {THEME_OPTIONS.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  audioEngine.playClick();
                  resetBoard(opt.id);
                }}
                style={{
                  minHeight: '44px',
                  padding: '8px 16px',
                  borderRadius: '12px',
                  fontWeight: 800,
                  fontSize: '0.98rem',
                  backgroundColor: active ? 'var(--amber)' : 'transparent',
                  color: 'var(--ink-primary)',
                  boxShadow: active ? '0 2px 0 var(--amber-dark)' : 'none',
                  transition: 'background-color 140ms var(--ease-snappy)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Card Grid */}
        <div
          style={{
            width: '100%',
            maxWidth: columns === 3 ? '540px' : '700px',
            display: 'grid',
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            gap: 'clamp(10px, 1.5vw, 16px)',
          }}
        >
          {cards.map((card) => {
            const isMatched = matchedPairIds.includes(card.pairId);
            const isFlipped = isMatched || flippedUids.includes(card.uid);

            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleCardClick(card)}
                aria-label={isFlipped ? `Spil ${card.spokenText}` : 'Lokað spil'}
                aria-pressed={isFlipped}
                className={isMatched ? 'animate-pop' : ''}
                style={{
                  height: difficulty === 3 ? 'clamp(96px, 14vh, 122px)' : 'clamp(112px, 18vh, 152px)',
                  minHeight: '88px',
                  borderRadius: '20px',
                  backgroundColor: isMatched
                    ? 'var(--sage-light)'
                    : isFlipped
                    ? '#FFFDF8'
                    : '#FDF3DF',
                  border: `3px solid ${
                    isMatched
                      ? 'var(--sage)'
                      : isFlipped
                      ? 'var(--sky)'
                      : 'var(--amber)'
                  }`,
                  boxShadow: isMatched
                    ? '0 3px 0 var(--sage)'
                    : isFlipped
                    ? '0 4px 0 var(--sky)'
                    : '0 5px 0 var(--amber-dark), 0 8px 16px rgba(44, 42, 41, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '8px',
                  transition: 'transform 150ms var(--ease-snappy), background-color 180ms var(--ease-snappy)',
                }}
              >
                {!isFlipped ? (
                  <span
                    aria-hidden="true"
                    style={{
                      fontSize: '2.1rem',
                      color: 'var(--amber-dark)',
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                    }}
                  >
                    ⭐
                  </span>
                ) : card.kind === 'dots' && card.dotCount ? (
                  <DotPatternSvg count={card.dotCount} />
                ) : card.kind === 'emoji' ? (
                  <span style={{ fontSize: 'clamp(2.4rem, 4.5vw, 3.4rem)', lineHeight: 1 }}>
                    {card.display}
                  </span>
                ) : (
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize:
                        card.display.length > 4
                          ? 'clamp(1.1rem, 2.2vw, 1.45rem)'
                          : card.display.length > 2
                          ? 'clamp(1.35rem, 2.6vw, 1.8rem)'
                          : 'clamp(2rem, 3.8vw, 2.8rem)',
                      color: isMatched ? 'var(--sage-dark)' : 'var(--ink-primary)',
                      lineHeight: 1.1,
                      wordBreak: 'break-word',
                    }}
                  >
                    {card.display}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Feedback */}
        <div
          aria-live="polite"
          style={{
            fontSize: '1.1rem',
            fontWeight: 800,
            color: matchedPairIds.length > 0 ? 'var(--sage-dark)' : 'var(--ink-muted)',
            minHeight: '26px',
            textAlign: 'center',
          }}
        >
          {feedback}
        </div>
      </div>
    </GameShell>
  );
};
