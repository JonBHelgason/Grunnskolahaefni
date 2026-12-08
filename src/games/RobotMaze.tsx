import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Delete, Play, Trash2 } from 'lucide-react';
import { Difficulty, PRAISE_PHRASES } from '../engine/curriculum';
import { audioEngine } from '../engine/audio';
import { GameShell } from '../components/GameShell';

interface RobotMazeProps {
  difficulty: Difficulty;
  onRecordResult: (itemKey: string, label: string, isCorrect: boolean) => void;
  onRoundComplete: (starsEarned: number) => string[];
  onBack: () => void;
  onOpenStickerBook: () => void;
}

type Direction = 'up' | 'down' | 'left' | 'right';

interface Pos {
  r: number;
  c: number;
}

interface MazePuzzle {
  id: string;
  size: number;
  start: Pos;
  goal: Pos;
  keyPos?: Pos;
  obstacles: Pos[];
}

const TOTAL_STEPS = 5;
const MAX_COMMANDS = 14;

const LEVEL_1_PUZZLES: MazePuzzle[] = [
  { id: 'l1-1', size: 4, start: { r: 3, c: 0 }, goal: { r: 1, c: 2 }, obstacles: [] },
  { id: 'l1-2', size: 4, start: { r: 0, c: 0 }, goal: { r: 3, c: 3 }, obstacles: [] },
  { id: 'l1-3', size: 4, start: { r: 3, c: 3 }, goal: { r: 0, c: 1 }, obstacles: [] },
  { id: 'l1-4', size: 4, start: { r: 2, c: 0 }, goal: { r: 0, c: 3 }, obstacles: [] },
  { id: 'l1-5', size: 4, start: { r: 1, c: 3 }, goal: { r: 3, c: 0 }, obstacles: [] },
];

const LEVEL_2_PUZZLES: MazePuzzle[] = [
  {
    id: 'l2-1',
    size: 5,
    start: { r: 4, c: 0 },
    goal: { r: 0, c: 4 },
    obstacles: [{ r: 3, c: 0 }, { r: 2, c: 2 }, { r: 1, c: 4 }, { r: 3, c: 3 }],
  },
  {
    id: 'l2-2',
    size: 5,
    start: { r: 0, c: 0 },
    goal: { r: 4, c: 4 },
    obstacles: [{ r: 0, c: 2 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 3, c: 1 }, { r: 3, c: 3 }],
  },
  {
    id: 'l2-3',
    size: 5,
    start: { r: 4, c: 2 },
    goal: { r: 0, c: 2 },
    obstacles: [{ r: 3, c: 2 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 1, c: 3 }],
  },
  {
    id: 'l2-4',
    size: 5,
    start: { r: 2, c: 0 },
    goal: { r: 2, c: 4 },
    obstacles: [{ r: 2, c: 1 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 3, c: 3 }],
  },
  {
    id: 'l2-5',
    size: 5,
    start: { r: 4, c: 4 },
    goal: { r: 0, c: 0 },
    obstacles: [{ r: 3, c: 4 }, { r: 3, c: 3 }, { r: 1, c: 1 }, { r: 1, c: 2 }, { r: 2, c: 0 }],
  },
];

const LEVEL_3_PUZZLES: MazePuzzle[] = [
  {
    id: 'l3-1',
    size: 6,
    start: { r: 5, c: 0 },
    keyPos: { r: 3, c: 1 },
    goal: { r: 1, c: 4 },
    obstacles: [{ r: 4, c: 0 }, { r: 4, c: 2 }, { r: 2, c: 2 }, { r: 2, c: 3 }, { r: 1, c: 2 }],
  },
  {
    id: 'l3-2',
    size: 6,
    start: { r: 0, c: 0 },
    keyPos: { r: 2, c: 3 },
    goal: { r: 5, c: 4 },
    obstacles: [{ r: 0, c: 2 }, { r: 1, c: 2 }, { r: 3, c: 2 }, { r: 3, c: 3 }, { r: 4, c: 4 }],
  },
  {
    id: 'l3-3',
    size: 6,
    start: { r: 5, c: 5 },
    keyPos: { r: 2, c: 4 },
    goal: { r: 1, c: 1 },
    obstacles: [{ r: 4, c: 4 }, { r: 3, c: 3 }, { r: 2, c: 1 }, { r: 1, c: 3 }],
  },
  {
    id: 'l3-4',
    size: 6,
    start: { r: 3, c: 0 },
    keyPos: { r: 0, c: 2 },
    goal: { r: 4, c: 4 },
    obstacles: [{ r: 2, c: 0 }, { r: 2, c: 2 }, { r: 1, c: 3 }, { r: 3, c: 3 }, { r: 4, c: 2 }],
  },
  {
    id: 'l3-5',
    size: 6,
    start: { r: 5, c: 2 },
    keyPos: { r: 1, c: 1 },
    goal: { r: 1, c: 5 },
    obstacles: [{ r: 4, c: 2 }, { r: 3, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3 }, { r: 0, c: 4 }, { r: 2, c: 5 }],
  },
];

