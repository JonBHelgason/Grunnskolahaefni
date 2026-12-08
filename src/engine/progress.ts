import { GameId, ICELANDIC_ALPHABET, IcelandicLetter } from './curriculum';
import { AppState, computeUnlockedStickers } from './storage';

export function recordItemResult(
  state: AppState,
  gameId: GameId,
  itemKey: string,
  label: string,
  isCorrect: boolean
): AppState {
  const gameProg = state.progress[gameId] ?? { roundsCompleted: 0, starsEarned: 0, items: {} };
  const prev = gameProg.items[itemKey] ?? { label, correct: 0, attempts: 0 };
  const updatedItem = {
    label,
    correct: prev.correct + (isCorrect ? 1 : 0),
    attempts: prev.attempts + 1,
  };

  return {
    ...state,
    progress: {
      ...state.progress,
      [gameId]: {
        ...gameProg,
        items: {
          ...gameProg.items,
          [itemKey]: updatedItem,
        },
      },
    },
  };
}

export function completeGameRound(
  state: AppState,
  gameId: GameId,
  earnedStars: number
): { nextState: AppState; newlyUnlockedIds: string[] } {
  const gameProg = state.progress[gameId] ?? { roundsCompleted: 0, starsEarned: 0, items: {} };
  const nextStars = state.stars + earnedStars;
  const beforeSet = new Set(state.unlockedStickers);
  const nextUnlocked = computeUnlockedStickers(nextStars, state.unlockedStickers);
  const newlyUnlockedIds = nextUnlocked.filter((id) => !beforeSet.has(id));

  const nextState: AppState = {
    ...state,
    stars: nextStars,
    unlockedStickers: nextUnlocked,
    progress: {
      ...state.progress,
      [gameId]: {
        ...gameProg,
        roundsCompleted: gameProg.roundsCompleted + 1,
        starsEarned: gameProg.starsEarned + earnedStars,
      },
    },
  };

  return { nextState, newlyUnlockedIds };
}

export function pickWeightedLetter(
  pool: IcelandicLetter[],
  focusLetters: string[],
  letterStats: Record<string, { correct: number; attempts: number }>,
  excludeUpper?: string
): IcelandicLetter {
  const candidates = pool.filter((l) => l.upper !== excludeUpper);
  const effectivePool = candidates.length > 0 ? candidates : pool;
  const focusSet = new Set(focusLetters.map((x) => x.toUpperCase()));

  const weighted = effectivePool.map((letter) => {
    let weight = 1;
    if (focusSet.has(letter.upper)) weight += 3;
    const stat = letterStats[letter.upper];
    if (stat && stat.attempts > 0) {
      const accuracy = stat.correct / stat.attempts;
      if (accuracy < 0.7) weight += 4;
      else if (accuracy < 0.85) weight += 1.5;
    } else {
      weight += 1; // Slightly favor unseen letters
    }
    return { letter, weight };
  });

  const totalWeight = weighted.reduce((acc, w) => acc + w.weight, 0);
  let r = Math.random() * totalWeight;
  for (const item of weighted) {
    r -= item.weight;
    if (r <= 0) return item.letter;
  }
  return effectivePool[0] ?? ICELANDIC_ALPHABET[0];
}

export function getProgressSummary(state: AppState) {
  const allItems = Object.values(state.progress).flatMap((g) => Object.values(g.items));
  const strengths = allItems
    .filter((i) => i.attempts >= 2 && i.correct / i.attempts >= 0.8)
    .sort((a, b) => b.correct - a.correct)
    .slice(0, 6);

  const needsPractice = allItems
    .filter((i) => i.attempts >= 2 && i.correct / i.attempts < 0.7)
    .sort((a, b) => a.correct / a.attempts - b.correct / b.attempts)
    .slice(0, 6);

  const totalRounds = Object.values(state.progress).reduce((sum, g) => sum + g.roundsCompleted, 0);

  return { strengths, needsPractice, totalRounds };
}
