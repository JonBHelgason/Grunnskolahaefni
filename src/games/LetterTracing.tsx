import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Eraser, Eye, Volume2 } from 'lucide-react';
import {
  Difficulty,
  ICELANDIC_ALPHABET,
  NUMBER_WORDS,
  PRAISE_PHRASES,
} from '../engine/curriculum';
import { audioEngine } from '../engine/audio';
import { GameShell } from '../components/GameShell';

interface LetterTracingProps {
  difficulty: Difficulty;
  onRecordResult: (itemKey: string, label: string, isCorrect: boolean) => void;
  onRoundComplete: (starsEarned: number) => string[];
  onBack: () => void;
  onOpenStickerBook: () => void;
}

type TraceMode = 'letters' | 'digits';

interface TraceTarget {
  char: string;
  audioKey: string;
  spokenText: string;
  hint: string;
}

interface StrokePoint {
  x: number;
  y: number;
  width: number;
  color: string;
}

interface SparkleStar {
  x: number;
  y: number;
  size: number;
  color: string;
}

interface Checkpoint {
  x: number;
  y: number;
  hit: boolean;
}

const TOTAL_STEPS = 5;
const CANVAS_SIZE = 340;

const CRAYONS = [
  { id: 'sage', label: 'Skógargrænn', hex: '#3B7A57' },
  { id: 'sky', label: 'Himinblár', hex: '#4A90B8' },
  { id: 'coral', label: 'Terrakotta', hex: '#D96B52' },
  { id: 'plum', label: 'Fjólublár', hex: '#7E5A9B' },
  { id: 'rainbow', label: 'Regnbogi', hex: 'rainbow' },
];

const LEVEL_1_LETTERS = ['A', 'B', 'D', 'E', 'F', 'H', 'I', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'Þ', 'Ö'];
const LEVEL_2_LETTERS = ['a', 'b', 'd', 'e', 'f', 'h', 'i', 'k', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'ð', 'þ', 'ö'];
const LEVEL_3_LETTERS = ['Á', 'Ð', 'É', 'Í', 'Ó', 'Ú', 'Ý', 'Þ', 'Æ', 'Ö', 'B', 'D', 'G', 'R', 'S'];

function pickTraceTarget(difficulty: Difficulty, mode: TraceMode, prevChar?: string): TraceTarget {
  if (mode === 'digits') {
    const digits = difficulty === 1 ? ['1', '2', '3', '4', '5', '6', '7', '8', '9'] : ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    const pool = digits.filter((d) => d !== prevChar);
    const ch = pool[Math.floor(Math.random() * pool.length)] ?? '1';
    const numWord = NUMBER_WORDS[Number(ch)] ?? { text: ch, audioKey: `num_${ch}` };
    return {
      char: ch,
      audioKey: numWord.audioKey,
      spokenText: numWord.text,
      hint: `Tölustafurinn ${ch}`,
    };
  }

  const source =
    difficulty === 1 ? LEVEL_1_LETTERS : difficulty === 2 ? LEVEL_2_LETTERS : LEVEL_3_LETTERS;
  const pool = source.filter((c) => c !== prevChar);
  const ch = pool[Math.floor(Math.random() * pool.length)] ?? 'A';
  const entry = ICELANDIC_ALPHABET.find((l) => l.upper === ch.toUpperCase());
  const charKey = entry ? entry.audioKey.replace('letter_', 'char_') : `char_${ch}`;
  return {
    char: ch,
    audioKey: charKey,
    spokenText: entry?.upper ?? ch,
    hint: entry ? entry.soundHint : ch,
  };
}

