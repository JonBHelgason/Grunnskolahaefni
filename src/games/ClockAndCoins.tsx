import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Minus, Plus, Trash2, Volume2 } from 'lucide-react';
import {
  Difficulty,
  ICELANDIC_COINS,
  IcelandicCoin,
  PRAISE_PHRASES,
  RETRY_PHRASES,
  SHOP_ITEMS,
  ShopItem,
  WEEKDAYS,
  WeekdayItem,
} from '../engine/curriculum';
import { audioEngine } from '../engine/audio';
import { GameShell } from '../components/GameShell';

interface ClockAndCoinsProps {
  difficulty: Difficulty;
  onRecordResult: (itemKey: string, label: string, isCorrect: boolean) => void;
  onRoundComplete: (starsEarned: number) => string[];
  onBack: () => void;
  onOpenStickerBook: () => void;
}

type Mode = 'clock' | 'days' | 'shop';

const TOTAL_STEPS = 5;

const HOUR_NAMES_NEUTER: Record<number, string> = {
  1: 'eitt',
  2: 'tvö',
  3: 'þrjú',
  4: 'fjögur',
  5: 'fimm',
  6: 'sex',
  7: 'sjö',
  8: 'átta',
  9: 'níu',
  10: 'tíu',
  11: 'ellefu',
  12: 'tólf',
};

interface ClockTarget {
  hour: number;
  minute: 0 | 15 | 30 | 45;
  phrase: string;
  audioKey: string;
}

