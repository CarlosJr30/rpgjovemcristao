// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  router: { replace: vi.fn() },
  authGetSession: vi.fn(),
  getSession: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  hasPersistedSupabaseSession: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => mocks.router }));
vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: React.PropsWithChildren<{ href: string }>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}));
vi.mock('../../lib/supabase/auth', () => ({
  getSession: mocks.getSession,
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));
vi.mock('../../lib/supabase/client', () => ({
  getSupabaseBrowserClient: () => ({
    auth: { getSession: mocks.authGetSession },
  }),
  hasPersistedSupabaseSession: mocks.hasPersistedSupabaseSession,
}));

import { AuthLinkCallbackScreen } from './auth-link-callback-screen';

const user = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  email_confirmed_at: '2026-11-30T12:00:00.000Z',
};
const session = { user };

function setCallbackUrl(url: string) {
  window.history.replaceState({}, '', url);
}

beforeEach(() => {
  vi.clearAllMocks();
  setCallbackUrl(
    '/auth/callback?flow=signup&next=%2Fjourney%2Fcreate#access_token=redacted&refresh_token=redacted&type=signup',
  );
  mocks.authGetSession.mockResolvedValue({ data: { session }, error: null });
  mocks.getSession.mockResolvedValue(session);
  mocks.getAuthenticatedUser.mockResolvedValue(user);
  mocks.hasPersistedSupabaseSession.mockReturnValue(true);
});

afterEach(cleanup);

describe('Supabase email link callback', () => {
  test('validates the persisted confirmed identity before routing signup', async () => {
    render(<AuthLinkCallbackScreen />);
    await waitFor(() =>
      expect(mocks.router.replace).toHaveBeenCalledWith('/journey/create'),
    );
    expect(mocks.getSession).toHaveBeenCalled();
    expect(mocks.getAuthenticatedUser).toHaveBeenCalled();
    expect(window.location.hash).toBe('');
  });

  test('rejects a PKCE code because this flow uses the browser SDK implicit response', async () => {
    setCallbackUrl(
      '/auth/callback?flow=signup&next=%2Fjourney%2Fcreate&code=synthetic-pkce-code',
    );
    render(<AuthLinkCallbackScreen />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Este link é inválido ou expirou.',
    );
    expect(mocks.router.replace).not.toHaveBeenCalled();
  });

  test('sends recovery links to the fixed recovery route', async () => {
    setCallbackUrl(
      '/auth/callback?flow=recovery#access_token=redacted&refresh_token=redacted&type=recovery',
    );
    render(<AuthLinkCallbackScreen />);
    await waitFor(() =>
      expect(mocks.router.replace).toHaveBeenCalledWith('/auth/recover'),
    );
  });

  test('does not treat an existing session as a valid callback without a link response', async () => {
    setCallbackUrl(
      '/auth/callback?flow=signup&next=https%3A%2F%2Fevil.invalid',
    );
    render(<AuthLinkCallbackScreen />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Este link é inválido ou expirou.',
    );
    expect(mocks.router.replace).not.toHaveBeenCalled();
  });

  test('does not route an unconfirmed signup or external next destination', async () => {
    mocks.getAuthenticatedUser.mockResolvedValue({ id: user.id });
    setCallbackUrl(
      '/auth/callback?flow=signup&next=https%3A%2F%2Fevil.invalid#access_token=redacted&refresh_token=redacted&type=signup',
    );
    render(<AuthLinkCallbackScreen />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Este link é inválido ou expirou.',
    );
    expect(mocks.router.replace).not.toHaveBeenCalled();
  });
});
