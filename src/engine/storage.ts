import { Difficulty, GameId, STICKERS } from './curriculum';

export interface PlacedSticker {
  instanceId: string;
  stickerId: string;
  xPercent: number;
  yPercent: number;
  scale: number;
}

export interface ItemStat {
  label: string;
  correct: number;
  attempts: number;
}

export interface GameProgress {
  roundsCompleted: number;
  starsEarned: number;
  items: Record<string, ItemStat>;
}

export interface AppState {
  childName: string;
  stars: number;
  unlockedStickers: string[];
  placedStickers: PlacedSticker[];
  soundEnabled: boolean;
  speechEnabled: boolean;
  gameDifficulty: Record<GameId, Difficulty>;
  focusLetters: string[];
  progress: Record<GameId, GameProgress>;
}

const STORAGE_KEY = 'grunnskolahafni_state_v1';

const DEFAULT_GAME_DIFFICULTY: Record<GameId, Difficulty> = {
  'letter-hunt': 1,
  'word-builder': 1,
  'ten-friends': 1,
  'memory-match': 1,
  'rhyme-syllables': 1,
  'robot-maze': 1,
  'compound-words': 1,
  'clock-coins': 1,
  'letter-tracing': 1,
};

function createDefaultProgress(): Record<GameId, GameProgress> {
  return {
    'letter-hunt': { roundsCompleted: 0, starsEarned: 0, items: {} },
    'word-builder': { roundsCompleted: 0, starsEarned: 0, items: {} },
    'ten-friends': { roundsCompleted: 0, starsEarned: 0, items: {} },
    'memory-match': { roundsCompleted: 0, starsEarned: 0, items: {} },
    'rhyme-syllables': { roundsCompleted: 0, starsEarned: 0, items: {} },
    'robot-maze': { roundsCompleted: 0, starsEarned: 0, items: {} },
    'compound-words': { roundsCompleted: 0, starsEarned: 0, items: {} },
    'clock-coins': { roundsCompleted: 0, starsEarned: 0, items: {} },
    'letter-tracing': { roundsCompleted: 0, starsEarned: 0, items: {} },
  };
}

export function getDefaultState(): AppState {
  return {
    childName: '',
    stars: 0,
    unlockedStickers: STICKERS.filter((s) => s.starsRequired === 0).map((s) => s.id),
    placedStickers: [],
    soundEnabled: true,
    speechEnabled: true,
    gameDifficulty: { ...DEFAULT_GAME_DIFFICULTY },
    focusLetters: ['B', 'D', 'Ð', 'Þ'],
    progress: createDefaultProgress(),
  };
}

export function loadAppState(): AppState {
  const defaults = getDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const mergedDifficulty = { ...DEFAULT_GAME_DIFFICULTY, ...(parsed.gameDifficulty ?? {}) };
    const mergedProgress = { ...createDefaultProgress(), ...(parsed.progress ?? {}) };
    const stars = typeof parsed.stars === 'number' ? Math.max(0, parsed.stars) : 0;
    const unlockedSet = new Set<string>(parsed.unlockedStickers ?? defaults.unlockedStickers);
    for (const sticker of STICKERS) {
      if (stars >= sticker.starsRequired) {
        unlockedSet.add(sticker.id);
      }
    }
    return {
      childName: typeof parsed.childName === 'string' ? parsed.childName : '',
      stars,
      unlockedStickers: Array.from(unlockedSet),
      placedStickers: Array.isArray(parsed.placedStickers) ? parsed.placedStickers : [],
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      speechEnabled: typeof parsed.speechEnabled === 'boolean' ? parsed.speechEnabled : true,
      gameDifficulty: mergedDifficulty,
      focusLetters: Array.isArray(parsed.focusLetters) ? parsed.focusLetters : defaults.focusLetters,
      progress: mergedProgress,
    };
  } catch {
    return defaults;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeUnlockedStickers(stars: number, existing: string[]): string[] {
  const set = new Set(existing);
  for (const s of STICKERS) {
    if (stars >= s.starsRequired) {
      set.add(s.id);
    }
  }
  return Array.from(set);
}
