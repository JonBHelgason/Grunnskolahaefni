import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Mic,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CONFUSABLE_PRESET_LETTERS,
  Difficulty,
  GAMES,
  GameId,
  ICELANDIC_ALPHABET,
  PRAISE_PHRASES,
  RETRY_PHRASES,
  SPECIAL_ICELANDIC_LETTERS,
} from '../engine/curriculum';
import { AppState } from '../engine/storage';
import { audioEngine } from '../engine/audio';
import { getProgressSummary } from '../engine/progress';
import {
  deleteParentRecording,
  listParentRecordingKeys,
  saveParentRecording,
} from '../engine/voiceStore';

interface ParentCornerProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onResetProgress: () => void;
  onBack: () => void;
}

const RECORDABLE_PHRASES = [
  ...PRAISE_PHRASES.map((p) => ({ key: p.audioKey, label: p.text })),
  ...RETRY_PHRASES.map((p) => ({ key: p.audioKey, label: p.text })),
  { key: 'round_done', label: 'Frábær umferð! Þú vannst þér inn stjörnur!' },
];

export const ParentCorner: React.FC<ParentCornerProps> = ({
  state,
  onUpdateState,
  onResetProgress,
  onBack,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [gateNums] = useState(() => {
    const a = 4 + Math.floor(Math.random() * 5); // 4..8
    const b = 3 + Math.floor(Math.random() * 6); // 3..8
    return { a, b, answer: a * b };
  });
  const [gateInput, setGateInput] = useState('');
  const [gateError, setGateError] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);

  const [recordedKeys, setRecordedKeys] = useState<string[]>([]);
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!unlocked) return;
    void listParentRecordingKeys().then(setRecordedKeys);
  }, [unlocked]);

  const stopHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  const startHold = () => {
    stopHold();
    const start = Date.now();
    holdTimerRef.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / 2000) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        stopHold();
        setUnlocked(true);
      }
    }, 40);
  };

  const handleGateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(gateInput.trim()) === gateNums.answer) {
      setGateError(false);
      setUnlocked(true);
    } else {
      setGateError(true);
    }
  };

  const handleStartRecord = async (key: string) => {
    setRecorderError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setRecorderError('Hljóðupptaka er ekki studd í þessum vafra.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        await saveParentRecording(key, blob);
        const keys = await listParentRecordingKeys();
        setRecordedKeys(keys);
        setRecordingKey(null);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingKey(key);
    } catch {
      setRecorderError('Ekki tókst að opna hljóðnema. Athugaðu heimildir í Safari.');
    }
  };

  const handleStopRecord = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleDeleteRecording = async (key: string) => {
    await deleteParentRecording(key);
    const keys = await listParentRecordingKeys();
    setRecordedKeys(keys);
  };

  if (!unlocked) {
    return (
      <div className="app-screen" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div
          className="paper-card"
          style={{
            maxWidth: '480px',
            width: '100%',
            padding: '32px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            textAlign: 'center',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <button type="button" className="paper-btn" onClick={onBack}>
              <ArrowLeft size={22} />
              <span>Til baka</span>
            </button>
          </div>

          <h1 style={{ fontSize: '1.9rem', color: 'var(--sage-dark)' }}>Foreldrahorn</h1>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontWeight: 700 }}>
            Til að opna stillingar þarftu að svara dæminu eða halda inni takkanum í 2 sekúndur.
          </p>

          <form onSubmit={handleGateSubmit} style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <label
              htmlFor="parent-gate-input"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                fontSize: '1.35rem',
                fontWeight: 800,
              }}
            >
              {gateNums.a} × {gateNums.b} =
            </label>
            <input
              id="parent-gate-input"
              type="number"
              inputMode="numeric"
              value={gateInput}
              onChange={(e) => {
                setGateInput(e.target.value);
                setGateError(false);
              }}
              style={{
                width: '96px',
                minHeight: '52px',
                borderRadius: '14px',
                border: `2px solid ${gateError ? 'var(--coral)' : 'var(--border-soft)'}`,
                padding: '8px 12px',
                fontSize: '1.25rem',
                fontWeight: 800,
                textAlign: 'center',
              }}
            />
            <button type="submit" className="paper-btn paper-btn-primary">
              Opna
            </button>
          </form>
          {gateError && (
            <p style={{ margin: 0, color: 'var(--coral)', fontWeight: 700 }}>
              Ekki alveg rétt — reyndu aftur!
            </p>
          )}

          <div style={{ borderTop: '1px solid var(--border-soft)', paddingTop: '16px' }}>
            <button
              type="button"
              className="paper-btn paper-btn-amber"
              onPointerDown={startHold}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              style={{ width: '100%', position: 'relative', overflow: 'hidden' }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${holdProgress}%`,
                  backgroundColor: 'rgba(59, 122, 87, 0.25)',
                }}
              />
              <span style={{ position: 'relative' }}>Halda inni í 2 sekúndur til að opna</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const summary = getProgressSummary(state);
  const focusSet = new Set(state.focusLetters);

  const toggleFocusLetter = (upper: string) => {
    onUpdateState((prev) => {
      const next = new Set(prev.focusLetters);
      if (next.has(upper)) next.delete(upper);
      else next.add(upper);
      return { ...prev, focusLetters: Array.from(next) };
    });
  };

  const setDifficulty = (gameId: GameId, level: Difficulty) => {
    audioEngine.playClick();
    onUpdateState((prev) => ({
      ...prev,
      gameDifficulty: { ...prev.gameDifficulty, [gameId]: level },
    }));
  };

  return (
    <div className="app-screen" style={{ gap: '16px', maxWidth: '1080px', margin: '0 auto' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <button type="button" className="paper-btn" onClick={onBack}>
          <ArrowLeft size={22} />
          <span>Aftur á eyjuna</span>
        </button>
        <h1 style={{ fontSize: '1.85rem', color: 'var(--sage-dark)' }}>Foreldrahorn & Stillingar</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="paper-btn"
            onClick={() =>
              onUpdateState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
          >
            {state.soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
            <span>{state.soundEnabled ? 'Hljóð á' : 'Hljóð af'}</span>
          </button>
        </div>
      </header>

      {/* Child Name + Progress Overview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '16px',
        }}
      >
        <section className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h2 style={{ fontSize: '1.3rem' }}>Barn og nafn á eyju</h2>
          <label htmlFor="child-name-input" style={{ fontWeight: 700, color: 'var(--ink-muted)' }}>
            Nafn stráksins (birtist í titli eyjunnar)
          </label>
          <input
            id="child-name-input"
            type="text"
            placeholder="t.d. Jón, Ari, Kári..."
            value={state.childName}
            onChange={(e) =>
              onUpdateState((prev) => ({ ...prev, childName: e.target.value }))
            }
            style={{
              minHeight: '50px',
              borderRadius: '14px',
              border: '2px solid var(--border-soft)',
              padding: '10px 14px',
              fontSize: '1.1rem',
              fontWeight: 700,
              backgroundColor: 'var(--bg-paper)',
            }}
          />
        </section>

        <section className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h2 style={{ fontSize: '1.3rem' }}>Framfarayfirlit</h2>
          <div style={{ display: 'flex', gap: '20px', fontWeight: 800 }}>
            <span>Umferðir kláraðar: <span className="tabular-nums">{summary.totalRounds}</span></span>
            <span>Stjörnur alls: <span className="tabular-nums">{state.stars}</span></span>
          </div>
          <div style={{ fontSize: '0.95rem' }}>
            <strong>Gengur mjög vel:</strong>{' '}
            {summary.strengths.length > 0
              ? summary.strengths.map((s) => `${s.label} (${s.correct}/${s.attempts})`).join(', ')
              : 'Spilaðu nokkrar umferðir til að sjá styrkleika.'}
          </div>
          <div style={{ fontSize: '0.95rem' }}>
            <strong>Gott að æfa betur:</strong>{' '}
            {summary.needsPractice.length > 0
              ? summary.needsPractice.map((s) => `${s.label} (${s.correct}/${s.attempts})`).join(', ')
              : 'Engin sérstök atriði komin fram enn.'}
          </div>
        </section>
      </div>

      {/* Independent Difficulty Per Game */}
      <section className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <h2 style={{ fontSize: '1.35rem' }}>Erfiðleikastig fyrir hvern leik</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '12px' }}>
          {GAMES.map((game) => {
            const current = state.gameDifficulty[game.id] ?? 1;
            return (
              <div
                key={game.id}
                style={{
                  padding: '14px',
                  borderRadius: '16px',
                  backgroundColor: 'var(--bg-paper)',
                  border: '1px solid var(--border-soft)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  opacity: game.implemented ? 1 : 0.72,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                    {game.emoji} {game.title}
                  </span>
                  {!game.implemented && (
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
                      Áfangi 3
                    </span>
                  )}
                </div>

                {/* Segmented Level Selector */}
                <div
                  role="radiogroup"
                  aria-label={`Stig fyrir ${game.title}`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: '6px',
                    backgroundColor: 'var(--bg-linen)',
                    padding: '4px',
                    borderRadius: '12px',
                  }}
                >
                  {([1, 2, 3] as Difficulty[]).map((lvl) => {
                    const active = current === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setDifficulty(game.id, lvl)}
                        style={{
                          minHeight: '40px',
                          borderRadius: '9px',
                          fontWeight: 800,
                          backgroundColor: active ? 'var(--sage)' : 'transparent',
                          color: active ? '#ffffff' : 'var(--ink-primary)',
                        }}
                      >
                        Stig {lvl}
                      </button>
                    );
                  })}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                  {game.levelDescriptions[current]}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Focus Letters */}
      <section className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <h2 style={{ fontSize: '1.35rem' }}>Áherslustafir í Stafaveiði</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="paper-btn"
              style={{ minHeight: '42px', padding: '6px 14px', fontSize: '0.9rem' }}
              onClick={() =>
                onUpdateState((prev) => ({
                  ...prev,
                  focusLetters: Array.from(new Set([...prev.focusLetters, ...CONFUSABLE_PRESET_LETTERS])),
                }))
              }
            >
              + B/D/Þ/Ð ruglingsstafir
            </button>
            <button
              type="button"
              className="paper-btn"
              style={{ minHeight: '42px', padding: '6px 14px', fontSize: '0.9rem' }}
              onClick={() =>
                onUpdateState((prev) => ({
                  ...prev,
                  focusLetters: Array.from(new Set([...prev.focusLetters, ...SPECIAL_ICELANDIC_LETTERS])),
                }))
              }
            >
              + Séríslenskir stafir
            </button>
            <button
              type="button"
              className="paper-btn"
              style={{ minHeight: '42px', padding: '6px 14px', fontSize: '0.9rem' }}
              onClick={() => onUpdateState((prev) => ({ ...prev, focusLetters: [] }))}
            >
              Hreinsa
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {ICELANDIC_ALPHABET.map((letter) => {
            const active = focusSet.has(letter.upper);
            return (
              <button
                key={letter.upper}
                type="button"
                onClick={() => toggleFocusLetter(letter.upper)}
                aria-pressed={active}
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  fontWeight: 800,
                  fontSize: '1.15rem',
                  backgroundColor: active ? 'var(--sage)' : 'var(--bg-paper)',
                  color: active ? '#ffffff' : 'var(--ink-primary)',
                  border: `2px solid ${active ? 'var(--sage-dark)' : 'var(--border-soft)'}`,
                }}
              >
                {letter.upper}
              </button>
            );
          })}
        </div>
      </section>

      {/* Parent Voice Recorder */}
      <section className="paper-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h2 style={{ fontSize: '1.35rem' }}>Rödd foreldris (taka upp eigið hrós)</h2>
        <p style={{ margin: 0, color: 'var(--ink-muted)', fontWeight: 600 }}>
          Leikurinn notar íslenskan talgervil sjálfgefið, en þú getur tekið upp þína eigin rödd fyrir hróssetningar hér:
        </p>
        {recorderError && (
          <div style={{ color: 'var(--coral)', fontWeight: 700 }}>{recorderError}</div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
          {RECORDABLE_PHRASES.map((phrase) => {
            const hasCustom = recordedKeys.includes(phrase.key);
            const isRecording = recordingKey === phrase.key;
            return (
              <div
                key={phrase.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '14px',
                  backgroundColor: 'var(--bg-paper)',
                  border: '1px solid var(--border-soft)',
                }}
              >
                <div style={{ fontWeight: 700 }}>
                  {phrase.label}{' '}
                  {hasCustom && (
                    <span style={{ color: 'var(--sage)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <Check size={15} /> Þín rödd
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="paper-btn"
                    style={{ minHeight: '42px', minWidth: '42px', padding: '6px 10px' }}
                    aria-label={`Spila ${phrase.label}`}
                    onClick={() => void audioEngine.speak(phrase.key, phrase.label)}
                  >
                    <Play size={16} />
                  </button>
                  {isRecording ? (
                    <button
                      type="button"
                      className="paper-btn"
                      style={{
                        minHeight: '42px',
                        minWidth: '42px',
                        padding: '6px 10px',
                        backgroundColor: 'var(--coral)',
                        color: '#fff',
                      }}
                      aria-label="Stöðva upptöku"
                      onClick={handleStopRecord}
                    >
                      <Square size={16} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="paper-btn"
                      style={{ minHeight: '42px', minWidth: '42px', padding: '6px 10px' }}
                      aria-label={`Taka upp ${phrase.label}`}
                      onClick={() => void handleStartRecord(phrase.key)}
                    >
                      <Mic size={16} />
                    </button>
                  )}
                  {hasCustom && (
                    <button
                      type="button"
                      className="paper-btn"
                      style={{ minHeight: '42px', minWidth: '42px', padding: '6px 10px', color: 'var(--coral)' }}
                      aria-label={`Eyða upptöku fyrir ${phrase.label}`}
                      onClick={() => void handleDeleteRecording(phrase.key)}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Reset Progress */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingBottom: '12px' }}>
        <button
          type="button"
          className="paper-btn"
          style={{ color: 'var(--coral)' }}
          onClick={() => {
            if (window.confirm('Viltu örugglega núllstilla stjörnur og framfarir?')) {
              onResetProgress();
            }
          }}
        >
          <RotateCcw size={18} />
          <span>Núllstilla framfarir</span>
        </button>
      </div>
    </div>
  );
};
