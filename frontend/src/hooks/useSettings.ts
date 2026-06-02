import { useState, useEffect } from 'react';

interface Settings {
  slippage: number;  // percentage, e.g. 0.5
  deadline: number;  // minutes
  favoriteTokens: string[];
}

const DEFAULT_SETTINGS: Settings = {
  slippage: 0.5,
  deadline: 20,
  favoriteTokens: [],
};

const STORAGE_KEY = 'arbdex-settings';

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  const updateSlippage = (slippage: number) => setSettings(s => ({ ...s, slippage }));
  const updateDeadline = (deadline: number) => setSettings(s => ({ ...s, deadline }));
  const toggleFavorite = (address: string) => {
    setSettings(s => ({
      ...s,
      favoriteTokens: s.favoriteTokens.includes(address)
        ? s.favoriteTokens.filter(a => a !== address)
        : [...s.favoriteTokens, address],
    }));
  };

  return { settings, updateSlippage, updateDeadline, toggleFavorite };
}