function buildCheckpoints(char: string): { checkpoints: Checkpoint[]; startPt: { x: number; y: number } } {
  if (typeof document === 'undefined') {
    return { checkpoints: [], startPt: { x: CANVAS_SIZE / 2, y: 80 } };
  }
  const off = document.createElement('canvas');
  off.width = CANVAS_SIZE;
  off.height = CANVAS_SIZE;
  const ctx = off.getContext('2d');
  if (!ctx) return { checkpoints: [], startPt: { x: CANVAS_SIZE / 2, y: 80 } };

  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 220px Fredoka, Nunito, system-ui, sans-serif';
  ctx.fillText(char, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 6);

  const img = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE).data;
  const checkpoints: Checkpoint[] = [];
  const step = 14;

  for (let y = 20; y < CANVAS_SIZE - 20; y += step) {
    for (let x = 20; x < CANVAS_SIZE - 20; x += step) {
      const alpha = img[(y * CANVAS_SIZE + x) * 4 + 3];
      if (alpha > 90) {
        checkpoints.push({ x, y, hit: false });
      }
    }
  }

  let startPt = { x: CANVAS_SIZE / 2, y: 80 };
  if (checkpoints.length > 0) {
    // Prefer topmost points, breaking ties slightly toward the left
    const sorted = [...checkpoints].sort((a, b) => a.y * 1.4 + a.x * 0.25 - (b.y * 1.4 + b.x * 0.25));
    startPt = { x: sorted[0].x, y: sorted[0].y };
  }

  return { checkpoints, startPt };
}

