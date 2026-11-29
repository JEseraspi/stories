import { expect, test } from '@jest/globals';

import { validateNickname } from '@/game/profile';
import { decodeProfile, decodeProfileJson } from '@/services/profileRepository.types';

test('names trim only at the boundary and retain accents, punctuation, and internal spaces', () => {
  expect(validateNickname('  María-José O’Neil  ')).toEqual({ ok: true, nickname: 'María-José O’Neil' });
  expect(validateNickname("Jean  d'Arc")).toEqual({ ok: true, nickname: "Jean  d'Arc" });
  expect(validateNickname('')).toEqual({ ok: false, reason: 'empty' });
  expect(validateNickname(' \u2003  ')).toEqual({ ok: false, reason: 'empty' });
});

test.each(['é', 'e\u0301', '👩🏽‍🚀', '👨‍👩‍👧‍👦', '🇵🇭', 'क्ष'])('the 24-character boundary counts graphemes: %s', grapheme => {
  expect(validateNickname(grapheme.repeat(24))).toEqual({ ok: true, nickname: grapheme.repeat(24) });
  expect(validateNickname(grapheme.repeat(25))).toEqual({ ok: false, reason: 'too-long' });
});

test.each(['\u200D', '\u0301', 'Mia\u0000', 'Mia\nJose', 'Mia\u202E', '\uD800'])('unusable control or invisible-only input is rejected: %s', input => {
  expect(validateNickname(input)).toEqual({ ok: false, reason: 'invalid' });
});

test('stored records must be canonical, supported, and valid without destructive repair', () => {
  expect(decodeProfile({ schemaVersion: 1, nickname: 'Mia' })).toEqual({ schemaVersion: 1, nickname: 'Mia' });
  expect(() => decodeProfile({ schemaVersion: 2, nickname: 'Mia' })).toThrow('Unsupported');
  expect(() => decodeProfile({ schemaVersion: 1, nickname: '  Mia  ' })).toThrow('Invalid');
  expect(() => decodeProfile({ schemaVersion: 1, nickname: '' })).toThrow('Invalid');
  expect(() => decodeProfileJson('{broken')).toThrow();
});
