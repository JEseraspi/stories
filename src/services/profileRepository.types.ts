import { type ChildProfile, validateNickname } from '@/game/profile';

export type ProfileRepository = {
  load: () => Promise<ChildProfile | null>;
  save: (profile: ChildProfile) => Promise<void>;
};

/** Reject corrupt or future data without replacing it with a fresh profile. */
export function decodeProfile(value: unknown): ChildProfile {
  if (typeof value !== 'object' || value === null || !('schemaVersion' in value)) {
    throw new Error('Invalid saved profile');
  }
  if (value.schemaVersion !== 1) throw new Error('Unsupported saved profile version');
  if (!('nickname' in value) || typeof value.nickname !== 'string') {
    throw new Error('Invalid saved nickname');
  }
  const validation = validateNickname(value.nickname);
  if (!validation.ok || validation.nickname !== value.nickname) throw new Error('Invalid saved nickname');
  return { schemaVersion: 1, nickname: validation.nickname };
}

export function decodeProfileJson(value: string): ChildProfile {
  return decodeProfile(JSON.parse(value) as unknown);
}
