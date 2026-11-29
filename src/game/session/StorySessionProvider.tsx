import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import type { StorySessionState } from '@/game/storyTypes';
import { DEFAULT_SETTINGS } from '@/game/settings';
import { useSettings } from '@/providers/SettingsProvider';
import { createStoryNarrationAdapter } from '@/services/storyNarrationAdapter';
import type { StoryNarrationAdapter } from '@/services/storyNarration.types';
import { storyProgressRepository } from '@/services/storyProgressRepository';
import type { StoryProgressRepository } from '@/services/storyProgressRepository.types';
import { createStorySessionCoordinator, initialStorySessionState, type StorySessionCoordinator } from '@/services/storySessionCoordinator';

type StorySessionActions = Pick<StorySessionCoordinator, 'start' | 'restart' | 'choose' | 'next' |
  'pause' | 'resume' | 'retry' | 'leave' | 'replayNarration' | 'showChoices' | 'previewChoice'>;
type StorySessionValue = StorySessionState & StorySessionActions & { listenNarration(): boolean };
const StorySessionContext = createContext<StorySessionValue | null>(null);

/** Durable session sits above routes; layout and renderer replacement are inert. */
export function StorySessionProvider({ children, repository = storyProgressRepository,
  createNarration = createStoryNarrationAdapter }: PropsWithChildren<{
    repository?: StoryProgressRepository; createNarration?: () => StoryNarrationAdapter;
  }>) {
  const coordinator = useRef<StorySessionCoordinator | null>(null);
  const [state, setState] = useState(initialStorySessionState);
  const { settings, status: settingsStatus, update: updateSettings } = useSettings();
  const preferences = useRef({ settings, status: settingsStatus, update: updateSettings });
  useEffect(() => { preferences.current = { settings, status: settingsStatus, update: updateSettings }; }, [settings, settingsStatus, updateSettings]);
  useEffect(() => {
    const owner = createStorySessionCoordinator(repository, createNarration());
    coordinator.current = owner;
    const unsubscribe = owner.subscribe(setState);
    const { settings: options, status } = preferences.current;
    owner.configure({ readingMode: status === 'ready' && options.readingMode === 'read-to-me' ? 'read_to_me' : 'read_together',
      volume: options.volume, muted: status !== 'ready' || options.muted });
    void owner.load();
    const subscription = AppState.addEventListener('change', next => { if (next !== 'active') void owner.pause(); });
    const androidBlur = Platform.OS === 'android' ? AppState.addEventListener('blur', () => { void owner.pause(); }) : undefined;
    let blurTimer: ReturnType<typeof setTimeout> | undefined;
    const cancelBlur = () => { clearTimeout(blurTimer); blurTimer = undefined; };
    const hidden = () => {
      if (document.visibilityState === 'hidden') { cancelBlur(); void owner.pause(); }
    };
    const blur = () => {
      cancelBlur();
      // Modal/embedded-preview focus transfers can report blur while the page
      // keeps focus. Let the transfer settle before pausing a resumed session.
      blurTimer = setTimeout(() => {
        blurTimer = undefined;
        if (document.visibilityState === 'hidden' || !document.hasFocus()) void owner.pause();
      }, 0);
    };
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', hidden);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('blur', blur);
      window.addEventListener('focus', cancelBlur);
    }
    return () => { coordinator.current = null; unsubscribe(); subscription.remove(); androidBlur?.remove();
      cancelBlur();
      if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', hidden);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('blur', blur);
        window.removeEventListener('focus', cancelBlur);
      }
      owner.dispose(); };
  }, [repository, createNarration]);
  useEffect(() => { coordinator.current?.configure({
    readingMode: settingsStatus === 'ready' && settings.readingMode === 'read-to-me' ? 'read_to_me' : 'read_together',
    volume: settings.volume, muted: settingsStatus !== 'ready' || settings.muted,
  }); }, [settings.readingMode, settings.volume, settings.muted, settingsStatus]);
  const start = useCallback((storyId?: string) => coordinator.current?.start(storyId) ?? Promise.resolve(false), []);
  const restart = useCallback(() => coordinator.current?.restart() ?? Promise.resolve(false), []);
  const choose = useCallback((choiceId: string, revision: number, runId?: string) => coordinator.current?.choose(choiceId, revision, runId) ?? Promise.resolve(false), []);
  const next = useCallback((revision: number, runId?: string) => coordinator.current?.next(revision, runId) ?? Promise.resolve(false), []);
  const pause = useCallback(() => coordinator.current?.pause() ?? Promise.resolve(false), []);
  const resume = useCallback(() => coordinator.current?.resume() ?? Promise.resolve(false), []);
  const retry = useCallback(() => coordinator.current?.retry() ?? Promise.resolve(false), []);
  const leave = useCallback(() => coordinator.current?.leave() ?? Promise.resolve(false), []);
  const replayNarration = useCallback(() => coordinator.current?.replayNarration(), []);
  const listenNarration = useCallback(() => {
    const current = preferences.current;
    if (current.status !== 'ready') return false;
    const volume = current.settings.volume > 0 ? current.settings.volume : DEFAULT_SETTINGS.volume;
    // Keep the audible request in this activation's browser gesture, before the
    // settings coordinator starts its independent serialized persistence work.
    if (!coordinator.current?.listenNarration(volume)) return false;
    current.update({ muted: false, readingMode: 'read-to-me',
      ...(current.settings.volume <= 0 ? { volume } : {}) });
    return true;
  }, []);
  const showChoices = useCallback(() => coordinator.current?.showChoices(), []);
  const previewChoice = useCallback((choiceId: string) => coordinator.current?.previewChoice(choiceId), []);
  const value = useMemo(() => ({ ...state, start, restart, choose, next, pause, resume, retry, leave,
    replayNarration, listenNarration, showChoices, previewChoice }), [state, start, restart, choose, next, pause, resume, retry, leave,
    replayNarration, listenNarration, showChoices, previewChoice]);
  return <StorySessionContext.Provider value={value}>{children}</StorySessionContext.Provider>;
}

export function useStorySession() {
  const value = useContext(StorySessionContext);
  if (!value) throw new Error('useStorySession requires StorySessionProvider');
  return value;
}
