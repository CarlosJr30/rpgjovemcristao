// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  router: { replace: vi.fn() },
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
  mocks.getSession.mockImplementation(async () => {
    window.history.replaceState(
      window.history.state,
      '',
      window.location.pathname + window.location.search,
    );
    return session;
  });
  mocks.getAuthenticatedUser.mockResolvedValue(user);
  mocks.hasPersistedSupabaseSession.mockReturnValue(true);
});

afterEach(cleanup);

describe('Supabase email link callback', () => {
  test('keeps a themed loading state until SDK session initialization resolves', async () => {
    let resolveSession!: (value: typeof session) => void;
    mocks.getSession.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSession = resolve;
        }),
    );
    render(<AuthLinkCallbackScreen />);

    expect(
      screen.getByRole('heading', {
        name: 'Validando sua solicita\u00e7\u00e3o.',
      }),
    ).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Aguarde enquanto confirmamos sua solicita\u00e7\u00e3o com seguran\u00e7a.',
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    window.history.replaceState(
      {},
      '',
      window.location.pathname + window.location.search,
    );
    resolveSession(session);
    await waitFor(() =>
      expect(mocks.router.replace).toHaveBeenCalledWith('/journey/create'),
    );
  });

  test('shows an error only after the SDK finishes without consuming an invalid response', async () => {
    mocks.getSession.mockResolvedValueOnce(null);
    render(<AuthLinkCallbackScreen />);

    expect(
      screen.getByRole('heading', {
        name: 'Validando sua solicita\u00e7\u00e3o.',
      }),
    ).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Este link \u00e9 inv\u00e1lido ou expirou.',
    );
    expect(mocks.getAuthenticatedUser).not.toHaveBeenCalled();
    expect(mocks.router.replace).not.toHaveBeenCalled();
  });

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
      'Este link \u00e9 inv\u00e1lido ou expirou.',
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
      'Este link \u00e9 inv\u00e1lido ou expirou.',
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
      'Este link \u00e9 inv\u00e1lido ou expirou.',
    );
    expect(mocks.router.replace).not.toHaveBeenCalled();
  });
});