export const LetterTracing: React.FC<LetterTracingProps> = ({
  difficulty,
  onRecordResult,
  onRoundComplete,
  onBack,
  onOpenStickerBook,
}) => {
  const [traceMode, setTraceMode] = useState<TraceMode>('letters');
  const [step, setStep] = useState(0);
  const [target, setTarget] = useState<TraceTarget>(() => pickTraceTarget(difficulty, 'letters'));
  const [crayonId, setCrayonId] = useState<string>('sage');
  const [coverage, setCoverage] = useState(0);
  const [peekActive, setPeekActive] = useState(false);
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState('Fylgdu línunum með fingrinum eða Apple Pencil!');
  const [roundDone, setRoundDone] = useState(false);
  const [starsEarned, setStarsEarned] = useState(0);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<StrokePoint[][]>([]);
  const currentStrokeRef = useRef<StrokePoint[] | null>(null);
  const sparklesRef = useRef<SparkleStar[]>([]);
  const checkpointsRef = useRef<Checkpoint[]>([]);
  const startPtRef = useRef<{ x: number; y: number }>({ x: CANVAS_SIZE / 2, y: 80 });
  const rainbowHueRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const targetPx = Math.round(CANVAS_SIZE * dpr);
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Warm paper background
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Notebook lines (top, mid, baseline)
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#E1D6C3';
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(18, 72);
    ctx.lineTo(CANVAS_SIZE - 18, 72);
    ctx.moveTo(18, CANVAS_SIZE / 2);
    ctx.lineTo(CANVAS_SIZE - 18, CANVAS_SIZE / 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.strokeStyle = '#C9B18A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(18, CANVAS_SIZE - 68);
    ctx.lineTo(CANVAS_SIZE - 18, CANVAS_SIZE - 68);
    ctx.stroke();

    // Target character guide
    const guideAlpha =
      difficulty === 1 ? 0.22 : difficulty === 2 ? 0.14 : peekActive ? 0.24 : 0.055;
    ctx.fillStyle = `rgba(44, 42, 41, ${guideAlpha})`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 220px Fredoka, Nunito, system-ui, sans-serif';
    ctx.fillText(target.char, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 6);

    // Start marker & directional arrow (Stig 1 or peekActive)
    if ((difficulty === 1 || peekActive) && !solved) {
      const sp = startPtRef.current;
      ctx.fillStyle = '#3B7A57';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Downward directional arrow hint
      ctx.strokeStyle = '#3B7A57';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y + 14);
      ctx.lineTo(sp.x, sp.y + 34);
      ctx.moveTo(sp.x - 6, sp.y + 27);
      ctx.lineTo(sp.x, sp.y + 34);
      ctx.lineTo(sp.x + 6, sp.y + 27);
      ctx.stroke();
    }

    // Draw user strokes
    const allStrokes = currentStrokeRef.current
      ? [...strokesRef.current, currentStrokeRef.current]
      : strokesRef.current;

    for (const stroke of allStrokes) {
      if (stroke.length === 0) continue;
      if (stroke.length === 1) {
        ctx.fillStyle = stroke[0].color;
        ctx.beginPath();
        ctx.arc(stroke[0].x, stroke[0].y, stroke[0].width / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < stroke.length; i++) {
        const p0 = stroke[i - 1];
        const p1 = stroke[i];
        ctx.strokeStyle = p1.color;
        ctx.lineWidth = p1.width;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    // Sparkle stars along drawn strokes
    for (const star of sparklesRef.current) {
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }, [difficulty, peekActive, solved, target.char]);

  const initCharacter = useCallback(
    (nextTarget: TraceTarget) => {
      const { checkpoints, startPt } = buildCheckpoints(nextTarget.char);
      checkpointsRef.current = checkpoints;
      startPtRef.current = startPt;
      strokesRef.current = [];
      currentStrokeRef.current = null;
      sparklesRef.current = [];
      setCoverage(0);
      setSolved(false);
      setPeekActive(false);
      setFeedback('Fylgdu línunum með fingrinum eða Apple Pencil!');
      window.requestAnimationFrame(() => drawCanvas());
    },
    [drawCanvas]
  );

  useEffect(() => {
    initCharacter(target);
  }, [initCharacter, target]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  useEffect(() => {
    if (!roundDone) {
      const t = window.setTimeout(() => {
        void audioEngine.speak(target.audioKey, target.spokenText);
      }, 220);
      return () => window.clearTimeout(t);
    }
  }, [roundDone, target]);

  const completeCharacter = useCallback(() => {
    if (solved || roundDone) return;
    setSolved(true);
    audioEngine.playMagic();
    onRecordResult(`trace-${target.char}`, target.char, true);
    const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
    setFeedback(`${praise.text} Flott skrifað „${target.char}“!`);
    void audioEngine.speak(target.audioKey, target.spokenText);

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
        setTarget((prev) => pickTraceTarget(difficulty, traceMode, prev.char));
      }
    }, 1150);
    timersRef.current.push(t);
  }, [difficulty, onRecordResult, onRoundComplete, roundDone, solved, step, target, traceMode]);

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = CANVAS_SIZE / rect.width;
    const scaleY = CANVAS_SIZE / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const getStrokeColor = (): string => {
    const selected = CRAYONS.find((c) => c.id === crayonId);
    if (!selected || selected.hex === 'rainbow') {
      rainbowHueRef.current = (rainbowHueRef.current + 6) % 360;
      return `hsl(${rainbowHueRef.current}, 75%, 48%)`;
    }
    return selected.hex;
  };

  const markHitCheckpoints = (x: number, y: number): number => {
    const cps = checkpointsRef.current;
    if (cps.length === 0) return 0;
    let hits = 0;
    const radiusSq = 28 * 28;
    for (let i = 0; i < cps.length; i++) {
      const cp = cps[i];
      if (!cp.hit) {
        const dx = cp.x - x;
        const dy = cp.y - y;
        if (dx * dx + dy * dy <= radiusSq) {
          cp.hit = true;
        }
      }
      if (cp.hit) hits += 1;
    }
    return Math.round((hits / cps.length) * 100);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (solved || roundDone) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getLocalCoords(e);
    const width = e.pointerType === 'pen' ? 14 + (e.pressure || 0.5) * 10 : 18;
    const color = getStrokeColor();
    currentStrokeRef.current = [{ x, y, width, color }];
    const pct = markHitCheckpoints(x, y);
    setCoverage(pct);
    drawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStrokeRef.current || solved || roundDone) return;
    const { x, y } = getLocalCoords(e);
    const width = e.pointerType === 'pen' ? 14 + (e.pressure || 0.5) * 10 : 18;
    const color = getStrokeColor();
    currentStrokeRef.current.push({ x, y, width, color });

    if (Math.random() < 0.22 && sparklesRef.current.length < 70) {
      sparklesRef.current.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        size: 2 + Math.random() * 2.5,
        color: '#E8A838',
      });
    }

    const pct = markHitCheckpoints(x, y);
    setCoverage(pct);
    drawCanvas();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStrokeRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    strokesRef.current.push(currentStrokeRef.current);
    currentStrokeRef.current = null;
    drawCanvas();

    // Auto-complete at >= 72% coverage
    const cps = checkpointsRef.current;
    const hits = cps.filter((c) => c.hit).length;
    const pct = cps.length > 0 ? Math.round((hits / cps.length) * 100) : 0;
    setCoverage(pct);
    if (pct >= 72) {
      completeCharacter();
    }
  };

  const handleModeSwitch = (nextMode: TraceMode) => {
    clearTimers();
    setTraceMode(nextMode);
    setStep(0);
    setRoundDone(false);
    setNewlyUnlockedIds([]);
    setTarget(pickTraceTarget(difficulty, nextMode));
  };

  const handleRestart = () => {
    clearTimers();
    setStep(0);
    setRoundDone(false);
    setNewlyUnlockedIds([]);
    setTarget(pickTraceTarget(difficulty, traceMode));
  };

  return (
    <GameShell
      title="Stafaskrift"
      emoji="✏️"
      difficulty={difficulty}
      step={step}
      totalSteps={TOTAL_STEPS}
      roundDone={roundDone}
      starsEarned={starsEarned}
      newlyUnlockedStickerIds={newlyUnlockedIds}
      onBack={onBack}
      onReplayAudio={() => void audioEngine.speak(target.audioKey, target.spokenText)}
      onPlayAgain={handleRestart}
      onOpenStickerBook={onOpenStickerBook}
    >
      <div className="tracing-layout">
        {/* Left: Canvas Board */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
          <canvas
            ref={canvasRef}
            aria-label={`Teikniborð fyrir ${target.char}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              width: 'min(100%, 340px)',
              height: 'auto',
              aspectRatio: '1 / 1',
              borderRadius: '24px',
              border: `4px solid ${solved ? 'var(--sage)' : 'var(--amber)'}`,
              boxShadow: 'var(--shadow-card)',
              touchAction: 'none',
              cursor: 'crosshair',
              backgroundColor: '#FFFDF8',
            }}
          />

          {/* Coverage bar */}
          <div style={{ width: 'min(100%, 340px)', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                flex: 1,
                height: '12px',
                borderRadius: '999px',
                backgroundColor: 'var(--bg-linen)',
                overflow: 'hidden',
                border: '1px solid var(--border-soft)',
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, coverage)}%`,
                  height: '100%',
                  backgroundColor: coverage >= 72 ? 'var(--sage)' : 'var(--amber)',
                  transition: 'width 120ms ease-out',
                }}
              />
            </div>
            <span className="tabular-nums" style={{ fontWeight: 800, fontSize: '0.9rem', minWidth: '42px' }}>
              {coverage}%
            </span>
          </div>
        </div>

        {/* Right: Mode, Target Info, Crayons & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center' }}>
          {/* Mode Selector */}
          <div
            role="radiogroup"
            aria-label="Velja stafi eða tölur"
            style={{
              display: 'flex',
              gap: '6px',
              backgroundColor: 'var(--bg-linen)',
              padding: '5px',
              borderRadius: '16px',
              border: '2px solid var(--border-soft)',
            }}
          >
            <button
              type="button"
              role="radio"
              aria-checked={traceMode === 'letters'}
              onClick={() => {
                audioEngine.playClick();
                handleModeSwitch('letters');
              }}
              style={{
                minHeight: '42px',
                padding: '6px 14px',
                borderRadius: '11px',
                fontWeight: 800,
                backgroundColor: traceMode === 'letters' ? 'var(--amber)' : 'transparent',
              }}
            >
              🔤 Stafir
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={traceMode === 'digits'}
              onClick={() => {
                audioEngine.playClick();
                handleModeSwitch('digits');
              }}
              style={{
                minHeight: '42px',
                padding: '6px 14px',
                borderRadius: '11px',
                fontWeight: 800,
                backgroundColor: traceMode === 'digits' ? 'var(--amber)' : 'transparent',
              }}
            >
              🔢 Tölur 0–9
            </button>
          </div>

          {/* Target Character Badge */}
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              void audioEngine.speak(target.audioKey, target.spokenText);
            }}
            style={{
              width: '100%',
              padding: '12px 18px',
              borderRadius: '20px',
              backgroundColor: 'var(--sage-light)',
              border: '2px solid var(--sage)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '2.5rem',
                fontWeight: 700,
                color: 'var(--sage-dark)',
                lineHeight: 1,
              }}
            >
              {target.char}
            </span>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 800, fontSize: '1rem' }}>{target.hint}</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--sage-dark)' }}>
                <Volume2 size={15} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                Hlusta á stafinn
              </div>
            </div>
          </button>

          {/* 5-Color Crayon Palette */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {CRAYONS.map((c) => {
              const active = crayonId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Litur: ${c.label}`}
                  aria-pressed={active}
                  onClick={() => {
                    audioEngine.playClick();
                    setCrayonId(c.id);
                  }}
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '50%',
                    background:
                      c.hex === 'rainbow'
                        ? 'conic-gradient(#D96B52, #E8A838, #3B7A57, #4A90B8, #7E5A9B, #D96B52)'
                        : c.hex,
                    border: active ? '4px solid #2C2A29' : '3px solid #FFFDF8',
                    boxShadow: active
                      ? '0 0 0 2px var(--amber)'
                      : '0 3px 6px rgba(44,42,41,0.18)',
                    transform: active ? 'scale(1.1)' : 'scale(1)',
                  }}
                />
              );
            })}
          </div>

          {/* Feedback */}
          <div
            aria-live="polite"
            style={{
              fontWeight: 800,
              fontSize: '1rem',
              color: solved ? 'var(--sage-dark)' : 'var(--ink-muted)',
              textAlign: 'center',
              minHeight: '24px',
            }}
          >
            {feedback}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
            <button
              type="button"
              className="paper-btn"
              disabled={solved}
              onClick={() => {
                audioEngine.playClick();
                initCharacter(target);
              }}
            >
              <Eraser size={20} />
              <span>Hreinsa</span>
            </button>

            {difficulty === 3 && (
              <button
                type="button"
                className="paper-btn paper-btn-amber"
                disabled={solved}
                onClick={() => {
                  audioEngine.playClick();
                  setPeekActive(true);
                  const t = window.setTimeout(() => setPeekActive(false), 1800);
                  timersRef.current.push(t);
                }}
              >
                <Eye size={20} />
                <span>Sýna staf</span>
              </button>
            )}

            <button
              type="button"
              className="paper-btn paper-btn-primary"
              disabled={solved || coverage < 52}
              onClick={completeCharacter}
              style={{ opacity: solved || coverage < 52 ? 0.55 : 1 }}
            >
              <Check size={20} />
              <span>Búin/n!</span>
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .tracing-layout {
          width: 100%;
          max-width: 860px;
          display: grid;
          grid-template-columns: minmax(260px, 360px) minmax(260px, 1fr);
          gap: 24px;
          align-items: center;
        }
        @media (max-width: 760px) {
          .tracing-layout {
            grid-template-columns: 1fr;
            gap: 16px;
          }
        }
      `}</style>
    </GameShell>
  );
};
