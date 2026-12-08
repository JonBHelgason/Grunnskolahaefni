import React from 'react';
import { ArrowLeft, Volume2, RotateCcw, Sparkles, Star } from 'lucide-react';
import { Difficulty, STICKERS } from '../engine/curriculum';
import { audioEngine } from '../engine/audio';

interface GameShellProps {
  title: string;
  emoji: string;
  difficulty: Difficulty;
  step: number; // 0-based current question index
  totalSteps: number;
  roundDone: boolean;
  starsEarned: number;
  newlyUnlockedStickerIds: string[];
  onBack: () => void;
  onReplayAudio: () => void;
  onPlayAgain: () => void;
  onOpenStickerBook: () => void;
  children: React.ReactNode;
}

export const GameShell: React.FC<GameShellProps> = ({
  title,
  emoji,
  difficulty,
  step,
  totalSteps,
  roundDone,
  starsEarned,
  newlyUnlockedStickerIds,
  onBack,
  onReplayAudio,
  onPlayAgain,
  onOpenStickerBook,
  children,
}) => {
  const newStickers = STICKERS.filter((s) => newlyUnlockedStickerIds.includes(s.id));

  return (
    <div className="app-screen" style={{ backgroundColor: 'var(--bg-paper)' }}>
      {/* Top Game Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '14px',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          className="paper-btn"
          onClick={() => {
            audioEngine.playClick();
            onBack();
          }}
          aria-label="Til baka á eyjuna"
          style={{ padding: '10px 18px' }}
        >
          <ArrowLeft size={24} />
          <span>Eyjan</span>
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          <h1
            style={{
              fontSize: 'clamp(1.35rem, 2.6vw, 1.85rem)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--ink-primary)',
            }}
          >
            <span aria-hidden="true">{emoji}</span>
            <span>{title}</span>
          </h1>
          <span
            style={{
              fontSize: '0.9rem',
              fontWeight: 700,
              color: 'var(--ink-muted)',
              padding: '4px 10px',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-linen)',
            }}
          >
            Stig {difficulty}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* 5-dot progress indicator */}
          <div
            aria-label={`Verkefni ${Math.min(step + 1, totalSteps)} af ${totalSteps}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '16px',
              backgroundColor: 'var(--bg-card)',
              border: '2px solid var(--border-soft)',
            }}
          >
            {Array.from({ length: totalSteps }).map((_, idx) => {
              const completed = roundDone || idx < step;
              const current = !roundDone && idx === step;
              return (
                <span
                  key={idx}
                  style={{
                    width: current ? '22px' : '16px',
                    height: '16px',
                    borderRadius: '999px',
                    backgroundColor: completed
                      ? 'var(--sage)'
                      : current
                      ? 'var(--amber)'
                      : 'var(--border-soft)',
                    transition: 'width 180ms var(--ease-snappy), background-color 180ms var(--ease-snappy)',
                  }}
                />
              );
            })}
          </div>

          <button
            type="button"
            className="paper-btn paper-btn-amber"
            onClick={() => {
              audioEngine.playClick();
              onReplayAudio();
            }}
            aria-label="Hlusta aftur"
            style={{ padding: '10px 16px' }}
          >
            <Volume2 size={24} />
            <span>Hlusta</span>
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main
        className="paper-card"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 'clamp(16px, 2.5vw, 32px)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {children}

        {/* Celebration Overlay */}
        {roundDone && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Umferð lokið"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(250, 246, 238, 0.94)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
              zIndex: 20,
            }}
          >
            <div
              className="paper-card animate-celebrate"
              style={{
                maxWidth: '520px',
                width: '100%',
                padding: '32px 28px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '18px',
                borderColor: 'var(--amber)',
              }}
            >
              <div style={{ display: 'flex', gap: '8px', color: 'var(--amber)' }}>
                <Star size={44} fill="var(--amber)" />
                <Star size={54} fill="var(--amber)" style={{ marginTop: '-8px' }} />
                <Star size={44} fill="var(--amber)" />
              </div>

              <h2 style={{ fontSize: '2.1rem', color: 'var(--sage-dark)' }}>Frábær umferð!</h2>
              <p style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                Þú vannst þér inn <span className="tabular-nums">{starsEarned}</span> stjörnur!
              </p>

              {newStickers.length > 0 && (
                <div
                  style={{
                    width: '100%',
                    padding: '16px',
                    borderRadius: '18px',
                    backgroundColor: 'var(--amber-light)',
                    border: '2px dashed var(--amber)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 800,
                      color: 'var(--amber-dark)',
                    }}
                  >
                    <Sparkles size={20} />
                    <span>Nýr límmiði opnaðist!</span>
                  </div>
                  <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    {newStickers.map((st) => (
                      <div key={st.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <span style={{ fontSize: '3.2rem', lineHeight: 1.1 }}>{st.emoji}</span>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>{st.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  marginTop: '6px',
                  width: '100%',
                }}
              >
                <button
                  type="button"
                  className="paper-btn paper-btn-primary"
                  onClick={() => {
                    audioEngine.playClick();
                    onPlayAgain();
                  }}
                >
                  <RotateCcw size={22} />
                  <span>Spila aftur</span>
                </button>

                <button
                  type="button"
                  className="paper-btn paper-btn-amber"
                  onClick={() => {
                    audioEngine.playClick();
                    onOpenStickerBook();
                  }}
                >
                  <Sparkles size={22} />
                  <span>Límmiðabók</span>
                </button>

                <button
                  type="button"
                  className="paper-btn"
                  onClick={() => {
                    audioEngine.playClick();
                    onBack();
                  }}
                >
                  <ArrowLeft size={22} />
                  <span>Eyjan</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
