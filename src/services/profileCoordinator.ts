import { type ChildProfile, validateNickname } from '@/game/profile';

import type { ProfileRepository } from './profileRepository.types';

export function createProfileCoordinator(repository: ProfileRepository) {
  let queue: Promise<unknown> = Promise.resolve();
  let loading: Promise<ChildProfile | null> | null = null;
  let saving: Promise<ChildProfile> | null = null;
  const serialize = <T>(operation: () => Promise<T>) => {
    const result = queue.then(operation);
    queue = result.catch(() => undefined);
    return result;
  };

  return {
    loadProfile(): Promise<ChildProfile | null> {
      if (loading) return loading;
      const result = serialize(repository.load);
      loading = result;
      const clear = () => { if (loading === result) loading = null; };
      void result.then(clear, clear);
      return result;
    },
    saveNickname(raw: string): Promise<ChildProfile> {
      // A second tap shares the first semantic selection until it settles.
      if (saving) return saving;
      const validation = validateNickname(raw);
      if (!validation.ok) return Promise.reject(new Error(`Invalid nickname: ${validation.reason}`));
      const profile: ChildProfile = { schemaVersion: 1, nickname: validation.nickname };
      const result = serialize(async () => {
        await repository.save(profile);
        return profile;
      });
      saving = result;
      const clear = () => { if (saving === result) saving = null; };
      void result.then(clear, clear);
      return result;
    },
  };
}
