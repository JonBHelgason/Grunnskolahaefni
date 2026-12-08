import React, { useRef, useState } from 'react';
import { ArrowLeft, Lock, Star, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { STICKERS, StickerDefinition } from '../engine/curriculum';
import { AppState, PlacedSticker } from '../engine/storage';
import { audioEngine } from '../engine/audio';

interface StickerBookProps {
  state: AppState;
  onUpdatePlaced: (placed: PlacedSticker[]) => void;
  onBack: () => void;
}

export const StickerBook: React.FC<StickerBookProps> = ({
  state,
  onUpdatePlaced,
  onBack,
}) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const draggingRef = useRef<{
    instanceId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const unlockedSet = new Set(state.unlockedStickers);

  const handleAddSticker = (sticker: StickerDefinition) => {
    if (!unlockedSet.has(sticker.id)) {
      audioEngine.playRetry();
      return;
    }
    audioEngine.playPop();
    // Place in a pleasant open spot with slight jitter so multiple stickers don't stack identically
    const xPercent = 24 + Math.random() * 52;
    const yPercent = 28 + Math.random() * 44;
    const newItem: PlacedSticker = {
      instanceId: `${sticker.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      stickerId: sticker.id,
      xPercent,
      yPercent,
      scale: 1,
    };
    onUpdatePlaced([...state.placedStickers, newItem]);
    setSelectedInstanceId(newItem.instanceId);
  };

  const handlePointerDownSticker = (
    e: React.PointerEvent<HTMLDivElement>,
    item: PlacedSticker
  ) => {
    e.stopPropagation();
    const container = canvasRef.current;
    if (!container) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = container.getBoundingClientRect();
    const currentPxX = (item.xPercent / 100) * rect.width;
    const currentPxY = (item.yPercent / 100) * rect.height;
    draggingRef.current = {
      instanceId: item.instanceId,
      offsetX: e.clientX - rect.left - currentPxX,
      offsetY: e.clientY - rect.top - currentPxY,
    };
    setSelectedInstanceId(item.instanceId);
    audioEngine.playClick();
  };

  const handlePointerMoveSticker = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    const container = canvasRef.current;
    if (!drag || !container) return;
    const rect = container.getBoundingClientRect();
    const x = ((e.clientX - rect.left - drag.offsetX) / rect.width) * 100;
    const y = ((e.clientY - rect.top - drag.offsetY) / rect.height) * 100;
    const clampedX = Math.max(6, Math.min(94, x));
    const clampedY = Math.max(10, Math.min(90, y));

    onUpdatePlaced(
      state.placedStickers.map((p) =>
        p.instanceId === drag.instanceId
          ? { ...p, xPercent: clampedX, yPercent: clampedY }
          : p
      )
    );
  };

  const handlePointerUpSticker = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      draggingRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const selectedItem = state.placedStickers.find((p) => p.instanceId === selectedInstanceId) ?? null;

  const adjustScale = (delta: number) => {
    if (!selectedItem) return;
    audioEngine.playClick();
    onUpdatePlaced(
      state.placedStickers.map((p) =>
        p.instanceId === selectedItem.instanceId
          ? { ...p, scale: Math.max(0.7, Math.min(1.8, Number((p.scale + delta).toFixed(2)))) }
          : p
      )
    );
  };

  const removeSelected = () => {
    if (!selectedItem) return;
    audioEngine.playPop();
    onUpdatePlaced(state.placedStickers.filter((p) => p.instanceId !== selectedItem.instanceId));
    setSelectedInstanceId(null);
  };

  return (
    <div className="app-screen" style={{ gap: '12px' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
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
        >
          <ArrowLeft size={24} />
          <span>Eyjan</span>
        </button>

        <h1 style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.9rem)', color: 'var(--ink-primary)' }}>
          Límmiðabókin mín
        </h1>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {selectedItem && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className="paper-btn"
                onClick={() => adjustScale(0.2)}
                aria-label="Stækka límmiða"
                style={{ padding: '8px 12px' }}
              >
                <ZoomIn size={20} />
              </button>
              <button
                type="button"
                className="paper-btn"
                onClick={() => adjustScale(-0.2)}
                aria-label="Minnka límmiða"
                style={{ padding: '8px 12px' }}
              >
                <ZoomOut size={20} />
              </button>
              <button
                type="button"
                className="paper-btn"
                onClick={removeSelected}
                aria-label="Taka límmiða burt"
                style={{ padding: '8px 12px', color: 'var(--coral)' }}
              >
                <Trash2 size={20} />
              </button>
            </div>
          )}

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              minHeight: '56px',
              padding: '8px 16px',
              borderRadius: '16px',
              backgroundColor: 'var(--amber-light)',
              border: '2px solid var(--amber)',
              fontWeight: 800,
            }}
          >
            <Star size={20} fill="var(--amber)" color="var(--amber-dark)" />
            <span className="tabular-nums">{state.stars}</span>
          </div>
        </div>
      </header>

      {/* Interactive Sticker Canvas */}
      <div
        ref={canvasRef}
        className="paper-card drag-surface"
        onPointerDown={() => setSelectedInstanceId(null)}
        style={{
          flex: 1,
          minHeight: '360px',
          position: 'relative',
          overflow: 'hidden',
          backgroundImage: 'url(./illustrations/sticker-canvas.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {state.placedStickers.length === 0 && (
          <div
            style={{
              position: 'absolute',
              top: '18px',
              left: '50%',
              transform: 'translateX(-50%)',
              padding: '10px 18px',
              borderRadius: '16px',
              backgroundColor: 'rgba(255, 253, 248, 0.9)',
              border: '2px solid var(--border-soft)',
              fontWeight: 800,
              pointerEvents: 'none',
              textAlign: 'center',
            }}
          >
            Pikkaðu á límmiða hér fyrir neðan og dragðu hann um eyjuna!
          </div>
        )}

        {state.placedStickers.map((item) => {
          const def = STICKERS.find((s) => s.id === item.stickerId);
          if (!def) return null;
          const isSelected = item.instanceId === selectedInstanceId;
          return (
            <div
              key={item.instanceId}
              role="button"
              tabIndex={0}
              aria-label={def.name}
              onPointerDown={(e) => handlePointerDownSticker(e, item)}
              onPointerMove={handlePointerMoveSticker}
              onPointerUp={handlePointerUpSticker}
              onPointerCancel={handlePointerUpSticker}
              style={{
                position: 'absolute',
                left: `${item.xPercent}%`,
                top: `${item.yPercent}%`,
                transform: `translate(-50%, -50%) scale(${item.scale})`,
                fontSize: '4rem',
                lineHeight: 1,
                cursor: 'grab',
                padding: '6px',
                borderRadius: '18px',
                border: isSelected ? '3px dashed var(--amber-dark)' : '3px solid transparent',
                backgroundColor: isSelected ? 'rgba(255, 253, 248, 0.55)' : 'transparent',
                filter: 'drop-shadow(0 6px 8px rgba(44, 42, 41, 0.2))',
                touchAction: 'none',
              }}
            >
              {def.emoji}
            </div>
          );
        })}
      </div>

      {/* Bottom Sticker Tray */}
      <section
        aria-label="Límmiðasafn"
        className="paper-card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          overflowX: 'auto',
        }}
      >
        {STICKERS.map((sticker) => {
          const unlocked = unlockedSet.has(sticker.id);
          return (
            <button
              key={sticker.id}
              type="button"
              onClick={() => handleAddSticker(sticker)}
              aria-label={
                unlocked
                  ? `Setja ${sticker.name} á myndina`
                  : `${sticker.name} — opnast við ${sticker.starsRequired} stjörnur`
              }
              style={{
                flexShrink: 0,
                width: '98px',
                minHeight: '88px',
                padding: '6px 4px',
                borderRadius: '18px',
                backgroundColor: unlocked ? 'var(--bg-paper)' : 'var(--bg-linen)',
                border: `2px solid ${unlocked ? 'var(--sage)' : 'var(--border-soft)'}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                opacity: unlocked ? 1 : 0.65,
                position: 'relative',
              }}
            >
              <span style={{ fontSize: '2.2rem', lineHeight: 1, filter: unlocked ? 'none' : 'grayscale(1)' }}>
                {sticker.emoji}
              </span>
              {unlocked ? (
                <span
                  style={{
                    fontSize: '0.72rem',
                    lineHeight: 1.15,
                    fontWeight: 800,
                    color: 'var(--ink-primary)',
                    textAlign: 'center',
                  }}
                >
                  {sticker.name}
                </span>
              ) : (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    color: 'var(--amber-dark)',
                  }}
                >
                  <Lock size={12} />
                  <span>{sticker.starsRequired}★</span>
                </span>
              )}
            </button>
          );
        })}
      </section>
    </div>
  );
};
