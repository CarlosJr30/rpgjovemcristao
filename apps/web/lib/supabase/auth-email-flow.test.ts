import { describe, expect, test } from 'vitest';
import { resolveAuthEmailFlowMode } from './auth-email-flow';

describe('auth email flow mode', () => {
  test('defaults to link and only accepts the explicit OTP value', () => {
    expect(resolveAuthEmailFlowMode(undefined)).toBe('link');
    expect(resolveAuthEmailFlowMode('link')).toBe('link');
    expect(resolveAuthEmailFlowMode('otp')).toBe('otp');
    expect(resolveAuthEmailFlowMode('OTP')).toBe('link');
    expect(resolveAuthEmailFlowMode('anything-else')).toBe('link');
  });
});
