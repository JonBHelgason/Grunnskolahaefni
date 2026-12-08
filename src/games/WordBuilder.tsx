import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Volume2 } from 'lucide-react';
import {
  Difficulty,
  ICELANDIC_ALPHABET,
  PRAISE_PHRASES,
  RETRY_PHRASES,
  WORDS,
  WordItem,
} from '../engine/curriculum';
import { audioEngine } from '../engine/audio';
import { GameShell } from '../components/GameShell';

interface WordBuilderProps {
  difficulty: Difficulty;
  onRecordResult: (itemKey: string, label: string, isCorrect: boolean) => void;
  onRoundComplete: (starsEarned: number) => string[];
  onBack: () => void;
  onOpenStickerBook: () => void;
}

const TOTAL_STEPS = 5;

interface Tile {
  id: string;
  char: string;
}

interface RoundPuzzle {
  item: WordItem;
  slots: (Tile | null)[];
  pool: Tile[];
}

function speakChar(char: string): void {
  const upper = char.toUpperCase();
  const entry = ICELANDIC_ALPHABET.find((l) => l.upper === upper);
  if (entry) {
    const charKey = entry.audioKey.replace('letter_', 'char_');
    void audioEngine.speak(charKey, entry.upper);
  } else {
    void audioEngine.speak(`char_${upper}`, upper);
  }
}

function createPuzzle(difficulty: Difficulty, prevWord?: string): RoundPuzzle {
  const candidates = WORDS.filter((w) => w.level === difficulty && w.word !== prevWord);
  const poolSource = candidates.length > 0 ? candidates : WORDS.filter((w) => w.level === difficulty);
  const item = poolSource[Math.floor(Math.random() * poolSource.length)] ?? WORDS[0];

  const letters = Array.from(item.word);
  const extraCount = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4;

  const extras: string[] = [];
  const alphabetChars = ICELANDIC_ALPHABET.map((l) => l.upper).filter((c) => !letters.includes(c));
  for (let i = 0; i < extraCount; i++) {
    const pick = alphabetChars[Math.floor(Math.random() * alphabetChars.length)];
    if (pick) extras.push(pick);
  }

  const allTiles: Tile[] = [...letters, ...extras]
    .map((char, idx) => ({ id: `${char}-${idx}-${Math.random().toString(36).slice(2, 6)}`, char }))
    .sort(() => Math.random() - 0.5);

  return {
    item,
    slots: letters.map(() => null),
    pool: allTiles,
  };
}

