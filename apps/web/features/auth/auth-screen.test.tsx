// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const {
  router,
  signIn,
  signOut,
  getSession,
  getAuthenticatedUser,
  hasPersistedSupabaseSession,
  authState,
} = vi.hoisted(() => ({
  router: { replace: vi.fn() },
  signIn: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  hasPersistedSupabaseSession: vi.fn(),
  authState: {
    status: 'signedOut' as string,
    session: null as { user: { id: string } } | null,
    user: null as { id: string; email?: string } | null,
    isAuthenticated: false,
  },
}));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('next/link', () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));
vi.mock('../../lib/supabase/auth', () => ({
  signIn,
  signOut,
  getSession,
  getAuthenticatedUser,
}));
vi.mock('../../lib/supabase/client', () => ({ hasPersistedSupabaseSession }));
vi.mock('../../lib/supabase/auth-context', () => ({
  useAuth: () => authState,
}));
vi.mock('./registration-screen', () => ({
  RegistrationScreen: () => <div>Registration screen</div>,
}));

import { AuthScreen } from './auth-screen';

const user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' };
const session = { user };

const submitSignIn = () => {
  fireEvent.change(screen.getByLabelText('E-mail'), {
    target: { value: 'teste@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Senha'), {
    target: { value: 'senha-segura' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
};

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState({}, '', '/auth');
  authState.status = 'signedOut';
  authState.session = null;
  authState.user = null;
  authState.isAuthenticated = false;
  signOut.mockResolvedValue({ error: null });
  hasPersistedSupabaseSession.mockReturnValue(true);
});

afterEach(cleanup);

describe('Auth sign in contract', () => {
  test('returns to a validated pending internal destination', async () => {
    window.history.replaceState(
      {},
      '',
      '/auth?next=%2Fjourney%2Fguild%3Fcode%3Dtest-invite',
    );
    signIn.mockResolvedValue({ data: { user, session }, error: null });
    getSession.mockResolvedValue(session);
    getAuthenticatedUser.mockResolvedValue(user);
    render(<AuthScreen />);
    submitSignIn();
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(
        '/journey/guild?code=test-invite',
      ),
    );
  });

  test('renders the styled login fields, subtitle and approved account links', () => {
    render(<AuthScreen />);
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeVisible();
    expect(
      screen.getByText('Acesse sua conta e continue sua Jornada Bíblica.'),
    ).toBeVisible();
    expect(screen.getByLabelText('E-mail')).toBeVisible();
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(
      screen.getByRole('link', { name: 'Esqueci minha senha' }),
    ).toHaveAttribute('href', '/auth/recover');
    expect(screen.getByRole('link', { name: 'Criar Conta' })).toHaveAttribute(
      'href',
      '/auth?mode=register',
    );
  });

  test('renders the connected account screen and preserves both actions', async () => {
    const connectedUser = { id: user.id, email: 'ana@example.com' };
    const connectedSession = { user: connectedUser };
    authState.status = 'signedIn';
    authState.session = connectedSession;
    authState.user = connectedUser;
    authState.isAuthenticated = true;

    render(<AuthScreen />);

    expect(
      screen.getByRole('heading', { name: 'Conta Conectada' }),
    ).toBeVisible();
    expect(screen.getByText('ana@example.com')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Voltar ao jogo' }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao jogo' }));
    expect(router.replace).toHaveBeenCalledWith('/');

    router.replace.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Sair da conta' }));
    await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  test('validates empty and malformed fields without calling Auth', () => {
    render(<AuthScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Confira seu e-mail e senha.',
    );
    expect(signIn).not.toHaveBeenCalled();
  });

  test('shows and hides the password independently, then submits the same credentials', async () => {
    signIn.mockResolvedValue({ data: { user, session: null }, error: null });
    render(<AuthScreen />);
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'teste@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), {
      target: { value: 'senha-segura' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() =>
      expect(signIn).toHaveBeenCalledWith('teste@example.com', 'senha-segura'),
    );
  });

  test('disables repeated submits while authentication is pending', async () => {
    let finishSignIn!: (result: {
      data: { user: null; session: null };
      error: { status: number };
    }) => void;
    signIn.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishSignIn = resolve;
        }),
    );
    render(<AuthScreen />);
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'teste@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), {
      target: { value: 'senha-segura' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    const pending = screen.getByRole('button', { name: 'Aguarde…' });
    expect(pending).toBeDisabled();
    fireEvent.click(pending);
    expect(signIn).toHaveBeenCalledTimes(1);
    finishSignIn({
      data: { user: null, session: null },
      error: { status: 400 },
    });
    expect(await screen.findByRole('alert')).toBeVisible();
  });

  test('does not accept login without persisted SDK session', async () => {
    signIn.mockResolvedValue({ data: { user, session }, error: null });
    getSession.mockResolvedValue(session);
    getAuthenticatedUser.mockResolvedValue(user);
    hasPersistedSupabaseSession.mockReturnValue(false);
    render(<AuthScreen />);
    submitSignIn();
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('navigates only after signIn, getSession, getUser and storage agree', async () => {
    signIn.mockResolvedValue({ data: { user, session }, error: null });
    getSession.mockResolvedValue(session);
    getAuthenticatedUser.mockResolvedValue(user);
    render(<AuthScreen />);
    submitSignIn();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(getSession).toHaveBeenCalledTimes(1);
    expect(getAuthenticatedUser).toHaveBeenCalledTimes(1);
  });

  test('does not navigate when signIn returns no session', async () => {
    signIn.mockResolvedValue({ data: { user, session: null }, error: null });
    render(<AuthScreen />);
    submitSignIn();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível entrar.',
    );
    expect(router.replace).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  test('preserves the return path when opening registration', () => {
    window.history.replaceState(
      {},
      '',
      '/auth?next=%2Fjourney%2Fguild%3Fcode%3Dtest-invite',
    );
    render(<AuthScreen />);
    expect(screen.getByRole('link', { name: 'Criar Conta' })).toHaveAttribute(
      'href',
      '/auth?mode=register&next=%2Fjourney%2Fguild%3Fcode%3Dtest-invite',
    );
  });

  test('routes explicit registration mode to the new flow and keeps recovery', () => {
    const { unmount } = render(<AuthScreen />);
    expect(
      screen.getByRole('link', { name: 'Esqueci minha senha' }),
    ).toHaveAttribute('href', '/auth/recover');
    unmount();
    render(<AuthScreen initialMode="signUp" />);
    expect(screen.getByText('Registration screen')).toBeVisible();
  });
});
