import { createContext, type PropsWithChildren, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { type ChildProfile, validateNickname } from '@/game/profile';
import { createProfileCoordinator } from '@/services/profileCoordinator';
import { profileRepository } from '@/services/profileRepository';
import type { ProfileRepository } from '@/services/profileRepository.types';

type ProfileState = {
  status: 'loading' | 'ready' | 'error';
  profile: ChildProfile | null;
  saving: boolean;
  error: string | null;
};
type ProfileContextValue = ProfileState & {
  retry: () => void;
  saveNickname: (raw: string) => Promise<boolean>;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);
const initialState: ProfileState = { status: 'loading', profile: null, saving: false, error: null };

/** Profile ownership survives route replacement, reflow, and visual interruption. */
export function ProfileProvider({ children, repository = profileRepository }: PropsWithChildren<{ repository?: ProfileRepository }>) {
  const coordinator = useMemo(() => createProfileCoordinator(repository), [repository]);
  const [state, setState] = useState<ProfileState>(initialState);
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(false);
  const saveInFlight = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    let current = true;
    void coordinator.loadProfile().then(profile => {
      if (current) setState({ status: 'ready', profile, saving: false, error: null });
    }, () => {
      if (current) setState(previous => ({ ...previous, status: 'error', saving: false, error: 'load' }));
    });
    return () => { current = false; };
  }, [attempt, coordinator]);

  const saveNickname = (raw: string): Promise<boolean> => {
    if (saveInFlight.current) return saveInFlight.current;
    if (state.status !== 'ready') return Promise.resolve(false);
    if (!validateNickname(raw).ok) {
      setState(previous => ({ ...previous, error: 'invalid' }));
      return Promise.resolve(false);
    }
    setState(previous => ({ ...previous, saving: true, error: null }));
    const result = coordinator.saveNickname(raw).then(profile => {
      if (mounted.current) setState({ status: 'ready', profile, saving: false, error: null });
      return true;
    }, () => {
      if (mounted.current) setState(previous => ({ ...previous, saving: false, error: 'save' }));
      return false;
    });
    saveInFlight.current = result;
    void result.then(() => { if (saveInFlight.current === result) saveInFlight.current = null; });
    return result;
  };

  return (
    <ProfileContext.Provider value={{ ...state, retry: () => {
      setState(previous => ({ ...previous, status: 'loading', error: null }));
      setAttempt(value => value + 1);
    }, saveNickname }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile requires ProfileProvider');
  return value;
}
