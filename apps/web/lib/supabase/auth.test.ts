import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(),
  verifyOtp: vi.fn(),
  resend: vi.fn(),
}));

vi.mock('./client', () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      signUp: mocks.signUp,
      verifyOtp: mocks.verifyOtp,
      resend: mocks.resend,
    },
  }),
}));
vi.mock('./auth-diagnostics', () => ({
  authDiagnostic: vi.fn(),
  safeAuthError: vi.fn(),
}));

import { resendSignupEmailOtp, signUp, verifySignupEmailOtp } from './auth';

beforeEach(() => vi.clearAllMocks());

describe('Supabase signup and confirmation request shapes', () => {
  test('passes only the configured callback to signup link mode', async () => {
    const emailRedirectTo = 'https://preview.example/auth/callback?flow=signup';
    await signUp('ana@example.com', 'unused-test-password', emailRedirectTo);
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'unused-test-password',
      options: { emailRedirectTo },
    });
  });

  test('stores the trimmed display name while retaining the signup callback', async () => {
    const emailRedirectTo = 'https://preview.example/auth/callback?flow=signup';
    await signUp(
      'ana@example.com',
      'unused-test-password',
      emailRedirectTo,
      ' Ana ',
    );
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'unused-test-password',
      options: {
        emailRedirectTo,
        data: { display_name: 'Ana' },
      },
    });
  });

  test('keeps OTP signup payload and verification type unchanged', async () => {
    await signUp('ana@example.com', 'unused-test-password');
    await verifySignupEmailOtp('ana@example.com', '000000');
    expect(mocks.signUp).toHaveBeenCalledWith({
      email: 'ana@example.com',
      password: 'unused-test-password',
    });
    expect(mocks.verifyOtp).toHaveBeenCalledWith({
      email: 'ana@example.com',
      token: '000000',
      type: 'email',
    });
  });

  test('keeps resend as signup and supplies the link callback only when selected', async () => {
    await resendSignupEmailOtp('ana@example.com');
    await resendSignupEmailOtp(
      'ana@example.com',
      'https://preview.example/auth/callback?flow=signup',
    );
    expect(mocks.resend).toHaveBeenNthCalledWith(1, {
      email: 'ana@example.com',
      type: 'signup',
    });
    expect(mocks.resend).toHaveBeenNthCalledWith(2, {
      email: 'ana@example.com',
      type: 'signup',
      options: {
        emailRedirectTo: 'https://preview.example/auth/callback?flow=signup',
      },
    });
  });
});
