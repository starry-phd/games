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

const SETTINGS_KEY = 'idle-breaker/settings/v1';

export type Settings = { sound: boolean };

const DEFAULT_SETTINGS: Settings = { sound: true };

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings> | null;
    return { sound: typeof parsed?.sound === 'boolean' ? parsed.sound : DEFAULT_SETTINGS.sound };
  } catch (error) {
    console.warn('Could not read settings; using defaults.', error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Could not save settings.', error);
  }
}
