'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../lib/supabase/auth-context';
import { getAuthenticatedUser, getSession } from '../../lib/supabase/auth';
import {
  getSupabaseBrowserClient,
  hasPersistedSupabaseSession,
} from '../../lib/supabase/client';
import css from './auth.module.css';
import { RecoveryStageScreen } from './recovery-stage-screen';
import {
  AUTH_EMAIL_FLOW_MODE,
  type AuthEmailFlowMode,
} from '../../lib/supabase/auth-email-flow';

type RecoveryStep = 'request' | 'link' | 'verify' | 'password' | 'complete';
const art = '/assets/journey/home-entry';
const OTP_DIGITS = 6;

function connectionFailure(cause: unknown) {
  return cause instanceof TypeError;
}

function serviceStatus(cause: unknown) {
  if (typeof cause !== 'object' || cause === null || !('status' in cause))
    return undefined;
  const status = cause.status;
  return typeof status === 'number' ? status : undefined;
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function RecoveryScreen({
  emailFlowMode = AUTH_EMAIL_FLOW_MODE,
}: {
  emailFlowMode?: AuthEmailFlowMode;
}) {
  const auth = useAuth();
  const [step, setStep] = useState<RecoveryStep>(
    auth.status === 'signedIn' ? 'password' : 'request',
  );
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [verifiedRecovery, setVerifiedRecovery] = useState(false);
  const [token, setToken] = useState('');
  const [otpFocused, setOtpFocused] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] =
    useState(false);
  const busyRef = useRef(false);
  const recoveryCallbackUrl = () =>
    new URL('/auth/callback?flow=recovery', window.location.origin).toString();
  const currentStep: RecoveryStep =
    step === 'complete'
      ? 'complete'
      : auth.status === 'signedIn' || verifiedRecovery
        ? 'password'
        : step;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busyRef.current) return;
    const form = new FormData(event.currentTarget);
    busyRef.current = true;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const client = getSupabaseBrowserClient();
      if (currentStep === 'request') {
        const requestedEmail = String(form.get('email') ?? '').trim();
        if (!validEmail(requestedEmail)) throw new Error('invalid-input');
        const result = await client.auth.resetPasswordForEmail(requestedEmail, {
          redirectTo:
            emailFlowMode === 'link'
              ? recoveryCallbackUrl()
              : `${window.location.origin}/auth/recover`,
        });
        if (result.error) {
          if (serviceStatus(result.error) === 429)
            throw new Error('request-rate-limit');
          if (connectionFailure(result.error)) throw new Error('network');
          throw new Error('request-failed');
        }
        setEmail(requestedEmail);
        setToken('');
        setStep(emailFlowMode === 'link' ? 'link' : 'verify');
        setMessage(
          emailFlowMode === 'link'
            ? 'Se o endereço puder receber instruções, enviaremos um link de recuperação.'
            : 'Se o endereço puder receber instruções, confira seu e-mail. Você pode informar o código aqui ou continuar pelo link recebido.',
        );
      } else if (currentStep === 'verify') {
        const token = String(form.get('token') ?? '').replace(/\D/g, '');
        if (!email || !/^\d{6}$/.test(token)) {
          setError(`Digite o código completo de ${OTP_DIGITS} dígitos.`);
          return;
        }
        const result = await client.auth.verifyOtp({
          email,
          token,
          type: 'recovery',
        });
        const verifiedSession = result.data?.session;
        if (result.error) {
          if (serviceStatus(result.error) === 429)
            throw new Error('verification-rate-limit');
          if (connectionFailure(result.error)) throw new Error('network');
          throw new Error('invalid-or-expired');
        }
        if (!verifiedSession?.user?.id)
          throw new Error('invalid-recovery-session');
        const [session, user] = await Promise.all([
          getSession(),
          getAuthenticatedUser(),
        ]);
        if (
          !session ||
          !user ||
          user.is_anonymous ||
          session.user.id !== verifiedSession.user.id ||
          user.id !== verifiedSession.user.id ||
          !hasPersistedSupabaseSession()
        )
          throw new Error('invalid-recovery-session');
        setVerifiedRecovery(true);
        setStep('password');
      } else {
        if (auth.status !== 'signedIn' && !verifiedRecovery)
          throw new Error('invalid-recovery-session');
        const password = String(form.get('password') ?? '');
        const confirmation = String(form.get('confirm') ?? '');
        if (password.length < 8) {
          setError('Use uma senha com pelo menos 8 caracteres.');
          return;
        }
        if (password !== confirmation) {
          setError('As senhas não correspondem. Confira e tente novamente.');
          return;
        }
        const result = await client.auth.updateUser({ password });
        if (result.error) throw new Error('password-update-failed');
        const signOut = await client.auth.signOut();
        if (signOut.error) throw new Error('signout-failed');
        setStep('complete');
        setVerifiedRecovery(false);
        setMessage('');
      }
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : '';
      setError(
        reason === 'network'
          ? 'Falha de conexão. Confira sua internet e tente novamente.'
          : reason === 'invalid-or-expired'
            ? 'Código inválido ou expirado. Confira o código mais recente ou solicite outro.'
            : reason === 'verification-rate-limit' ||
                reason === 'request-rate-limit'
              ? 'Limite de tentativas atingido. Aguarde um pouco antes de tentar novamente.'
              : reason === 'invalid-recovery-session'
                ? 'A sessão de recuperação não é válida. Solicite um novo código ou abra novamente o link recebido.'
                : currentStep === 'request'
                  ? 'Não foi possível concluir a solicitação. Confira os dados e tente novamente.'
                  : currentStep === 'verify'
                    ? 'Não foi possível validar o código. Tente novamente.'
                    : 'Não foi possível salvar a senha. Confira os requisitos e tente novamente.',
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const resendRecoveryCode = async () => {
    if (busyRef.current || !email) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result =
        await getSupabaseBrowserClient().auth.resetPasswordForEmail(email, {
          redirectTo:
            emailFlowMode === 'link'
              ? recoveryCallbackUrl()
              : `${window.location.origin}/auth/recover`,
        });
      if (result.error) {
        if (serviceStatus(result.error) === 429)
          throw new Error('request-rate-limit');
        if (connectionFailure(result.error)) throw new Error('network');
        throw new Error('request-failed');
      }
      setToken('');
      setMessage(
        'Se este endereço puder receber instruções, confira seu e-mail. Use o código mais recente.',
      );
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : '';
      setError(
        reason === 'network'
          ? 'Falha de conexão. Tente solicitar o código novamente.'
          : reason === 'request-rate-limit'
            ? 'Limite de envio atingido. Aguarde antes de solicitar outro código.'
            : 'Não foi possível reenviar agora. Tente novamente mais tarde.',
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const goBackToRequest = () => {
    setStep('request');
    setToken('');
    setMessage('');
    setError('');
  };

  if (currentStep !== 'request') {
    return (
      <RecoveryStageScreen
        stage={currentStep}
        busy={busy}
        error={error}
        message={message}
        token={token}
        onTokenChange={(value) =>
          setToken(value.replace(/\D/g, '').slice(0, OTP_DIGITS))
        }
        onTokenPaste={(value) =>
          setToken(value.replace(/\D/g, '').slice(0, OTP_DIGITS))
        }
        onTokenFocus={() => setOtpFocused(true)}
        onTokenBlur={() => setOtpFocused(false)}
        otpFocused={otpFocused}
        password={password}
        onPasswordChange={setPassword}
        showPassword={showPassword}
        onTogglePassword={() => setShowPassword((shown) => !shown)}
        passwordConfirmation={passwordConfirmation}
        onPasswordConfirmationChange={setPasswordConfirmation}
        showPasswordConfirmation={showPasswordConfirmation}
        onTogglePasswordConfirmation={() =>
          setShowPasswordConfirmation((shown) => !shown)
        }
        onSubmit={submit}
        onBack={goBackToRequest}
        onResend={resendRecoveryCode}
      />
    );
  }

  return (
    <main className={css.loginPage} aria-labelledby="recovery-title">
      <div className={css.loginScenery} aria-hidden="true">
        <Image src={`${art}/cenario.png`} alt="" fill sizes="100vw" priority />
      </div>
      <Link
        className={css.loginLogo}
        href="/"
        aria-label="RPG Jovem Cristão, início"
      >
        <Image
          src={`${art}/logotipo.png`}
          alt="RPG Jovem Cristão"
          width={1536}
          height={1024}
          priority
        />
      </Link>
      <div className={css.loginTravelers} aria-hidden="true">
        <Image
          className={css.loginTravelerBlue}
          src={`${art}/viajante-azul.png`}
          alt=""
          width={1024}
          height={1536}
          priority
        />
        <Image
          className={css.loginTravelerRed}
          src={`${art}/viajante-vermelha.png`}
          alt=""
          width={1024}
          height={1536}
          priority
        />
      </div>
      <section className={`${css.loginPanel} ${css.recoveryPanel}`}>
        <span
          className={`${css.loginCorner} ${css.loginCornerTopLeft}`}
          aria-hidden="true"
        />
        <span
          className={`${css.loginCorner} ${css.loginCornerTopRight}`}
          aria-hidden="true"
        />
        <span
          className={`${css.loginCorner} ${css.loginCornerBottomLeft}`}
          aria-hidden="true"
        />
        <span
          className={`${css.loginCorner} ${css.loginCornerBottomRight}`}
          aria-hidden="true"
        />
        <div className={css.loginTitlePlate}>
          <span className={css.loginTitleIcon} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="8" cy="15" r="4" />
              <path d="m10.8 12.2 8.7-8.7 2 2-2 2 1.5 1.5-2 2-1.5-1.5-4.1 4.1" />
            </svg>
          </span>
          <h1 id="recovery-title">Recuperar Senha</h1>
        </div>
        <p className={css.loginSubtitle}>
          Informe seu e-mail para receber as instruções de recuperação.
        </p>
        <form onSubmit={submit} noValidate>
          <div className={css.loginField}>
            <label htmlFor="recovery-email">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m4 7 8 6 8-6" />
              </svg>
              E-mail
            </label>
            <input
              id="recovery-email"
              name="email"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          {message && (
            <p className={css.notice} role="status">
              {message}
            </p>
          )}
          {error && (
            <p className={css.error} role="alert">
              {error}
            </p>
          )}
          <button
            className={`${css.loginSubmit} ${css.recoverySubmit}`}
            type="submit"
            disabled={busy || auth.status === 'loading'}
          >
            {busy
              ? 'Aguarde…'
              : emailFlowMode === 'link'
                ? 'Enviar Link'
                : 'Enviar Código'}
          </button>
        </form>
        <nav className={css.loginLinks} aria-label="Opções da conta">
          <Link href="/auth">Voltar ao login</Link>
          <Link href="/auth?mode=register">Criar Conta</Link>
        </nav>
      </section>
    </main>
  );
}
