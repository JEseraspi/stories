import { countGraphemes } from 'unicode-segmenter/grapheme';

export type ChildProfile = { schemaVersion: 1; nickname: string };
export type NicknameValidation =
  | { ok: true; nickname: string }
  | { ok: false; reason: 'empty' | 'too-long' | 'invalid' };

/** Count visible user-perceived characters consistently on Hermes and the web. */
export function validateNickname(raw: string): NicknameValidation {
  const nickname = raw.trim();
  if (!nickname) return { ok: false, reason: 'empty' };
  // Keep natural-language marks/joiners and emoji sequences, but reject controls,
  // unpaired surrogates, line breaks, and invisible direction-changing text.
  if (/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(nickname)
    || /[\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/u.test(nickname)
    || !/[^\p{White_Space}\p{Mark}\p{Format}]/u.test(nickname)) {
    return { ok: false, reason: 'invalid' };
  }
  if (countGraphemes(nickname) > 24) return { ok: false, reason: 'too-long' };
  return { ok: true, nickname };
}
