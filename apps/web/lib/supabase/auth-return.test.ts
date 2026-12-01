// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';
import {
  authCallbackPath,
  authLinkCallbackDestination,
  entryReturn,
  registrationDestination,
  safeEntryReturn,
} from './auth-return';

afterEach(() => window.history.replaceState({}, '', '/'));
test('member invitation returns through login registration and confirmation without its fragment', () => {
  const next = '/guilda/participar';
  window.history.replaceState({}, '', `/auth?next=${encodeURIComponent(next)}`);
  expect(entryReturn('/')).toBe(next);
  expect(registrationDestination()).toBe(
    '/journey/create?next=%2Fguilda%2Fparticipar',
  );
  expect(authCallbackPath()).toBe('/auth?next=%2Fguilda%2Fparticipar');
  expect(safeEntryReturn(next + '#secret', window.location.origin)).toBe(next);
});

test('auth link callbacks use only fixed recovery and released signup destinations', () => {
  const origin = window.location.origin;
  expect(authLinkCallbackDestination('recovery', '/external', origin)).toBe(
    '/auth/recover',
  );
  expect(authLinkCallbackDestination('signup', '/journey/create', origin)).toBe(
    '/journey/create',
  );
  expect(
    authLinkCallbackDestination('signup', 'https://attacker.invalid', origin),
  ).toBe('/journey/create');
  expect(authLinkCallbackDestination('other', '/journey/create', origin)).toBe(
    null,
  );
});

test('keeps the clean leadership invitation destination without a token in the return URL', () => {
  const target = '/guilda/lideranca/convite';
  window.history.replaceState(
    {},
    '',
    `/auth?next=${encodeURIComponent(target)}`,
  );
  expect(entryReturn('/')).toBe(target);
  expect(registrationDestination()).toBe(
    `/journey/create?next=${encodeURIComponent(target)}`,
  );
  expect(
    safeEntryReturn(target + '/arbitrary', window.location.origin),
  ).toBeNull();
});

test('keeps an internal guild destination and its query without granting membership', () => {
  const target = '/journey/guild?code=test-invite';
  window.history.replaceState(
    {},
    '',
    `/auth?next=${encodeURIComponent(target)}`,
  );
  expect(entryReturn('/')).toBe(target);
  expect(registrationDestination()).toBe(
    `/journey/create?next=${encodeURIComponent(target)}`,
  );
  expect(authCallbackPath()).toBe(`/auth?next=${encodeURIComponent(target)}`);
});

test('keeps the agreed token route through registration and confirmation callback', () => {
  const path = `/guilda/convite/${'a'.repeat(64)}`;
  window.history.replaceState({}, '', `/auth?next=${encodeURIComponent(path)}`);
  expect(entryReturn('/')).toBe(path);
  expect(registrationDestination()).toBe(
    `/journey/create?next=${encodeURIComponent(path)}`,
  );
  expect(authCallbackPath()).toBe(`/auth?next=${encodeURIComponent(path)}`);
  expect(
    safeEntryReturn('/guilda/convite/invalid', window.location.origin),
  ).toBeNull();
});

test('refuses external, protocol-relative, auth-loop and malformed return paths', () => {
  for (const candidate of [
    'https://attacker.invalid/journey/guild',
    '//attacker.invalid/journey/guild',
    '/\\attacker.invalid/journey/guild',
    'javascript:alert(1)',
    '/auth',
    '/journey/../auth',
    '/journey/arena/arbitrary',
    '/journey/tower',
    '/journey/shop',
    null,
  ]) {
    expect(safeEntryReturn(candidate, window.location.origin)).toBeNull();
  }
  expect(entryReturn('/')).toBe('/');
  for (const path of [
    '/journey/arena',
    '/journey/arena/deck',
    '/journey/arena/tower',
  ])
    expect(safeEntryReturn(path, window.location.origin)).toBe(path);
  expect(registrationDestination()).toBe('/journey/create');
});