export const WordBuilder: React.FC<WordBuilderProps> = ({
  difficulty,
  onRecordResult,
  onRoundComplete,
  onBack,
  onOpenStickerBook,
}) => {
  const [step, setStep] = useState(0);
  const [puzzle, setPuzzle] = useState<RoundPuzzle>(() => createPuzzle(difficulty));
  const [feedback, setFeedback] = useState('Smelltu á eða dragðu stafina í kassana!');
  const [solved, setSolved] = useState(false);
  const [wobbleSlots, setWobbleSlots] = useState(false);
  const [roundDone, setRoundDone] = useState(false);
  const [starsEarned, setStarsEarned] = useState(0);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);

  // Dragging state for Pointer Events drag-and-drop
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [dragState, setDragState] = useState<{
    tile: Tile;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);

  const speakWord = useCallback((w: WordItem) => {
    void audioEngine.speak(w.audioKey, w.word);
  }, []);

  useEffect(() => {
    if (!roundDone) {
      const t = window.setTimeout(() => speakWord(puzzle.item), 220);
      return () => window.clearTimeout(t);
    }
  }, [puzzle.item, roundDone, speakWord]);

  const checkCompletion = (nextSlots: (Tile | null)[]) => {
    if (nextSlots.some((s) => s === null)) return;
    const built = nextSlots.map((s) => s!.char).join('');
    if (built === puzzle.item.word) {
      setSolved(true);
      audioEngine.playSuccess();
      onRecordResult(puzzle.item.word, puzzle.item.word, true);
      const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
      setFeedback(`${praise.text} „${puzzle.item.word}“!`);
      void audioEngine.speak(puzzle.item.audioKey, puzzle.item.word);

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
          setStep((s) => s + 1);
          setSolved(false);
          setFeedback('Smelltu á eða dragðu stafina í kassana!');
          setPuzzle(createPuzzle(difficulty, puzzle.item.word));
        }
      }, 1050);
    } else {
      audioEngine.playRetry();
      onRecordResult(puzzle.item.word, puzzle.item.word, false);
      setWobbleSlots(true);
      const retry = RETRY_PHRASES[Math.floor(Math.random() * RETRY_PHRASES.length)];
      setFeedback(`${retry.text} Ýttu á staf í kassa til að taka hann til baka.`);
      void audioEngine.speak(retry.audioKey, retry.text);
      window.setTimeout(() => setWobbleSlots(false), 360);
    }
  };

  const placeTileInSlot = (tile: Tile, targetSlotIdx?: number) => {
    if (solved || roundDone) return;
    const idx =
      targetSlotIdx !== undefined && puzzle.slots[targetSlotIdx] === null
        ? targetSlotIdx
        : puzzle.slots.findIndex((s) => s === null);
    if (idx === -1) return;

    audioEngine.playPop();
    speakChar(tile.char);

    const nextSlots = [...puzzle.slots];
    nextSlots[idx] = tile;
    const nextPool = puzzle.pool.filter((t) => t.id !== tile.id);
    setPuzzle({ ...puzzle, slots: nextSlots, pool: nextPool });
    checkCompletion(nextSlots);
  };

  const removeSlotTile = (idx: number) => {
    if (solved || roundDone) return;
    const tile = puzzle.slots[idx];
    if (!tile) return;
    audioEngine.playClick();
    const nextSlots = [...puzzle.slots];
    nextSlots[idx] = null;
    setPuzzle({ ...puzzle, slots: nextSlots, pool: [...puzzle.pool, tile] });
  };

  const clearAllSlots = () => {
    if (solved || roundDone) return;
    const returned = puzzle.slots.filter((t): t is Tile => t !== null);
    if (returned.length === 0) return;
    audioEngine.playClick();
    setPuzzle({
      ...puzzle,
      slots: puzzle.slots.map(() => null),
      pool: [...puzzle.pool, ...returned],
    });
  };

  const handleTilePointerDown = (e: React.PointerEvent<HTMLButtonElement>, tile: Tile) => {
    if (solved || roundDone) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      tile,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    });
  };

  const handleTilePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState) return;
    const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    setDragState({
      ...dragState,
      x: e.clientX,
      y: e.clientY,
      moved: dragState.moved || dist > 10,
    });
  };

  const handleTilePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!dragState.moved) {
      // Treat as clean tap
      placeTileInSlot(dragState.tile);
      setDragState(null);
      return;
    }

    // Check drop onto any Elkonin slot box
    let droppedSlotIdx: number | undefined;
    slotRefs.current.forEach((el, idx) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (
        e.clientX >= rect.left - 12 &&
        e.clientX <= rect.right + 12 &&
        e.clientY >= rect.top - 12 &&
        e.clientY <= rect.bottom + 12
      ) {
        droppedSlotIdx = idx;
      }
    });

    if (droppedSlotIdx !== undefined) {
      placeTileInSlot(dragState.tile, droppedSlotIdx);
    }
    setDragState(null);
  };

  const handleRestart = () => {
    setStep(0);
    setRoundDone(false);
    setSolved(false);
    setNewlyUnlockedIds([]);
    setFeedback('Smelltu á eða dragðu stafina í kassana!');
    setPuzzle(createPuzzle(difficulty));
  };

  const wordChars = Array.from(puzzle.item.word);

  return (
    <GameShell
      title="Orðasmiðurinn"
      emoji="🔤"
      difficulty={difficulty}
      step={step}
      totalSteps={TOTAL_STEPS}
      roundDone={roundDone}
      starsEarned={starsEarned}
      newlyUnlockedStickerIds={newlyUnlockedIds}
      onBack={onBack}
      onReplayAudio={() => speakWord(puzzle.item)}
      onPlayAgain={handleRestart}
      onOpenStickerBook={onOpenStickerBook}
    >
      <div
        className="drag-surface"
        style={{
          width: '100%',
          maxWidth: '860px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '22px',
        }}
      >
        {/* Picture & Hint Card */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '18px',
            padding: '14px 24px',
            borderRadius: '22px',
            backgroundColor: 'var(--bg-linen)',
            border: '2px solid var(--border-soft)',
          }}
        >
          <span style={{ fontSize: '4.2rem', lineHeight: 1 }} aria-hidden="true">
            {puzzle.item.emoji}
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>{puzzle.item.hint}</div>
            <button
              type="button"
              className="paper-btn paper-btn-sky"
              onClick={() => speakWord(puzzle.item)}
              style={{ minHeight: '42px', padding: '6px 14px', fontSize: '0.95rem', alignSelf: 'flex-start' }}
            >
              <Volume2 size={18} />
              <span>Heyra orðið</span>
            </button>
          </div>
        </div>

        {/* Elkonin Sound Boxes */}
        <div
          className={wobbleSlots ? 'animate-wobble' : ''}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          {puzzle.slots.map((slotTile, idx) => (
            <button
              key={idx}
              ref={(el) => {
                slotRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => removeSlotTile(idx)}
              aria-label={slotTile ? `Taka út ${slotTile.char}` : `Kassi ${idx + 1}`}
              style={{
                width: '74px',
                height: '82px',
                borderRadius: '18px',
                backgroundColor: slotTile
                  ? solved
                    ? 'var(--sage)'
                    : 'var(--amber-light)'
                  : 'var(--bg-paper)',
                border: `3px ${slotTile ? 'solid' : 'dashed'} ${
                  solved ? 'var(--sage-dark)' : slotTile ? 'var(--amber-dark)' : 'var(--border-soft)'
                }`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-display)',
                fontSize: '2.3rem',
                fontWeight: 700,
                color: solved ? '#ffffff' : slotTile ? 'var(--ink-primary)' : 'rgba(107, 101, 94, 0.32)',
                boxShadow: slotTile ? '0 4px 0 rgba(44, 42, 41, 0.14)' : 'none',
              }}
            >
              {slotTile ? slotTile.char : difficulty === 1 ? wordChars[idx] : ''}
            </button>
          ))}

          <button
            type="button"
            className="paper-btn"
            onClick={clearAllSlots}
            aria-label="Hreinsa alla kassa"
            style={{ minHeight: '54px', padding: '10px 14px' }}
          >
            <Delete size={22} />
          </button>
        </div>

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

        {/* Wooden Letter Tiles Pool */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            justifyContent: 'center',
            padding: '12px',
          }}
        >
          {puzzle.pool.map((tile) => {
            const isBeingDragged = dragState?.tile.id === tile.id && dragState.moved;
            return (
              <button
                key={tile.id}
                type="button"
                onPointerDown={(e) => handleTilePointerDown(e, tile)}
                onPointerMove={handleTilePointerMove}
                onPointerUp={handleTilePointerUp}
                onPointerCancel={() => setDragState(null)}
                aria-label={`Stafakubbur ${tile.char}`}
                style={{
                  width: '72px',
                  height: '76px',
                  borderRadius: '18px',
                  backgroundColor: '#FFFDF8',
                  border: '2px solid #D9C4A1',
                  boxShadow: '0 5px 0 #C9B18A, 0 8px 14px rgba(44, 42, 41, 0.08)',
                  fontFamily: 'var(--font-display)',
                  fontSize: '2.2rem',
                  fontWeight: 700,
                  color: 'var(--ink-primary)',
                  opacity: isBeingDragged ? 0.3 : 1,
                  touchAction: 'none',
                }}
              >
                {tile.char}
              </button>
            );
          })}
        </div>

        {/* Floating dragged tile */}
        {dragState && dragState.moved && (
          <div
            style={{
              position: 'fixed',
              left: dragState.x,
              top: dragState.y,
              transform: 'translate(-50%, -50%) scale(1.1)',
              width: '72px',
              height: '76px',
              borderRadius: '18px',
              backgroundColor: 'var(--amber-light)',
              border: '2px solid var(--amber-dark)',
              boxShadow: '0 12px 24px rgba(44, 42, 41, 0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-display)',
              fontSize: '2.2rem',
              fontWeight: 700,
              pointerEvents: 'none',
              zIndex: 50,
            }}
          >
            {dragState.tile.char}
          </div>
        )}
      </div>
    </GameShell>
  );
};