function getPuzzlesForDifficulty(difficulty: Difficulty): MazePuzzle[] {
  if (difficulty === 1) return LEVEL_1_PUZZLES;
  if (difficulty === 2) return LEVEL_2_PUZZLES;
  return LEVEL_3_PUZZLES;
}

const DIR_META: Record<Direction, { arrow: string; label: string; dr: number; dc: number }> = {
  up: { arrow: '⬆️', label: 'Upp', dr: -1, dc: 0 },
  down: { arrow: '⬇️', label: 'Niður', dr: 1, dc: 0 },
  left: { arrow: '⬅️', label: 'Vinstri', dr: 0, dc: -1 },
  right: { arrow: '➡️', label: 'Hægri', dr: 0, dc: 1 },
};

function samePos(a: Pos, b: Pos): boolean {
  return a.r === b.r && a.c === b.c;
}

function posKey(p: Pos): string {
  return `${p.r},${p.c}`;
}

export const RobotMaze: React.FC<RobotMazeProps> = ({
  difficulty,
  onRecordResult,
  onRoundComplete,
  onBack,
  onOpenStickerBook,
}) => {
  const puzzles = getPuzzlesForDifficulty(difficulty);
  const [step, setStep] = useState(0);
  const puzzle = puzzles[step] ?? puzzles[0];

  const [queue, setQueue] = useState<Direction[]>([]);
  const [robotPos, setRobotPos] = useState<Pos>(puzzle.start);
  const [trail, setTrail] = useState<string[]>([posKey(puzzle.start)]);
  const [hasKey, setHasKey] = useState(false);
  const [running, setRunning] = useState(false);
  const [activeCmdIdx, setActiveCmdIdx] = useState<number | null>(null);
  const [wobbleRobot, setWobbleRobot] = useState(false);
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState('Ýttu á örvarnar og svo á Keyra!');
  const [roundDone, setRoundDone] = useState(false);
  const [starsEarned, setStarsEarned] = useState(0);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);

  const runIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    runIdRef.current += 1;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void audioEngine.speak('prompt_robot', 'Raðaðu örvunum til að leiða vélmennið að fjársjóðnum!');
    }, 240);
    return () => window.clearTimeout(t);
  }, []);

  const loadPuzzle = useCallback(
    (nextStep: number) => {
      clearTimers();
      const targetPuzzle = puzzles[nextStep] ?? puzzles[0];
      setStep(nextStep);
      setQueue([]);
      setRobotPos(targetPuzzle.start);
      setTrail([posKey(targetPuzzle.start)]);
      setHasKey(false);
      setRunning(false);
      setActiveCmdIdx(null);
      setWobbleRobot(false);
      setSolved(false);
      setFeedback(
        targetPuzzle.keyPos
          ? 'Náðu í lykilinn fyrst og svo fjársjóðinn!'
          : 'Ýttu á örvarnar og svo á Keyra!'
      );
    },
    [clearTimers, puzzles]
  );

  const handleRestart = () => {
    setRoundDone(false);
    setNewlyUnlockedIds([]);
    loadPuzzle(0);
  };

  const addDirection = (dir: Direction) => {
    if (running || solved || roundDone) return;
    if (queue.length >= MAX_COMMANDS) {
      audioEngine.playRetry();
      setFeedback(`Hámark ${MAX_COMMANDS} skref í röðinni!`);
      return;
    }
    audioEngine.playClick();
    setQueue((prev) => [...prev, dir]);
  };

  const removeCommandAt = (idx: number) => {
    if (running || solved || roundDone) return;
    audioEngine.playClick();
    setQueue((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleBackspace = () => {
    if (running || solved || roundDone || queue.length === 0) return;
    audioEngine.playClick();
    setQueue((prev) => prev.slice(0, -1));
  };

  const handleClearQueue = () => {
    if (running || solved || roundDone || queue.length === 0) return;
    audioEngine.playClick();
    setQueue([]);
  };

  const resetRobotOnly = useCallback(
    (msg: string) => {
      const t = window.setTimeout(() => {
        setRobotPos(puzzle.start);
        setTrail([posKey(puzzle.start)]);
        setHasKey(false);
        setRunning(false);
        setActiveCmdIdx(null);
        setWobbleRobot(false);
        setFeedback(msg);
      }, 700);
      timersRef.current.push(t);
    },
    [puzzle.start]
  );

  const handleRun = () => {
    if (running || solved || roundDone) return;
    if (queue.length === 0) {
      audioEngine.playRetry();
      setFeedback('Settu að minnsta kosti eina ör í röðina fyrst!');
      return;
    }

    clearTimers();
    const myRunId = runIdRef.current;
    setRunning(true);
    setRobotPos(puzzle.start);
    setTrail([posKey(puzzle.start)]);
    setHasKey(false);
    setWobbleRobot(false);
    setFeedback('Vélmennið er lagt af stað...');

    let curPos: Pos = { ...puzzle.start };
    let curHasKey = false;
    const curTrail: string[] = [posKey(puzzle.start)];

    const executeStep = (idx: number) => {
      if (runIdRef.current !== myRunId) return;

      if (idx >= queue.length) {
        audioEngine.playRetry();
        onRecordResult(puzzle.id, `Borð ${step + 1}`, false);
        setActiveCmdIdx(null);
        setFeedback('Vantaði nokkur skref! Breyttu örvunum og reyndu aftur.');
        resetRobotOnly('Breyttu örvunum og ýttu á Keyra!');
        return;
      }

      setActiveCmdIdx(idx);
      const dir = queue[idx];
      const delta = DIR_META[dir];
      const nextPos: Pos = { r: curPos.r + delta.dr, c: curPos.c + delta.dc };

      const outOfBounds =
        nextPos.r < 0 || nextPos.r >= puzzle.size || nextPos.c < 0 || nextPos.c >= puzzle.size;
      const hitObstacle = puzzle.obstacles.some((o) => samePos(o, nextPos));

      if (outOfBounds || hitObstacle) {
        audioEngine.playRetry();
        void audioEngine.speak('robot_bump', 'Úps! Reyndu aðra leið!');
        onRecordResult(puzzle.id, `Borð ${step + 1}`, false);
        setWobbleRobot(true);
        setFeedback('Úps! Reyndu aðra leið!');
        resetRobotOnly('Breyttu örvunum og ýttu á Keyra!');
        return;
      }

      curPos = nextPos;
      curTrail.push(posKey(curPos));
      setRobotPos({ ...curPos });
      setTrail([...curTrail]);
      audioEngine.playPop();

      if (puzzle.keyPos && !curHasKey && samePos(curPos, puzzle.keyPos)) {
        curHasKey = true;
        setHasKey(true);
        audioEngine.playSuccess();
        setFeedback('Flott! Lykillinn fundinn — nú að fjársjóðnum!');
      }

      if (samePos(curPos, puzzle.goal)) {
        if (puzzle.keyPos && !curHasKey) {
          audioEngine.playRetry();
          void audioEngine.speak('robot_key_needed', 'Þú þarft lykilinn fyrst!');
          onRecordResult(puzzle.id, `Borð ${step + 1}`, false);
          setWobbleRobot(true);
          setFeedback('Þú þarft lykilinn fyrst!');
          resetRobotOnly('Náðu í lykilinn 🔑 áður en þú ferð að 💎!');
          return;
        }

        // Reached treasure!
        setSolved(true);
        setRunning(false);
        setActiveCmdIdx(null);
        audioEngine.playSuccess();
        onRecordResult(puzzle.id, `Borð ${step + 1}`, true);
        const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
        setFeedback(`${praise.text} Þú fannst fjársjóðinn!`);
        void audioEngine.speak(praise.audioKey, praise.text);

        const nextTimer = window.setTimeout(() => {
          if (runIdRef.current !== myRunId) return;
          if (step + 1 >= TOTAL_STEPS) {
            const earned = 3;
            const unlocked = onRoundComplete(earned);
            setStarsEarned(earned);
            setNewlyUnlockedIds(unlocked);
            setRoundDone(true);
            audioEngine.playFanfare();
            void audioEngine.speak('round_done', 'Frábær umferð!');
          } else {
            loadPuzzle(step + 1);
          }
        }, 1050);
        timersRef.current.push(nextTimer);
        return;
      }

      const stepTimer = window.setTimeout(() => executeStep(idx + 1), 360);
      timersRef.current.push(stepTimer);
    };

    const startTimer = window.setTimeout(() => executeStep(0), 200);
    timersRef.current.push(startTimer);
  };

  return (
    <GameShell
      title="Róbot-forritun"
      emoji="🤖"
      difficulty={difficulty}
      step={step}
      totalSteps={TOTAL_STEPS}
      roundDone={roundDone}
      starsEarned={starsEarned}
      newlyUnlockedStickerIds={newlyUnlockedIds}
      onBack={onBack}
      onReplayAudio={() =>
        void audioEngine.speak(
          'prompt_robot',
          'Raðaðu örvunum til að leiða vélmennið að fjársjóðnum!'
        )
      }
      onPlayAgain={handleRestart}
      onOpenStickerBook={onOpenStickerBook}
    >
      <div className="robot-layout">
        {/* Left: Grid Board */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          {puzzle.keyPos && (
            <div
              style={{
                padding: '6px 14px',
                borderRadius: '14px',
                backgroundColor: hasKey ? 'var(--sage-light)' : 'var(--amber-light)',
                border: `2px solid ${hasKey ? 'var(--sage)' : 'var(--amber)'}`,
                fontWeight: 800,
                fontSize: '0.95rem',
                color: hasKey ? 'var(--sage-dark)' : 'var(--amber-dark)',
              }}
            >
              {hasKey ? '🔑 Lykill kominn!' : '🔑 Náðu í lykilinn fyrst'}
            </div>
          )}

          <div
            role="grid"
            aria-label={`Völundarhús ${puzzle.size} sinnum ${puzzle.size}`}
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
              gap: puzzle.size >= 6 ? '6px' : '8px',
              padding: '12px',
              borderRadius: '24px',
              backgroundColor: 'var(--sky-light)',
              border: '3px solid var(--sky)',
              width: 'min(100%, 400px)',
              aspectRatio: '1 / 1',
            }}
          >
            {Array.from({ length: puzzle.size * puzzle.size }).map((_, idx) => {
              const r = Math.floor(idx / puzzle.size);
              const c = idx % puzzle.size;
              const cellPos = { r, c };
              const isRobot = samePos(robotPos, cellPos);
              const isGoal = samePos(puzzle.goal, cellPos);
              const isKey = puzzle.keyPos ? samePos(puzzle.keyPos, cellPos) && !hasKey : false;
              const isObstacle = puzzle.obstacles.some((o) => samePos(o, cellPos));
              const isVisited = trail.includes(posKey(cellPos));

              return (
                <div
                  key={idx}
                  role="gridcell"
                  style={{
                    position: 'relative',
                    borderRadius: puzzle.size >= 6 ? '11px' : '14px',
                    backgroundColor: isObstacle
                      ? '#D6CFC2'
                      : isGoal
                      ? 'var(--amber-light)'
                      : isVisited
                      ? '#EAF6FC'
                      : '#FFFDF8',
                    border: `2px solid ${
                      isObstacle
                        ? '#B8AE9D'
                        : isGoal
                        ? 'var(--amber)'
                        : 'rgba(74, 144, 184, 0.3)'
                    }`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize:
                      puzzle.size === 4
                        ? '2.3rem'
                        : puzzle.size === 5
                        ? '1.9rem'
                        : '1.55rem',
                    lineHeight: 1,
                  }}
                >
                  {isRobot ? (
                    <span
                      className={wobbleRobot ? 'animate-wobble' : ''}
                      aria-label="Vélmenni"
                      style={{ display: 'inline-block' }}
                    >
                      🤖
                    </span>
                  ) : isGoal ? (
                    <span aria-label="Fjársjóður">
                      {puzzle.keyPos && !hasKey ? '🔒' : '💎'}
                    </span>
                  ) : isKey ? (
                    <span aria-label="Lykill">🔑</span>
                  ) : isObstacle ? (
                    <span aria-label="Steinn">🪨</span>
                  ) : isVisited ? (
                    <span
                      aria-hidden="true"
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(74, 144, 184, 0.45)',
                      }}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Program Queue & Controls */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            justifyContent: 'center',
          }}
        >
          {/* Feedback */}
          <div
            aria-live="polite"
            style={{
              fontSize: '1.05rem',
              fontWeight: 800,
              color: solved ? 'var(--sage-dark)' : 'var(--ink-primary)',
              backgroundColor: 'var(--bg-linen)',
              border: '2px solid var(--border-soft)',
              borderRadius: '16px',
              padding: '10px 14px',
              textAlign: 'center',
            }}
          >
            {feedback}
          </div>

          {/* Program Queue */}
          <div
            aria-label="Forritunarröð"
            style={{
              minHeight: '94px',
              padding: '10px',
              borderRadius: '18px',
              backgroundColor: 'var(--bg-paper)',
              border: '2px dashed var(--border-soft)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              alignContent: 'flex-start',
            }}
          >
            {queue.length === 0 ? (
              <span style={{ color: 'var(--ink-muted)', fontWeight: 700, margin: 'auto' }}>
                Örvarnar birtast hér...
              </span>
            ) : (
              queue.map((dir, idx) => {
                const isActive = activeCmdIdx === idx;
                return (
                  <button
                    key={`${dir}-${idx}`}
                    type="button"
                    disabled={running || solved}
                    onClick={() => removeCommandAt(idx)}
                    aria-label={`Skref ${idx + 1}: ${DIR_META[dir].label}. Smelltu til að fjarlægja`}
                    style={{
                      minWidth: '46px',
                      height: '46px',
                      padding: '0 8px',
                      borderRadius: '12px',
                      backgroundColor: isActive ? 'var(--amber)' : '#FFFDF8',
                      border: `2px solid ${isActive ? 'var(--amber-dark)' : 'var(--sky)'}`,
                      boxShadow: '0 2px 0 rgba(44, 42, 41, 0.14)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '3px',
                      fontSize: '1.15rem',
                      fontWeight: 800,
                    }}
                  >
                    <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>{idx + 1}</span>
                    <span>{DIR_META[dir].arrow}</span>
                  </button>
                );
              })
            )}
          </div>

          {/* D-Pad Arrow Buttons */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 68px)',
              gridTemplateRows: 'repeat(2, 62px)',
              gap: '8px',
              justifyContent: 'center',
            }}
          >
            <div />
            <button
              type="button"
              className="paper-btn paper-btn-sky"
              disabled={running || solved}
              onClick={() => addDirection('up')}
              aria-label="Upp"
              style={{ minHeight: '62px', minWidth: '68px', padding: 0 }}
            >
              <ArrowUp size={28} />
            </button>
            <div />

            <button
              type="button"
              className="paper-btn paper-btn-sky"
              disabled={running || solved}
              onClick={() => addDirection('left')}
              aria-label="Vinstri"
              style={{ minHeight: '62px', minWidth: '68px', padding: 0 }}
            >
              <ArrowLeft size={28} />
            </button>
            <button
              type="button"
              className="paper-btn paper-btn-sky"
              disabled={running || solved}
              onClick={() => addDirection('down')}
              aria-label="Niður"
              style={{ minHeight: '62px', minWidth: '68px', padding: 0 }}
            >
              <ArrowDown size={28} />
            </button>
            <button
              type="button"
              className="paper-btn paper-btn-sky"
              disabled={running || solved}
              onClick={() => addDirection('right')}
              aria-label="Hægri"
              style={{ minHeight: '62px', minWidth: '68px', padding: 0 }}
            >
              <ArrowRight size={28} />
            </button>
          </div>

          {/* Action Bar */}
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="paper-btn paper-btn-primary"
              disabled={running || solved}
              onClick={handleRun}
              style={{ flex: 1, minWidth: '140px', opacity: running || solved ? 0.65 : 1 }}
            >
              <Play size={22} fill="#ffffff" />
              <span>Keyra!</span>
            </button>

            <button
              type="button"
              className="paper-btn"
              disabled={running || solved || queue.length === 0}
              onClick={handleBackspace}
              aria-label="Eyða síðasta skrefi"
              style={{ opacity: running || solved || queue.length === 0 ? 0.5 : 1 }}
            >
              <Delete size={22} />
            </button>

            <button
              type="button"
              className="paper-btn"
              disabled={running || solved || queue.length === 0}
              onClick={handleClearQueue}
              aria-label="Hreinsa allt"
              style={{ opacity: running || solved || queue.length === 0 ? 0.5 : 1, color: 'var(--coral)' }}
            >
              <Trash2 size={22} />
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .robot-layout {
          width: 100%;
          max-width: 880px;
          display: grid;
          grid-template-columns: minmax(280px, 1fr) minmax(280px, 360px);
          gap: 24px;
          align-items: center;
        }
        @media (max-width: 780px) {
          .robot-layout {
            grid-template-columns: 1fr;
            gap: 16px;
          }
        }
      `}</style>
    </GameShell>
  );
};
