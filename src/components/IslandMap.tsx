import React from 'react';
import { Lock, Sparkles, Star, Play, Clock } from 'lucide-react';
import { GAMES, GameDefinition, GameId } from '../engine/curriculum';
import { AppState } from '../engine/storage';
import { audioEngine } from '../engine/audio';

interface IslandMapProps {
  state: AppState;
  onStartGame: (gameId: GameId) => void;
  onOpenStickerBook: () => void;
  onOpenParentCorner: () => void;
}

interface ZonePlacement {
  zone: GameDefinition['zone'];
  title: string;
  accentBg: string;
  accentBorder: string;
}

const ZONES: ZonePlacement[] = [
  {
    zone: 'forest',
    title: 'Risaeðluskógur',
    accentBg: 'rgba(228, 240, 232, 0.94)',
    accentBorder: '#3B7A57',
  },
  {
    zone: 'town',
    title: 'Kubbaborg',
    accentBg: 'rgba(226, 240, 248, 0.94)',
    accentBorder: '#4A90B8',
  },
  {
    zone: 'space',
    title: 'Geimstöð',
    accentBg: 'rgba(241, 234, 247, 0.94)',
    accentBorder: '#7E5A9B',
  },
  {
    zone: 'meadow',
    title: 'Dýragarður & Bær',
    accentBg: 'rgba(253, 243, 223, 0.94)',
    accentBorder: '#B57B14',
  },
];

export const IslandMap: React.FC<IslandMapProps> = ({
  state,
  onStartGame,
  onOpenStickerBook,
  onOpenParentCorner,
}) => {
  const greeting = state.childName.trim()
    ? `Eyjan hans ${state.childName.trim()}`
    : 'Grunnskólahæfni';

  return (
    <div className="app-screen" style={{ gap: '12px' }}>
      {/* Single-line Top Navigation Bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h1
            style={{
              fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
              color: 'var(--sage-dark)',
              lineHeight: 1.1,
            }}
          >
            {greeting}
          </h1>
          {state.childName.trim() && (
            <span
              style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: 'var(--ink-muted)',
              }}
            >
              Grunnskólahæfni
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* Star Counter */}
          <div
            aria-label={`Stjörnur: ${state.stars}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              minHeight: '56px',
              padding: '10px 18px',
              borderRadius: '18px',
              backgroundColor: 'var(--amber-light)',
              border: '2px solid var(--amber)',
              fontWeight: 800,
              fontSize: '1.15rem',
            }}
          >
            <Star size={24} fill="var(--amber)" color="var(--amber-dark)" />
            <span className="tabular-nums">{state.stars}</span>
          </div>

          <button
            type="button"
            className="paper-btn paper-btn-amber"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playClick();
              onOpenStickerBook();
            }}
          >
            <Sparkles size={22} />
            <span>Límmiðabók ({state.unlockedStickers.length})</span>
          </button>

          <button
            type="button"
            className="paper-btn"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playClick();
              onOpenParentCorner();
            }}
            aria-label="Foreldrahorn"
          >
            <Lock size={20} color="var(--ink-muted)" />
            <span>Foreldrahorn</span>
          </button>
        </div>
      </header>

      {/* Interactive Island Stage */}
      <main
        className="paper-card island-stage"
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'auto',
          backgroundImage: 'url(./illustrations/island-map.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundColor: '#C9E4F2',
          display: 'flex',
        }}
      >
        <div className="island-zones-layer">
          {ZONES.map((zoneCfg) => {
            const zoneGames = GAMES.filter((g) => g.zone === zoneCfg.zone);
            return (
              <section
                key={zoneCfg.zone}
                aria-label={zoneCfg.title}
                className="island-zone-panel"
                style={{
                  backgroundColor: zoneCfg.accentBg,
                  border: `2px solid ${zoneCfg.accentBorder}`,
                  borderRadius: '22px',
                  padding: '10px 12px',
                  boxShadow: '0 8px 20px rgba(44, 42, 41, 0.14)',
                  backdropFilter: 'blur(4px)',
                  alignSelf: 'start',
                }}
              >
                <h2
                  style={{
                    fontSize: '1.1rem',
                    color: 'var(--ink-primary)',
                    marginBottom: '6px',
                  }}
                >
                  {zoneCfg.title}
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {zoneGames.map((game) => {
                    const diff = state.gameDifficulty[game.id] ?? 1;
                    return (
                      <button
                        key={game.id}
                        type="button"
                        disabled={!game.implemented}
                        onClick={() => {
                          if (!game.implemented) return;
                          audioEngine.unlock();
                          audioEngine.playPop();
                          onStartGame(game.id);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          width: '100%',
                          minHeight: '50px',
                          padding: '6px 11px',
                          borderRadius: '15px',
                          backgroundColor: game.implemented ? '#FFFDF8' : 'rgba(255, 253, 248, 0.72)',
                          border: `2px solid ${game.implemented ? game.color : 'var(--border-soft)'}`,
                          boxShadow: game.implemented ? `0 3px 0 ${game.color}` : 'none',
                          textAlign: 'left',
                          opacity: game.implemented ? 1 : 0.85,
                          cursor: game.implemented ? 'pointer' : 'default',
                          transition: 'transform 140ms var(--ease-snappy)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                          <span style={{ fontSize: '1.55rem', lineHeight: 1 }} aria-hidden="true">
                            {game.emoji}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: 800,
                                fontSize: '0.96rem',
                                lineHeight: 1.2,
                                color: 'var(--ink-primary)',
                              }}
                            >
                              {game.title}
                            </div>
                            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
                              {game.implemented ? `Stig ${diff}` : 'Kemur í næsta áfanga'}
                            </div>
                          </div>
                        </div>

                        {game.implemented ? (
                          <span
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: game.color,
                              color: '#ffffff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Play size={15} fill="#ffffff" />
                          </span>
                        ) : (
                          <Clock size={17} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        <style>{`
          .island-zones-layer {
            width: 100%;
            display: grid;
            grid-template-columns: minmax(290px, 375px) minmax(290px, 375px);
            justify-content: space-between;
            align-content: space-between;
            gap: 18px;
            padding: 18px 20px;
          }
          .island-zone-panel {
            width: 100%;
          }
          @media (max-width: 820px) {
            .island-zones-layer {
              grid-template-columns: 1fr;
              align-content: start;
              gap: 12px;
              padding: 14px;
            }
          }
        `}</style>
      </main>
    </div>
  );
};
