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
  signUp,
  verifySignupEmailOtp,
  resendSignupEmailOtp,
  signOut,
  getSession,
  getAuthenticatedUser,
  hasPersistedSupabaseSession,
} = vi.hoisted(() => ({
  router: { replace: vi.fn() },
  signUp: vi.fn(),
  verifySignupEmailOtp: vi.fn(),
  resendSignupEmailOtp: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  hasPersistedSupabaseSession: vi.fn(),
}));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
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
vi.mock('../../lib/supabase/auth', () => ({
  signUp,
  verifySignupEmailOtp,
  resendSignupEmailOtp,
  signOut,
  getSession,
  getAuthenticatedUser,
}));
vi.mock('../../lib/supabase/client', () => ({ hasPersistedSupabaseSession }));

import { RegistrationScreen } from './registration-screen';

const user = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  email_confirmed_at: '2026-11-30T12:00:00.000Z',
};
const session = { user };

function fillRegistrationForm(email = 'ana@example.com') {
  fireEvent.change(screen.getByLabelText('Nome de exibição'), {
    target: { value: 'Ana da Silva' },
  });
  fireEvent.change(screen.getByLabelText('E-mail'), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText('Senha'), {
    target: { value: 'senha-segura' },
  });
  fireEvent.change(screen.getByLabelText('Confirmar senha'), {
    target: { value: 'senha-segura' },
  });
}

async function advanceToOtp() {
  signUp.mockResolvedValue({ data: { user, session: null }, error: null });
  fillRegistrationForm();
  fireEvent.click(screen.getByRole('button', { name: 'Criar Conta' }));
  expect(await screen.findByLabelText('Código de confirmação')).toBeVisible();
}

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState({}, '', '/auth?mode=register');
  hasPersistedSupabaseSession.mockReturnValue(true);
  signOut.mockResolvedValue({ error: null });
});

afterEach(cleanup);

