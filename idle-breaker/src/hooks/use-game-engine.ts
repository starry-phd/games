import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { GameEngine } from '@/game/engine';
import { loadGame, saveGame } from '@/services/storage';

const AUTOSAVE_MS = 5000;

/**
 * Loads the saved game and returns the engine (null while loading). Saves
 * every few seconds and whenever the app leaves the foreground, and credits
 * offline earnings when it comes back.
 */
export function useGameEngine(): GameEngine | null {
  const [engine, setEngine] = useState<GameEngine | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadGame().then((save) => {
      if (!cancelled) setEngine(new GameEngine(save, Date.now()));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!engine) return;
    const save = () => saveGame(engine.serialize(Date.now()));
    const timer = setInterval(save, AUTOSAVE_MS);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        engine.resume(Date.now());
      } else {
        engine.pause(Date.now());
        save();
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
      save();
    };
  }, [engine]);

  return engine;
}
