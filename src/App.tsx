import React, { useEffect, useRef, useState } from 'react';
import { GameId } from './engine/curriculum';
import { AppState, PlacedSticker, getDefaultState, loadAppState, saveAppState } from './engine/storage';
import { completeGameRound, recordItemResult } from './engine/progress';
import { audioEngine } from './engine/audio';
import { IslandMap } from './components/IslandMap';
import { StickerBook } from './components/StickerBook';
import { ParentCorner } from './components/ParentCorner';
import { LetterHunt } from './games/LetterHunt';
import { WordBuilder } from './games/WordBuilder';
import { TenFriendsMath } from './games/TenFriendsMath';
import { MemoryMatch } from './games/MemoryMatch';
import { RhymeSyllables } from './games/RhymeSyllables';
import { RobotMaze } from './games/RobotMaze';
import { CompoundWords } from './games/CompoundWords';
import { ClockAndCoins } from './games/ClockAndCoins';
import { LetterTracing } from './games/LetterTracing';

type Screen =
  | { type: 'island' }
  | { type: 'stickers' }
  | { type: 'parent' }
  | { type: 'game'; gameId: GameId };

export const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const stateRef = useRef<AppState>(state);
  stateRef.current = state;
  const [screen, setScreen] = useState<Screen>({ type: 'island' });

  useEffect(() => {
    saveAppState(state);
    audioEngine.soundEnabled = state.soundEnabled;
    audioEngine.speechEnabled = state.speechEnabled;
  }, [state]);

  useEffect(() => {
    void audioEngine.loadManifest();
  }, []);

  const handleRecordResult = (gameId: GameId, itemKey: string, label: string, isCorrect: boolean) => {
    setState((prev) => recordItemResult(prev, gameId, itemKey, label, isCorrect));
  };

  const handleRoundComplete = (gameId: GameId, earnedStars: number): string[] => {
    const res = completeGameRound(stateRef.current, gameId, earnedStars);
    setState((prev) => completeGameRound(prev, gameId, earnedStars).nextState);
    return res.newlyUnlockedIds;
  };

  const handleUpdatePlacedStickers = (placed: PlacedSticker[]) => {
    setState((prev) => ({ ...prev, placedStickers: placed }));
  };

  if (screen.type === 'stickers') {
    return (
      <StickerBook
        state={state}
        onUpdatePlaced={handleUpdatePlacedStickers}
        onBack={() => setScreen({ type: 'island' })}
      />
    );
  }

  if (screen.type === 'parent') {
    return (
      <ParentCorner
        state={state}
        onUpdateState={(updater) => setState((prev) => updater(prev))}
        onResetProgress={() => setState(getDefaultState())}
        onBack={() => setScreen({ type: 'island' })}
      />
    );
  }

  if (screen.type === 'game') {
    const diff = state.gameDifficulty[screen.gameId] ?? 1;

    if (screen.gameId === 'letter-hunt') {
      return (
        <LetterHunt
          difficulty={diff}
          state={state}
          onRecordResult={(k, label, ok) => handleRecordResult('letter-hunt', k, label, ok)}
          onRoundComplete={(stars) => handleRoundComplete('letter-hunt', stars)}
          onBack={() => setScreen({ type: 'island' })}
          onOpenStickerBook={() => setScreen({ type: 'stickers' })}
        />
      );
    }

    if (screen.gameId === 'word-builder') {
      return (
        <WordBuilder
          difficulty={diff}
          onRecordResult={(k, label, ok) => handleRecordResult('word-builder', k, label, ok)}
          onRoundComplete={(stars) => handleRoundComplete('word-builder', stars)}
          onBack={() => setScreen({ type: 'island' })}
          onOpenStickerBook={() => setScreen({ type: 'stickers' })}
        />
      );
    }

    if (screen.gameId === 'ten-friends') {
      return (
        <TenFriendsMath
          difficulty={diff}
          onRecordResult={(k, label, ok) => handleRecordResult('ten-friends', k, label, ok)}
          onRoundComplete={(stars) => handleRoundComplete('ten-friends', stars)}
          onBack={() => setScreen({ type: 'island' })}
          onOpenStickerBook={() => setScreen({ type: 'stickers' })}
        />
      );
    }

    if (screen.gameId === 'memory-match') {
      return (
        <MemoryMatch
          difficulty={diff}
          onRecordResult={(k, label, ok) => handleRecordResult('memory-match', k, label, ok)}
          onRoundComplete={(stars) => handleRoundComplete('memory-match', stars)}
          onBack={() => setScreen({ type: 'island' })}
          onOpenStickerBook={() => setScreen({ type: 'stickers' })}
        />
      );
    }

    if (screen.gameId === 'rhyme-syllables') {
      return (
        <RhymeSyllables
          difficulty={diff}
          onRecordResult={(k, label, ok) => handleRecordResult('rhyme-syllables', k, label, ok)}
          onRoundComplete={(stars) => handleRoundComplete('rhyme-syllables', stars)}
          onBack={() => setScreen({ type: 'island' })}
          onOpenStickerBook={() => setScreen({ type: 'stickers' })}
        />
      );
    }

    if (screen.gameId === 'robot-maze') {
      return (
        <RobotMaze
          difficulty={diff}
          onRecordResult={(k, label, ok) => handleRecordResult('robot-maze', k, label, ok)}
          onRoundComplete={(stars) => handleRoundComplete('robot-maze', stars)}
          onBack={() => setScreen({ type: 'island' })}
          onOpenStickerBook={() => setScreen({ type: 'stickers' })}
        />
      );
    }

    if (screen.gameId === 'compound-words') {
      return (
        <CompoundWords
          difficulty={diff}
          onRecordResult={(k, label, ok) => handleRecordResult('compound-words', k, label, ok)}
          onRoundComplete={(stars) => handleRoundComplete('compound-words', stars)}
          onBack={() => setScreen({ type: 'island' })}
          onOpenStickerBook={() => setScreen({ type: 'stickers' })}
        />
      );
    }

    if (screen.gameId === 'clock-coins') {
      return (
        <ClockAndCoins
          difficulty={diff}
          onRecordResult={(k, label, ok) => handleRecordResult('clock-coins', k, label, ok)}
          onRoundComplete={(stars) => handleRoundComplete('clock-coins', stars)}
          onBack={() => setScreen({ type: 'island' })}
          onOpenStickerBook={() => setScreen({ type: 'stickers' })}
        />
      );
    }

    if (screen.gameId === 'letter-tracing') {
      return (
        <LetterTracing
          difficulty={diff}
          onRecordResult={(k, label, ok) => handleRecordResult('letter-tracing', k, label, ok)}
          onRoundComplete={(stars) => handleRoundComplete('letter-tracing', stars)}
          onBack={() => setScreen({ type: 'island' })}
          onOpenStickerBook={() => setScreen({ type: 'stickers' })}
        />
      );
    }
  }

  return (
    <IslandMap
      state={state}
      onStartGame={(gameId) => setScreen({ type: 'game', gameId })}
      onOpenStickerBook={() => setScreen({ type: 'stickers' })}
      onOpenParentCorner={() => setScreen({ type: 'parent' })}
    />
  );
};

export default App;
