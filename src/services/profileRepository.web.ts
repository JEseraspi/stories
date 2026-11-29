import type { ChildProfile } from '@/game/profile';

import { decodeProfile, decodeProfileJson, type ProfileRepository } from './profileRepository.types';

export const PROFILE_STORAGE_KEY = 'moonlit-tales.child-profile';
type ProfileStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** Browser preview adapter; native platforms persist the same record in SQLite. */
export function createProfileRepository(getStorage: () => ProfileStorage = () => globalThis.localStorage): ProfileRepository {
  return {
    async load() {
      const value = getStorage().getItem(PROFILE_STORAGE_KEY);
      return value === null ? null : decodeProfileJson(value);
    },
    async save(profile: ChildProfile) {
      const validated = decodeProfile(profile);
      const storage = getStorage();
      const current = storage.getItem(PROFILE_STORAGE_KEY);
      if (current !== null) decodeProfileJson(current);
      storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(validated));
    },
  };
}

export const profileRepository = createProfileRepository();
