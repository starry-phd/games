import AsyncStorage from '@react-native-async-storage/async-storage';

import type { SaveData } from '@/game/engine';

const SAVE_KEY = 'idle-breaker/save/v1';

/** Progress is kept on the device only; there is no account or server. */
export async function loadGame(): Promise<SaveData | null> {
  try {
    const raw = await AsyncStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || (parsed as SaveData).v !== 1) return null;
    return parsed as SaveData;
  } catch (error) {
    console.warn('Could not read the saved game; starting fresh.', error);
    return null;
  }
}

export async function saveGame(data: SaveData): Promise<void> {
  try {
    await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('Could not save the game.', error);
  }
}
