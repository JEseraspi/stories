import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { welcomeMusic } from '@/content/welcomeMusic';
import type { WelcomeMusicAdapter, WelcomeMusicState } from '@/services/welcomeMusic.types';
import { createWelcomeMusicAdapter } from '@/services/welcomeMusicAdapter';
import { createWelcomeMusicCoordinator, type WelcomeMusicCoordinator } from '@/services/welcomeMusicCoordinator';

import { useSettings } from './SettingsProvider';

type WelcomeMusicValue = WelcomeMusicState & {
  toggleMusic(): void;
  setWelcomeActive(active: boolean): void;
  setResting(resting: boolean): void;
};

const WelcomeMusicContext = createContext<WelcomeMusicValue | null>(null);
const initialState: WelcomeMusicState = { status: 'paused', resting: false };

/** One root owner; neither route transitions nor responsive scenery replace it. */
export function WelcomeMusicProvider({ children, createAdapter = createWelcomeMusicAdapter }: PropsWithChildren<{
  createAdapter?: () => WelcomeMusicAdapter;
}>) {
  const coordinatorRef = useRef<WelcomeMusicCoordinator | null>(null);
  const desired = useRef({ active: false, resting: false });
  const [state, setState] = useState<WelcomeMusicState>(initialState);
  const preferences = useSettings();
  const preferencesRef = useRef(preferences);

  useEffect(() => { preferencesRef.current = preferences; }, [preferences]);

  useEffect(() => {
    // Create in the effect so StrictMode cleanup/re-setup gets a fresh owner.
    const coordinator = createWelcomeMusicCoordinator(createAdapter(), welcomeMusic);
    coordinatorRef.current = coordinator;
    const unsubscribe = coordinator.subscribe(setState);
    let focused = true;
    let appActive = AppState.currentState === null || AppState.currentState === 'active';
    const updateForeground = () => coordinator.setForeground(appActive && focused &&
      (Platform.OS !== 'web' || typeof document === 'undefined' || document.visibilityState !== 'hidden'));
    const appSubscription = AppState.addEventListener('change', next => {
      appActive = next === 'active';
      updateForeground();
    });
    const blurSubscription = Platform.OS === 'android'
      ? AppState.addEventListener('blur', () => { focused = false; updateForeground(); }) : undefined;
    const focusSubscription = Platform.OS === 'android'
      ? AppState.addEventListener('focus', () => { focused = true; updateForeground(); }) : undefined;
    const blur = () => { focused = false; updateForeground(); };
    const focus = () => { focused = true; updateForeground(); };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('blur', blur);
      window.addEventListener('focus', focus);
      document.addEventListener('visibilitychange', updateForeground);
    }
    updateForeground();
    const settings = preferencesRef.current.settings;
    coordinator.setVolume(settings.volume * settings.musicVolume);
    coordinator.setMuted(settings.muted);
    coordinator.setResting(desired.current.resting);
    coordinator.setWelcomeActive(desired.current.active);
    return () => {
      coordinatorRef.current = null;
      unsubscribe();
      appSubscription?.remove();
      blurSubscription?.remove();
      focusSubscription?.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('blur', blur);
        window.removeEventListener('focus', focus);
        document.removeEventListener('visibilitychange', updateForeground);
      }
      coordinator.dispose();
    };
  }, [createAdapter]);

  useEffect(() => {
    coordinatorRef.current?.setVolume(preferences.settings.volume * preferences.settings.musicVolume);
    coordinatorRef.current?.setMuted(preferences.settings.muted);
  }, [preferences.status, preferences.settings.volume, preferences.settings.musicVolume, preferences.settings.muted]);

  const toggleMusic = useCallback(() => {
    const coordinator = coordinatorRef.current;
    if (!coordinator) return;
    const status = coordinator.getState().status;
    const muted = status === 'playing' || status === 'loading';
    preferencesRef.current.update({ muted });
    coordinator.toggleMusic();
  }, []);
  const setWelcomeActive = useCallback((active: boolean) => {
    desired.current.active = active;
    coordinatorRef.current?.setWelcomeActive(active);
  }, []);
  const setResting = useCallback((resting: boolean) => {
    desired.current.resting = resting;
    coordinatorRef.current?.setResting(resting);
  }, []);
  const value = useMemo(() => ({ ...state, toggleMusic, setWelcomeActive, setResting }),
    [state, toggleMusic, setWelcomeActive, setResting]);

  return <WelcomeMusicContext.Provider value={value}>{children}</WelcomeMusicContext.Provider>;
}

export function useWelcomeMusic() {
  const value = useContext(WelcomeMusicContext);
  if (!value) throw new Error('useWelcomeMusic requires WelcomeMusicProvider');
  return value;
}
