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

const mocks = vi.hoisted(() => ({
  auth: { status: 'signedOut' as 'signedOut' | 'signedIn' | 'loading' },
  resetPasswordForEmail: vi.fn(),
  verifyOtp: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  hasPersistedSupabaseSession: vi.fn(),
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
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
vi.mock('../../lib/supabase/auth-context', () => ({
  useAuth: () => ({
    status: mocks.auth.status,
    session: null,
    user: null,
    isAuthenticated: mocks.auth.status === 'signedIn',
  }),
}));
vi.mock('../../lib/supabase/auth', () => ({
  getSession: mocks.getSession,
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));
vi.mock('../../lib/supabase/client', () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      resetPasswordForEmail: mocks.resetPasswordForEmail,
      verifyOtp: mocks.verifyOtp,
      updateUser: mocks.updateUser,
      signOut: mocks.signOut,
    },
  }),
  hasPersistedSupabaseSession: mocks.hasPersistedSupabaseSession,
}));

import { RecoveryScreen } from './recovery-screen';

const user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' };
const session = { user };

async function requestRecoveryCode() {
  fireEvent.change(screen.getByLabelText('E-mail'), {
    target: { value: 'ana@example.com' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar Código' }));
  await screen.findByRole('heading', { name: 'Confirmar Código' });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.status = 'signedOut';
  mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
  mocks.verifyOtp.mockResolvedValue({ data: { session }, error: null });
  mocks.getSession.mockResolvedValue(session);
  mocks.getAuthenticatedUser.mockResolvedValue(user);
  mocks.hasPersistedSupabaseSession.mockReturnValue(true);
  mocks.updateUser.mockResolvedValue({ error: null });
  mocks.signOut.mockResolvedValue({ error: null });
});

afterEach(cleanup);

describe('password recovery', () => {
  test('renders the approved request screen assets, email field, message and links', () => {
    render(<RecoveryScreen emailFlowMode="otp" />);
    expect(
      screen.getByRole('heading', { name: 'Recuperar Senha' }),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Informe seu e-mail para receber as instruções de recuperação.',
      ),
    ).toBeVisible();
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('type', 'email');
    expect(screen.getByRole('button', { name: 'Enviar Código' })).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Voltar ao login' }),
    ).toHaveAttribute('href', '/auth');
    expect(screen.getByRole('link', { name: 'Criar Conta' })).toHaveAttribute(
      'href',
      '/auth?mode=register',
    );
    expect(
      screen.getByRole('img', { name: 'RPG Jovem Cristão' }),
    ).toHaveAttribute('data-src', '/assets/journey/home-entry/logotipo.png');
  });

  test('uses the native recovery link in link mode and keeps OTP controls out of that flow', async () => {
    render(<RecoveryScreen emailFlowMode="link" />);
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Link' }));

    expect(
      await screen.findByRole('heading', { name: 'Confira seu E-mail' }),
    ).toBeVisible();
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith(
      'ana@example.com',
      {
        redirectTo: `${window.location.origin}/auth/callback?flow=recovery`,
      },
    );
    expect(
      screen.queryByLabelText('Código de recuperação'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Enviar Link Novamente' }),
    ).toBeVisible();
  });

  test('rejects malformed email before calling Supabase', () => {
    render(<RecoveryScreen emailFlowMode="otp" />);
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'email-invalido' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Código' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível concluir a solicitação.',
    );
    expect(mocks.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  test('requests recovery without exposing whether the account exists', async () => {
    render(<RecoveryScreen emailFlowMode="otp" />);
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Código' }));
    expect(
      await screen.findByRole('heading', { name: 'Confirmar Código' }),
    ).toBeVisible();
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith(
      'ana@example.com',
      { redirectTo: `${window.location.origin}/auth/recover` },
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Se o endereço puder receber instruções',
    );
  });

  test('blocks duplicate requests while the provider call is pending', async () => {
    let finish!: (result: { error: null }) => void;
    mocks.resetPasswordForEmail.mockImplementation(
      () => new Promise((resolve) => (finish = resolve)),
    );
    render(<RecoveryScreen emailFlowMode="otp" />);
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Código' }));
    const pending = screen.getByRole('button', { name: 'Aguarde…' });
    expect(pending).toBeDisabled();
    fireEvent.click(pending);
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledTimes(1);
    finish({ error: null });
    expect(
      await screen.findByRole('heading', { name: 'Confirmar Código' }),
    ).toBeVisible();
  });

  test('uses the recovery OTP type and advances only after persisted identity validation', async () => {
    render(<RecoveryScreen emailFlowMode="otp" />);
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Código' }));
    await screen.findByRole('heading', { name: 'Confirmar Código' });
    fireEvent.change(screen.getByLabelText('Código de recuperação'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    await waitFor(() =>
      expect(mocks.verifyOtp).toHaveBeenCalledWith({
        email: 'ana@example.com',
        token: '123456',
        type: 'recovery',
      }),
    );
    expect(await screen.findByLabelText('Nova senha')).toBeVisible();
    expect(mocks.getSession).toHaveBeenCalledOnce();
    expect(mocks.getAuthenticatedUser).toHaveBeenCalledOnce();
    expect(mocks.hasPersistedSupabaseSession).toHaveBeenCalledOnce();
  });

  test('does not show password form if the verified session is not persisted', async () => {
    mocks.hasPersistedSupabaseSession.mockReturnValue(false);
    render(<RecoveryScreen emailFlowMode="otp" />);
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Código' }));
    await screen.findByRole('heading', { name: 'Confirmar Código' });
    fireEvent.change(screen.getByLabelText('Código de recuperação'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(screen.queryByLabelText('Nova senha')).not.toBeInTheDocument();
  });

  test('updates password only from an authenticated recovery session', async () => {
    mocks.auth.status = 'signedIn';
    render(<RecoveryScreen emailFlowMode="otp" />);
    fireEvent.change(screen.getByLabelText('Nova senha'), {
      target: { value: 'senha-nova-segura' },
    });
    fireEvent.change(screen.getByLabelText('Confirmar nova senha'), {
      target: { value: 'senha-nova-segura' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Nova Senha' }));
    await waitFor(() =>
      expect(mocks.updateUser).toHaveBeenCalledWith({
        password: 'senha-nova-segura',
      }),
    );
    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(
      await screen.findByRole('heading', { name: 'Senha Atualizada' }),
    ).toBeVisible();
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Entre novamente com sua nova senha.',
    );
    expect(
      screen.getByRole('link', { name: 'Voltar ao login' }),
    ).toHaveAttribute('href', '/auth');
  });

  test('reuses the accessible six-slot OTP input without automatic verification', async () => {
    render(<RecoveryScreen emailFlowMode="otp" />);
    await requestRecoveryCode();
    const input = screen.getByLabelText('Código de recuperação');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    expect(input.parentElement?.querySelectorAll('span')).toHaveLength(6);
    fireEvent.change(input, { target: { value: '123' } });
    expect(input).toHaveValue('123');
    expect(mocks.verifyOtp).not.toHaveBeenCalled();
  });

  test('pastes a full code, requires explicit submit and uses recovery verification', async () => {
    render(<RecoveryScreen emailFlowMode="otp" />);
    await requestRecoveryCode();
    const input = screen.getByLabelText('Código de recuperação');
    fireEvent.paste(input, {
      clipboardData: { getData: () => '123 456' },
    });
    expect(input).toHaveValue('123456');
    expect(mocks.verifyOtp).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    await waitFor(() =>
      expect(mocks.verifyOtp).toHaveBeenCalledWith({
        email: 'ana@example.com',
        token: '123456',
        type: 'recovery',
      }),
    );
  });

  test('shows an incomplete-code error without calling Supabase', async () => {
    render(<RecoveryScreen emailFlowMode="otp" />);
    await requestRecoveryCode();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'código completo de 6 dígitos',
    );
    expect(mocks.verifyOtp).not.toHaveBeenCalled();
  });

  test('resends with the recovery request and returns to email without losing it', async () => {
    render(<RecoveryScreen emailFlowMode="otp" />);
    await requestRecoveryCode();
    fireEvent.change(screen.getByLabelText('Código de recuperação'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar código' }));
    await waitFor(() =>
      expect(mocks.resetPasswordForEmail).toHaveBeenCalledTimes(2),
    );
    expect(screen.getByLabelText('Código de recuperação')).toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(
      screen.getByRole('heading', { name: 'Recuperar Senha' }),
    ).toBeVisible();
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@example.com');
  });

  test('toggles each password independently and rejects mismatch before update', async () => {
    mocks.auth.status = 'signedIn';
    render(<RecoveryScreen emailFlowMode="otp" />);
    const passwordInput = screen.getByLabelText('Nova senha');
    const confirmationInput = screen.getByLabelText('Confirmar nova senha');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(confirmationInput).toHaveAttribute('type', 'password');
    fireEvent.click(
      screen.getByRole('button', { name: 'Mostrar confirmação da senha' }),
    );
    expect(confirmationInput).toHaveAttribute('type', 'text');
    fireEvent.change(passwordInput, { target: { value: 'senha-um-segura' } });
    fireEvent.change(confirmationInput, {
      target: { value: 'senha-dois-segura' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Nova Senha' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'As senhas não correspondem',
    );
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  test('does not resend twice while a recovery request is pending', async () => {
    render(<RecoveryScreen emailFlowMode="otp" />);
    await requestRecoveryCode();
    let finish!: (result: { error: null }) => void;
    mocks.resetPasswordForEmail.mockImplementationOnce(
      () => new Promise((resolve) => (finish = resolve)),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar código' }));
    const pending = screen.getByRole('button', { name: 'Reenviar código' });
    expect(pending).toBeDisabled();
    fireEvent.click(pending);
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledTimes(2);
    finish({ error: null });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Use o código mais recente',
    );
  });
});