describe('registration and signup email OTP', () => {
  test('renders the signup fields, official artwork and login link', () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    expect(screen.getByRole('heading', { name: 'Criar Conta' })).toBeVisible();
    expect(screen.getByLabelText('Nome de exibição')).toBeVisible();
    expect(screen.getByLabelText('E-mail')).toBeVisible();
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(screen.getByLabelText('Confirmar senha')).toHaveAttribute(
      'type',
      'password',
    );
    expect(
      screen.getByRole('link', { name: 'Já tenho conta' }),
    ).toHaveAttribute('href', '/auth');
    expect(
      screen.getByAltText('RPG Jovem Cristão').getAttribute('src'),
    ).toContain('url=%2Fassets%2Fjourney%2Fhome-entry%2Flogotipo.png');
  });

  test('uses the native confirmation link in link mode and never requests an OTP', async () => {
    signUp.mockResolvedValue({ data: { user, session: null }, error: null });
    resendSignupEmailOtp.mockResolvedValue({ error: null });
    render(<RegistrationScreen emailFlowMode="link" />);
    fillRegistrationForm();
    fireEvent.click(screen.getByRole('button', { name: 'Criar Conta' }));

    expect(
      await screen.findByText('Confira seu e-mail para confirmar sua conta.'),
    ).toBeVisible();
    expect(screen.getByText(/Abra o link recebido/)).toBeVisible();
    expect(
      screen.queryByLabelText('Código de confirmação'),
    ).not.toBeInTheDocument();
    const callback = signUp.mock.calls[0][2] as string;
    expect(signUp.mock.calls[0][3]).toBe('Ana da Silva');
    expect(callback).toContain('/auth/callback?flow=signup');
    expect(callback).toContain('next=%2Fjourney%2Fcreate');

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar link' }));
    await waitFor(() =>
      expect(resendSignupEmailOtp).toHaveBeenCalledWith(
        'ana@example.com',
        callback,
      ),
    );
  });

  test('shows the OTP step with one accessible six-digit input and six visual slots', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    await advanceToOtp();

    const input = screen.getByLabelText('Código de confirmação');
    expect(
      screen.getByRole('heading', { name: 'Confirmar E-mail' }),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Enviamos um código de confirmação para seu e-mail. Você pode colar o código abaixo.',
      ),
    ).toBeVisible();
    expect(
      screen.getByText('O código possui validade limitada.'),
    ).toBeVisible();
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    expect(input.parentElement?.querySelectorAll('span')).toHaveLength(6);
    expect(
      screen.getByRole('button', { name: 'Confirmar Código' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Reenviar código' }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Voltar' })).toBeVisible();
  });

  test('pastes the complete code into the single input without auto-verifying', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    await advanceToOtp();
    const input = screen.getByLabelText('Código de confirmação');

    fireEvent.paste(input, {
      clipboardData: { getData: () => '123 456' },
    });

    expect(input).toHaveValue('123456');
    expect(verifySignupEmailOtp).not.toHaveBeenCalled();
  });

  test('disables duplicate verification while the OTP request is pending', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    await advanceToOtp();
    fireEvent.change(screen.getByLabelText('Código de confirmação'), {
      target: { value: '123456' },
    });
    let finishVerification!: (result: {
      data: { user: null; session: null };
      error: { status: number };
    }) => void;
    verifySignupEmailOtp.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishVerification = resolve;
        }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    const pendingButton = screen.getByRole('button', {
      name: 'Verificando código…',
    });
    expect(pendingButton).toBeDisabled();
    fireEvent.click(pendingButton);
    expect(verifySignupEmailOtp).toHaveBeenCalledTimes(1);

    finishVerification({
      data: { user: null, session: null },
      error: { status: 400 },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'inválido ou expirado',
    );
  });

  test('returns to the registration form and clears the entered code', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    await advanceToOtp();
    fireEvent.change(screen.getByLabelText('Código de confirmação'), {
      target: { value: '123456' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(screen.getByRole('heading', { name: 'Criar Conta' })).toBeVisible();
    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@example.com');
    expect(
      screen.queryByLabelText('Código de confirmação'),
    ).not.toBeInTheDocument();
    expect(verifySignupEmailOtp).not.toHaveBeenCalled();
  });

  test('rejects invalid email and mismatched passwords before calling Auth', () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    fillRegistrationForm('ana-invalido');
    fireEvent.click(screen.getByRole('button', { name: 'Criar Conta' }));
    expect(screen.getByRole('alert')).toHaveTextContent('e-mail válido');
    expect(signUp).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'ana@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Confirmar senha'), {
      target: { value: 'outra-senha' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Criar Conta' }));
    expect(screen.getByRole('alert')).toHaveTextContent('não correspondem');
    expect(signUp).not.toHaveBeenCalled();
  });

  test('toggles password visibility and sends credentials with display name', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    fillRegistrationForm();
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Confirmar senha')).toHaveAttribute(
      'type',
      'password',
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Mostrar confirmação da senha' }),
    );
    expect(screen.getByLabelText('Confirmar senha')).toHaveAttribute(
      'type',
      'text',
    );
    expect(
      screen.getByRole('button', { name: 'Ocultar senha' }),
    ).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(screen.getByLabelText('Confirmar senha')).toHaveAttribute(
      'type',
      'text',
    );
    signUp.mockResolvedValue({ data: { user, session: null }, error: null });
    fireEvent.click(screen.getByRole('button', { name: 'Criar Conta' }));
    await screen.findByLabelText('Código de confirmação');
    expect(signUp).toHaveBeenCalledWith(
      'ana@example.com',
      'senha-segura',
      undefined,
      'Ana da Silva',
    );
    expect(router.replace).not.toHaveBeenCalled();
    expect(getAuthenticatedUser).not.toHaveBeenCalled();
  });

  test('blocks and clears an unexpected session when the project does not require email confirmation', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    fillRegistrationForm();
    signUp.mockResolvedValue({ data: { user, session }, error: null });
    fireEvent.click(screen.getByRole('button', { name: 'Criar Conta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'confirmação de e-mail',
    );
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('rejects malformed OTP without calling verifyOtp and supports resend', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    await advanceToOtp();
    fireEvent.change(screen.getByLabelText('Código de confirmação'), {
      target: { value: '12345' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    expect(screen.getByRole('alert')).toHaveTextContent('código completo');
    expect(verifySignupEmailOtp).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Código de confirmação'), {
      target: { value: '12ab34' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    expect(screen.getByRole('alert')).toHaveTextContent('apenas os números');
    expect(verifySignupEmailOtp).not.toHaveBeenCalled();
    resendSignupEmailOtp.mockResolvedValue({ error: null });
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar código' }));
    await waitFor(() =>
      expect(resendSignupEmailOtp).toHaveBeenCalledWith('ana@example.com'),
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'código mais recente',
    );
  });

  test('announces resend progress and rate limits without allowing duplicate requests', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    await advanceToOtp();
    let finishResend!: (result: { error: { status: number } }) => void;
    resendSignupEmailOtp.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishResend = resolve;
        }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar código' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Solicitando um novo código',
    );
    expect(
      screen.getByRole('button', { name: 'Verificando código…' }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Reenviar código' }));
    expect(resendSignupEmailOtp).toHaveBeenCalledTimes(1);

    finishResend({ error: { status: 429 } });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Limite de envio atingido',
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('does not create a player session when Supabase rejects the OTP', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    await advanceToOtp();
    verifySignupEmailOtp.mockResolvedValue({
      data: { user: null, session: null },
      error: { status: 400 },
    });
    fireEvent.change(screen.getByLabelText('Código de confirmação'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'inválido ou expirado',
    );
    expect(router.replace).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  test('navigates only after OTP and persisted, verified Supabase identity agree', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    await advanceToOtp();
    verifySignupEmailOtp.mockResolvedValue({
      data: { user, session },
      error: null,
    });
    getSession.mockResolvedValue(session);
    getAuthenticatedUser.mockResolvedValue(user);
    fireEvent.change(screen.getByLabelText('Código de confirmação'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith('/journey/create'),
    );
  });

  test('does not navigate if the OTP response is not persisted by the SDK', async () => {
    render(<RegistrationScreen emailFlowMode="otp" />);
    await advanceToOtp();
    verifySignupEmailOtp.mockResolvedValue({
      data: { user, session },
      error: null,
    });
    getSession.mockResolvedValue(session);
    getAuthenticatedUser.mockResolvedValue(user);
    hasPersistedSupabaseSession.mockReturnValue(false);
    fireEvent.change(screen.getByLabelText('Código de confirmação'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Código' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('sessão válida');
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('preserves an authorized guild invite through the new registration screen', () => {
    const token = 'a'.repeat(64);
    render(<RegistrationScreen inviteToken={token} />);
    expect(
      screen.getByRole('link', { name: 'Já tenho conta' }),
    ).toHaveAttribute('href', `/auth?next=%2Fguilda%2Fconvite%2F${token}`);
  });
});