interface DaysQuestion {
  sequence: WeekdayItem[];
  missingIndex: number; // used on Stig 1 & 2
  options: WeekdayItem[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatClockTarget(hour: number, minute: 0 | 15 | 30 | 45): ClockTarget {
  const nextHour = (hour % 12) + 1;
  if (minute === 0) {
    return {
      hour,
      minute,
      phrase: `Klukkan er ${HOUR_NAMES_NEUTER[hour]}`,
      audioKey: `clock_h_${hour}`,
    };
  }
  if (minute === 15) {
    return {
      hour,
      minute,
      phrase: `Korter yfir ${HOUR_NAMES_NEUTER[hour]}`,
      audioKey: `clock_qpast_${hour}`,
    };
  }
  if (minute === 30) {
    return {
      hour,
      minute,
      phrase: `Klukkan er hálf ${HOUR_NAMES_NEUTER[nextHour]}`,
      audioKey: `clock_half_${nextHour}`,
    };
  }
  return {
    hour,
    minute,
    phrase: `Korter í ${HOUR_NAMES_NEUTER[nextHour]}`,
    audioKey: `clock_qto_${nextHour}`,
  };
}

function createClockTarget(difficulty: Difficulty, prevKey?: string): ClockTarget {
  const minuteChoices: (0 | 15 | 30 | 45)[] =
    difficulty === 1 ? [0] : difficulty === 2 ? [0, 30] : [0, 15, 30, 45];

  for (let attempt = 0; attempt < 10; attempt++) {
    const hour = 1 + Math.floor(Math.random() * 12);
    const minute = minuteChoices[Math.floor(Math.random() * minuteChoices.length)] ?? 0;
    const target = formatClockTarget(hour, minute);
    if (target.audioKey !== prevKey) return target;
  }
  return formatClockTarget(3, 0);
}

function createDaysQuestion(difficulty: Difficulty, prevStartId?: string): DaysQuestion {
  const startCandidates = WEEKDAYS.map((_, idx) => idx).filter(
    (idx) => WEEKDAYS[idx].id !== prevStartId
  );
  const startIdx = startCandidates[Math.floor(Math.random() * startCandidates.length)] ?? 0;

  if (difficulty === 1) {
    const first = WEEKDAYS[startIdx];
    const second = WEEKDAYS[(startIdx + 1) % 7];
    const distractors = shuffle(
      WEEKDAYS.filter((d) => d.id !== first.id && d.id !== second.id)
    ).slice(0, 2);
    return {
      sequence: [first, second],
      missingIndex: 1,
      options: shuffle([second, ...distractors]),
    };
  }

  if (difficulty === 2) {
    const seq = [
      WEEKDAYS[startIdx],
      WEEKDAYS[(startIdx + 1) % 7],
      WEEKDAYS[(startIdx + 2) % 7],
    ];
    const missingIndex = Math.random() < 0.6 ? 1 : 2;
    const answer = seq[missingIndex];
    const distractors = shuffle(WEEKDAYS.filter((d) => d.id !== answer.id)).slice(0, 3);
    return {
      sequence: seq,
      missingIndex,
      options: shuffle([answer, ...distractors]),
    };
  }

  // Stig 3: 4 consecutive days shuffled
  const seq = [0, 1, 2, 3].map((offset) => WEEKDAYS[(startIdx + offset) % 7]);
  return {
    sequence: seq,
    missingIndex: 0,
    options: shuffle(seq),
  };
}

function pickShopItem(difficulty: Difficulty, prevId?: string): ShopItem {
  const pool = SHOP_ITEMS.filter((i) => i.level === difficulty && i.id !== prevId);
  const fallback = SHOP_ITEMS.filter((i) => i.level === difficulty);
  const source = pool.length > 0 ? pool : fallback.length > 0 ? fallback : SHOP_ITEMS;
  return source[Math.floor(Math.random() * source.length)] ?? SHOP_ITEMS[0];
}

export const ClockAndCoins: React.FC<ClockAndCoinsProps> = ({
  difficulty,
  onRecordResult,
  onRoundComplete,
  onBack,
  onOpenStickerBook,
}) => {
  const [mode, setMode] = useState<Mode>('clock');
  const [step, setStep] = useState(0);

  // Clock state
  const [clockTarget, setClockTarget] = useState<ClockTarget>(() => createClockTarget(difficulty));
  const [selHour, setSelHour] = useState<number>(12);
  const [selMinute, setSelMinute] = useState<0 | 15 | 30 | 45>(0);

  // Days state
  const [daysQ, setDaysQ] = useState<DaysQuestion>(() => createDaysQuestion(difficulty));
  const [dayOrderSlots, setDayOrderSlots] = useState<(WeekdayItem | null)[]>([null, null, null, null]);

  // Shop state
  const [shopItem, setShopItem] = useState<ShopItem>(() => pickShopItem(difficulty));
  const [trayCoins, setTrayCoins] = useState<IcelandicCoin[]>([]);

  // Shared round state
  const [solved, setSolved] = useState(false);
  const [wobble, setWobble] = useState(false);
  const [feedback, setFeedback] = useState('Stilltu klukkuna á réttan tíma!');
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

  const speakCurrent = useCallback(() => {
    if (mode === 'clock') {
      void audioEngine.speak(clockTarget.audioKey, clockTarget.phrase);
    } else if (mode === 'days') {
      if (difficulty === 3) {
        void audioEngine.speak('prompt_days', 'Raðaðu vikudögunum í rétta röð!');
      } else {
        const anchor = daysQ.sequence[0];
        void audioEngine.speak(anchor.audioKey, anchor.name);
      }
    } else {
      void audioEngine.speak('prompt_shop', 'Borgaðu með íslenskum krónum í sjoppunni!');
    }
  }, [clockTarget, daysQ.sequence, difficulty, mode]);

  useEffect(() => {
    if (!roundDone) {
      const t = window.setTimeout(() => speakCurrent(), 220);
      return () => window.clearTimeout(t);
    }
  }, [roundDone, speakCurrent]);

  const resetAll = (nextMode: Mode) => {
    clearTimers();
    setMode(nextMode);
    setStep(0);
    setSolved(false);
    setWobble(false);
    setRoundDone(false);
    setNewlyUnlockedIds([]);
    if (nextMode === 'clock') {
      setClockTarget(createClockTarget(difficulty));
      setSelHour(12);
      setSelMinute(0);
      setFeedback('Stilltu klukkuna á réttan tíma!');
    } else if (nextMode === 'days') {
      setDaysQ(createDaysQuestion(difficulty));
      setDayOrderSlots([null, null, null, null]);
      setFeedback(
        difficulty === 3 ? 'Raðaðu dögunum í rétta röð!' : 'Hvaða dagur á að vera í kassanum?'
      );
    } else {
      setShopItem(pickShopItem(difficulty));
      setTrayCoins([]);
      setFeedback('Settu rétta upphæð í peningabakkann!');
    }
  };

  const advanceStep = useCallback(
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
          if (mode === 'clock') {
            setClockTarget((prev) => createClockTarget(difficulty, prev.audioKey));
            setSelHour(12);
            setSelMinute(0);
            setFeedback('Stilltu klukkuna á réttan tíma!');
          } else if (mode === 'days') {
            setDaysQ((prev) => createDaysQuestion(difficulty, prev.sequence[0]?.id));
            setDayOrderSlots([null, null, null, null]);
            setFeedback(
              difficulty === 3 ? 'Raðaðu dögunum í rétta röð!' : 'Hvaða dagur á að vera í kassanum?'
            );
          } else {
            setShopItem((prev) => pickShopItem(difficulty, prev.id));
            setTrayCoins([]);
            setFeedback('Settu rétta upphæð í peningabakkann!');
          }
        }
      }, delayMs);
      timersRef.current.push(t);
    },
    [difficulty, mode, onRoundComplete, step]
  );

  const triggerWrong = (msg: string) => {
    audioEngine.playRetry();
    setWobble(true);
    setFeedback(msg);
    const retry = RETRY_PHRASES[Math.floor(Math.random() * RETRY_PHRASES.length)];
    void audioEngine.speak(retry.audioKey, retry.text);
    const t = window.setTimeout(() => setWobble(false), 360);
    timersRef.current.push(t);
  };

  // Clock handlers
  const handleCheckClock = () => {
    if (solved || roundDone) return;
    if (selHour === clockTarget.hour && selMinute === clockTarget.minute) {
      setSolved(true);
      audioEngine.playSuccess();
      onRecordResult(`clock-${clockTarget.audioKey}`, clockTarget.phrase, true);
      const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
      setFeedback(`${praise.text} ${clockTarget.phrase}!`);
      void audioEngine.speak(praise.audioKey, praise.text);
      advanceStep(1150);
    } else {
      onRecordResult(`clock-${clockTarget.audioKey}`, clockTarget.phrase, false);
      triggerWrong('Næstum því — athugaðu bæði stóra og litla vísinn!');
    }
  };

  // Days handlers
  const handleSelectDayOption = (day: WeekdayItem) => {
    if (solved || roundDone) return;
    audioEngine.playClick();
    void audioEngine.speak(day.audioKey, day.name);

    if (difficulty <= 2) {
      const targetDay = daysQ.sequence[daysQ.missingIndex];
      if (day.id === targetDay.id) {
        setSolved(true);
        audioEngine.playSuccess();
        onRecordResult(`day-${targetDay.id}`, targetDay.name, true);
        const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
        setFeedback(`${praise.text} ${targetDay.name}!`);
        advanceStep(1050);
      } else {
        onRecordResult(`day-${targetDay.id}`, targetDay.name, false);
        triggerWrong('Ekki alveg — hugsaðu um röðina í vikunni!');
      }
      return;
    }

    // Stig 3: fill 4-slot order
    if (dayOrderSlots.some((s) => s?.id === day.id)) return;
    const emptyIdx = dayOrderSlots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;

    const nextSlots = [...dayOrderSlots];
    nextSlots[emptyIdx] = day;
    setDayOrderSlots(nextSlots);

    if (nextSlots.every((s) => s !== null)) {
      const isRight = nextSlots.every((s, idx) => s?.id === daysQ.sequence[idx].id);
      if (isRight) {
        setSolved(true);
        audioEngine.playSuccess();
        onRecordResult(`days-seq-${daysQ.sequence[0].id}`, daysQ.sequence[0].name, true);
        const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
        setFeedback(`${praise.text} Rétt röð!`);
        advanceStep(1150);
      } else {
        onRecordResult(`days-seq-${daysQ.sequence[0].id}`, daysQ.sequence[0].name, false);
        triggerWrong('Næstum því! Prófaðu röðina aftur.');
        const resetTimer = window.setTimeout(() => {
          setDayOrderSlots([null, null, null, null]);
        }, 650);
        timersRef.current.push(resetTimer);
      }
    }
  };

  // Shop handlers
  const availableCoins = ICELANDIC_COINS.filter((c) =>
    difficulty === 1 ? c.value <= 10 : difficulty === 2 ? c.value <= 50 : c.value <= 100
  );
  const trayTotal = trayCoins.reduce((sum, c) => sum + c.value, 0);

  const handleAddCoin = (coin: IcelandicCoin) => {
    if (solved || roundDone) return;
    if (trayCoins.length >= 12) {
      audioEngine.playRetry();
      setFeedback('Hámark 12 peningar á bakkanum — notaðu stærri mynt!');
      return;
    }
    audioEngine.playCoin();
    setTrayCoins((prev) => [...prev, coin]);
  };

  const handleRemoveCoin = (idx: number) => {
    if (solved || roundDone) return;
    audioEngine.playClick();
    setTrayCoins((prev) => prev.filter((_, i) => i !== idx));
  };

  const handlePay = () => {
    if (solved || roundDone) return;
    if (trayTotal === shopItem.price) {
      setSolved(true);
      audioEngine.playSuccess();
      onRecordResult(`shop-${shopItem.id}`, `${shopItem.name} (${shopItem.price} kr.)`, true);
      const praise = PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)];
      setFeedback(`${praise.text} Þú borgaðir ${shopItem.price} kr.!`);
      void audioEngine.speak(praise.audioKey, praise.text);
      advanceStep(1150);
    } else {
      onRecordResult(`shop-${shopItem.id}`, `${shopItem.name} (${shopItem.price} kr.)`, false);
      const diff = shopItem.price - trayTotal;
      triggerWrong(
        diff > 0 ? `Vantar ${diff} kr. í viðbót!` : `Þetta er ${Math.abs(diff)} kr. of mikið!`
      );
    }
  };

  const hourAngle = (selHour % 12) * 30 + (selMinute / 60) * 30;
  const minuteAngle = selMinute * 6;
  const minuteChoices: (0 | 15 | 30 | 45)[] =
    difficulty === 1 ? [0] : difficulty === 2 ? [0, 30] : [0, 15, 30, 45];

  return (
    <GameShell
      title="Klukkan & krónur"
      emoji="🕰️"
      difficulty={difficulty}
      step={step}
      totalSteps={TOTAL_STEPS}
      roundDone={roundDone}
      starsEarned={starsEarned}
      newlyUnlockedStickerIds={newlyUnlockedIds}
      onBack={onBack}
      onReplayAudio={speakCurrent}
      onPlayAgain={() => resetAll(mode)}
      onOpenStickerBook={onOpenStickerBook}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '900px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        {/* Mode Selector */}
        <div
          role="radiogroup"
          aria-label="Velja verkefni"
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
          {[
            { id: 'clock' as Mode, label: '🕰️ Klukkan' },
            { id: 'days' as Mode, label: '📅 Vikudagar' },
            { id: 'shop' as Mode, label: '🪙 Sjoppan' },
          ].map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  audioEngine.playClick();
                  resetAll(m.id);
                }}
                style={{
                  minHeight: '44px',
                  padding: '8px 16px',
                  borderRadius: '12px',
                  fontWeight: 800,
                  fontSize: '0.98rem',
                  backgroundColor: active ? 'var(--sage)' : 'transparent',
                  color: active ? '#ffffff' : 'var(--ink-primary)',
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* MODE 1: ANALOG CLOCK */}
        {mode === 'clock' && (
          <div className="clock-layout">
            {/* Analog Clock Dial */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <svg
                viewBox="0 0 240 240"
                aria-label={`Klukka stillt á ${selHour}:${String(selMinute).padStart(2, '0')}`}
                style={{
                  width: 'min(100%, 290px)',
                  height: 'auto',
                  filter: 'drop-shadow(0 8px 14px rgba(44,42,41,0.12))',
                }}
              >
                <circle cx="120" cy="120" r="112" fill="#FFFDF8" stroke="#3B7A57" strokeWidth="7" />
                <circle cx="120" cy="120" r="102" fill="none" stroke="#E1D6C3" strokeWidth="2" />

                {/* 12 Hour Ticks & Clickable Numbers */}
                {Array.from({ length: 12 }).map((_, i) => {
                  const num = i === 0 ? 12 : i;
                  const rad = (num * 30 * Math.PI) / 180;
                  const tx = 120 + 82 * Math.sin(rad);
                  const ty = 120 - 82 * Math.cos(rad);
                  const x1 = 120 + 96 * Math.sin(rad);
                  const y1 = 120 - 96 * Math.cos(rad);
                  const x2 = 120 + 104 * Math.sin(rad);
                  const y2 = 120 - 104 * Math.cos(rad);
                  const isSelected = selHour === num;

                  return (
                    <g
                      key={num}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        if (solved || roundDone) return;
                        audioEngine.playClick();
                        setSelHour(num);
                      }}
                    >
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#6B655E" strokeWidth="2.5" strokeLinecap="round" />
                      <circle
                        cx={tx}
                        cy={ty}
                        r="15"
                        fill={isSelected ? '#E4F0E8' : 'transparent'}
                        stroke={isSelected ? '#3B7A57' : 'none'}
                        strokeWidth="2"
                      />
                      <text
                        x={tx}
                        y={ty + 6}
                        textAnchor="middle"
                        fontSize="17"
                        fontWeight="800"
                        fontFamily="Fredoka, Nunito, sans-serif"
                        fill={isSelected ? '#2B5C40' : '#2C2A29'}
                      >
                        {num}
                      </text>
                    </g>
                  );
                })}

                {/* Hour Hand */}
                <g transform={`rotate(${hourAngle} 120 120)`}>
                  <line
                    x1="120"
                    y1="124"
                    x2="120"
                    y2="68"
                    stroke="#2B5C40"
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                </g>

                {/* Minute Hand */}
                <g transform={`rotate(${minuteAngle} 120 120)`}>
                  <line
                    x1="120"
                    y1="126"
                    x2="120"
                    y2="42"
                    stroke="#D96B52"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                </g>

                <circle cx="120" cy="120" r="8" fill="#E8A838" stroke="#2C2A29" strokeWidth="2.5" />
              </svg>
            </div>

            {/* Clock Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  void audioEngine.speak(clockTarget.audioKey, clockTarget.phrase);
                }}
                style={{
                  width: '100%',
                  padding: '14px 18px',
                  borderRadius: '20px',
                  backgroundColor: 'var(--amber-light)',
                  border: '2px solid var(--amber)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.35rem',
                  fontWeight: 700,
                }}
              >
                <Volume2 size={22} />
                <span>{clockTarget.phrase}</span>
              </button>

              {/* Hour Step Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  type="button"
                  className="paper-btn"
                  disabled={solved}
                  onClick={() => {
                    audioEngine.playClick();
                    setSelHour((h) => (h === 1 ? 12 : h - 1));
                  }}
                >
                  <Minus size={20} />
                  <span>1 klst</span>
                </button>
                <div
                  className="tabular-nums"
                  style={{
                    minWidth: '94px',
                    textAlign: 'center',
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.55rem',
                    fontWeight: 700,
                    padding: '8px 12px',
                    borderRadius: '14px',
                    backgroundColor: 'var(--bg-linen)',
                  }}
                >
                  {selHour}:{String(selMinute).padStart(2, '0')}
                </div>
                <button
                  type="button"
                  className="paper-btn"
                  disabled={solved}
                  onClick={() => {
                    audioEngine.playClick();
                    setSelHour((h) => (h === 12 ? 1 : h + 1));
                  }}
                >
                  <Plus size={20} />
                  <span>1 klst</span>
                </button>
              </div>

              {/* Minute Pills (Stig 2 & 3) */}
              {minuteChoices.length > 1 && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                  {minuteChoices.map((m) => {
                    const active = selMinute === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        disabled={solved}
                        onClick={() => {
                          audioEngine.playClick();
                          setSelMinute(m);
                        }}
                        style={{
                          minHeight: '48px',
                          minWidth: '64px',
                          padding: '8px 14px',
                          borderRadius: '14px',
                          fontWeight: 800,
                          fontSize: '1.05rem',
                          backgroundColor: active ? 'var(--coral)' : '#FFFDF8',
                          color: active ? '#ffffff' : 'var(--ink-primary)',
                          border: `2px solid ${active ? '#B34D36' : 'var(--border-soft)'}`,
                        }}
                      >
                        :{String(m).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>
              )}

              <div
                aria-live="polite"
                className={wobble ? 'animate-wobble' : ''}
                style={{
                  fontWeight: 800,
                  fontSize: '1.05rem',
                  color: solved ? 'var(--sage-dark)' : 'var(--ink-muted)',
                  textAlign: 'center',
                }}
              >
                {feedback}
              </div>

              <button
                type="button"
                className="paper-btn paper-btn-primary"
                disabled={solved}
                onClick={handleCheckClock}
                style={{ minWidth: '180px', fontSize: '1.15rem' }}
              >
                <Check size={22} />
                <span>Athuga!</span>
              </button>
            </div>
          </div>
        )}

        {/* MODE 2: WEEKDAYS */}
        {mode === 'days' && (
          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '18px',
            }}
          >
            {/* Sequence Row */}
            <div
              className={wobble ? 'animate-wobble' : ''}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                padding: '16px',
                borderRadius: '22px',
                backgroundColor: 'var(--bg-linen)',
                border: '2px solid var(--border-soft)',
                width: '100%',
              }}
            >
              {difficulty <= 2
                ? daysQ.sequence.map((day, idx) => {
                    const isMissing = idx === daysQ.missingIndex && !solved;
                    return (
                      <React.Fragment key={`${day.id}-${idx}`}>
                        {idx > 0 && (
                          <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--ink-muted)' }}>
                            →
                          </span>
                        )}
                        <div
                          style={{
                            minWidth: '142px',
                            minHeight: '78px',
                            padding: '10px 16px',
                            borderRadius: '18px',
                            backgroundColor: isMissing ? '#FFFDF8' : '#FFFDF8',
                            border: `3px ${isMissing ? 'dashed' : 'solid'} ${
                              isMissing ? 'var(--amber-dark)' : day.color
                            }`,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                          }}
                        >
                          {isMissing ? (
                            <span style={{ fontWeight: 800, fontSize: '1.25rem', color: 'var(--amber-dark)' }}>
                              ? Dagur
                            </span>
                          ) : (
                            <>
                              <span style={{ fontSize: '1.7rem', lineHeight: 1 }}>{day.emoji}</span>
                              <span style={{ fontWeight: 800, fontSize: '1.05rem' }}>{day.name}</span>
                            </>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })
                : dayOrderSlots.map((slotDay, idx) => (
                    <React.Fragment key={idx}>
                      {idx > 0 && (
                        <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--ink-muted)' }}>
                          →
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!solved && slotDay) {
                            audioEngine.playClick();
                            const next = [...dayOrderSlots];
                            next[idx] = null;
                            setDayOrderSlots(next);
                          }
                        }}
                        style={{
                          minWidth: '132px',
                          minHeight: '76px',
                          padding: '10px 14px',
                          borderRadius: '18px',
                          backgroundColor: '#FFFDF8',
                          border: `3px ${slotDay ? 'solid' : 'dashed'} ${
                            slotDay ? slotDay.color : 'var(--border-soft)'
                          }`,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                        }}
                      >
                        {slotDay ? (
                          <>
                            <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>{slotDay.emoji}</span>
                            <span style={{ fontWeight: 800, fontSize: '0.98rem' }}>{slotDay.name}</span>
                          </>
                        ) : (
                          <span style={{ fontWeight: 800, color: 'var(--ink-muted)' }}>{idx + 1}. dagur</span>
                        )}
                      </button>
                    </React.Fragment>
                  ))}
            </div>

            <div
              aria-live="polite"
              style={{
                fontWeight: 800,
                fontSize: '1.1rem',
                color: solved ? 'var(--sage-dark)' : 'var(--ink-muted)',
                textAlign: 'center',
              }}
            >
              {feedback}
            </div>

            {/* Day Choices */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
              {daysQ.options.map((opt) => {
                const used = difficulty === 3 && dayOrderSlots.some((s) => s?.id === opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={solved || used}
                    onClick={() => handleSelectDayOption(opt)}
                    className="paper-btn"
                    style={{
                      minWidth: '148px',
                      minHeight: '68px',
                      borderColor: opt.color,
                      opacity: used ? 0.35 : 1,
                    }}
                  >
                    <span style={{ fontSize: '1.6rem', lineHeight: 1 }}>{opt.emoji}</span>
                    <span>{opt.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* MODE 3: ICELANDIC COINS SHOP */}
        {mode === 'shop' && (
          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            {/* Shop Item + Payment Tray */}
            <div className="shop-top-row">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  void audioEngine.speak(shopItem.audioKey, shopItem.name);
                }}
                style={{
                  padding: '14px 20px',
                  borderRadius: '22px',
                  backgroundColor: 'var(--amber-light)',
                  border: '3px solid var(--amber)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <span style={{ fontSize: '3.2rem', lineHeight: 1 }}>{shopItem.emoji}</span>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
                    {shopItem.name}
                  </div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--sage-dark)' }}
                  >
                    Verð: {shopItem.price} kr.
                  </div>
                </div>
              </button>

              {/* Tray */}
              <div
                className={wobble ? 'animate-wobble' : ''}
                style={{
                  flex: 1,
                  minHeight: '94px',
                  padding: '10px 14px',
                  borderRadius: '22px',
                  backgroundColor: 'var(--bg-linen)',
                  border: '2px dashed var(--border-soft)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, color: 'var(--ink-muted)' }}>Peningabakki</span>
                  <span
                    className="tabular-nums"
                    style={{
                      fontWeight: 800,
                      fontSize: '1.15rem',
                      color: trayTotal === shopItem.price ? 'var(--sage-dark)' : 'var(--ink-primary)',
                    }}
                  >
                    Borgað: {trayTotal} kr.
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  {trayCoins.length === 0 ? (
                    <span style={{ color: 'var(--ink-muted)', fontWeight: 700, fontSize: '0.95rem' }}>
                      Ýttu á íslenskar krónur hér að neðan...
                    </span>
                  ) : (
                    trayCoins.map((coin, idx) => (
                      <button
                        key={`${coin.value}-${idx}`}
                        type="button"
                        disabled={solved}
                        onClick={() => handleRemoveCoin(idx)}
                        aria-label={`Fjarlægja ${coin.label}`}
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '50%',
                          backgroundColor: coin.bgColor,
                          border: `3px solid ${coin.borderColor}`,
                          boxShadow: '0 3px 0 rgba(44,42,41,0.2)',
                          fontWeight: 800,
                          fontSize: '0.9rem',
                          color: '#2C2A29',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {coin.value}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div
              aria-live="polite"
              style={{
                fontWeight: 800,
                fontSize: '1.05rem',
                color: solved ? 'var(--sage-dark)' : 'var(--ink-muted)',
                textAlign: 'center',
              }}
            >
              {feedback}
            </div>

            {/* Available Icelandic Coins */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', alignItems: 'center' }}>
              {availableCoins.map((coin) => (
                <button
                  key={coin.value}
                  type="button"
                  disabled={solved}
                  onClick={() => handleAddCoin(coin)}
                  aria-label={`Setja ${coin.label} (${coin.motifName})`}
                  style={{
                    width: `${coin.sizePx}px`,
                    height: `${coin.sizePx}px`,
                    borderRadius: '50%',
                    backgroundColor: coin.bgColor,
                    border: `4px solid ${coin.borderColor}`,
                    boxShadow: `0 5px 0 ${coin.borderColor}, 0 8px 14px rgba(44,42,41,0.14)`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#2C2A29',
                    fontWeight: 800,
                  }}
                >
                  <span style={{ fontSize: '1.2rem', lineHeight: 1 }} aria-hidden="true">
                    {coin.motif}
                  </span>
                  <span className="tabular-nums" style={{ fontSize: '0.95rem', lineHeight: 1.1 }}>
                    {coin.value} kr
                  </span>
                </button>
              ))}
            </div>

            {/* Pay & Clear Actions */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                type="button"
                className="paper-btn paper-btn-primary"
                disabled={solved || trayCoins.length === 0}
                onClick={handlePay}
                style={{ minWidth: '160px', opacity: solved || trayCoins.length === 0 ? 0.6 : 1 }}
              >
                <Check size={22} />
                <span>Borga!</span>
              </button>
              <button
                type="button"
                className="paper-btn"
                disabled={solved || trayCoins.length === 0}
                onClick={() => {
                  audioEngine.playClick();
                  setTrayCoins([]);
                }}
                aria-label="Hreinsa bakka"
                style={{ color: 'var(--coral)', opacity: solved || trayCoins.length === 0 ? 0.5 : 1 }}
              >
                <Trash2 size={20} />
                <span>Hreinsa</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .clock-layout {
          width: 100%;
          display: grid;
          grid-template-columns: minmax(240px, 310px) minmax(260px, 1fr);
          gap: 24px;
          align-items: center;
        }
        .shop-top-row {
          width: 100%;
          display: flex;
          gap: 14px;
          align-items: stretch;
          flex-wrap: wrap;
        }
        @media (max-width: 760px) {
          .clock-layout {
            grid-template-columns: 1fr;
            gap: 14px;
          }
        }
      `}</style>
    </GameShell>
  );
};
