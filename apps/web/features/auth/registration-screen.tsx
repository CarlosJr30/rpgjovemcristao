'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  getAuthenticatedUser,
  getSession,
  resendSignupEmailOtp,
  signOut,
  signUp,
  verifySignupEmailOtp,
} from '../../lib/supabase/auth';
import { hasPersistedSupabaseSession } from '../../lib/supabase/client';
import { registrationDestination } from '../../lib/supabase/auth-return';
import {
  AUTH_EMAIL_FLOW_MODE,
  type AuthEmailFlowMode,
} from '../../lib/supabase/auth-email-flow';
import styles from './registration-screen.module.css';

const art = '/assets/journey/home-entry';

type AuthFailure = { status?: number; message?: string };
type RegistrationStep = 'form' | 'verification';
const OTP_DIGITS = 6;

function connectionError(error: unknown) {
  return (
    error instanceof TypeError ||
    (typeof error === 'object' &&
      error !== null &&
      !('status' in error) &&
      !('name' in error))
  );
}

function serviceStatus(error: unknown) {
  if (typeof error !== 'object' || error === null) return undefined;
  const status = (error as AuthFailure).status;
  return typeof status === 'number' ? status : undefined;
}

export function RegistrationScreen({
  inviteToken,
  emailFlowMode = AUTH_EMAIL_FLOW_MODE,
}: {
  inviteToken?: string;
  emailFlowMode?: AuthEmailFlowMode;
}) {
  const router = useRouter();
  const [step, setStep] = useState<RegistrationStep>('form');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] =
    useState(false);
  const [token, setToken] = useState('');
  const [otpFocused, setOtpFocused] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const signupCallbackUrl = () => {
    const callback = new URL('/auth/callback', window.location.origin);
    callback.searchParams.set('flow', 'signup');
    callback.searchParams.set('next', registrationDestination());
    return callback.toString();
  };

  const submitRegistration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const normalizedDisplayName = displayName.trim();
    const normalizedEmail = email.trim();
    if (normalizedDisplayName.length < 2 || normalizedDisplayName.length > 50) {
      setError('Informe um nome de exibição entre 2 e 50 caracteres.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (!password || !passwordConfirmation) {
      setError('Preencha os dois campos de senha.');
      return;
    }
    if (password !== passwordConfirmation) {
      setError('As senhas não correspondem. Confira e tente novamente.');
      return;
    }

    setPending(true);
    try {
      const result =
        emailFlowMode === 'link'
          ? await signUp(
              normalizedEmail,
              password,
              signupCallbackUrl(),
              normalizedDisplayName,
            )
          : await signUp(
              normalizedEmail,
              password,
              undefined,
              normalizedDisplayName,
            );
      if (result.error) {
        if (serviceStatus(result.error) === 429) {
          setError('Muitas tentativas. Aguarde um pouco e tente novamente.');
        } else if (connectionError(result.error)) {
          setError('Falha de conexão. Confira sua internet e tente novamente.');
        } else {
          setError(
            'Não foi possível concluir o cadastro. Confira os dados e tente novamente.',
          );
        }
        return;
      }

      // Signup with confirmations enabled must not grant a session before verification.
      if (result.data.session) {
        await signOut();
        setError(
          'A confirmação de e-mail não está sendo exigida pelo serviço. O acesso foi bloqueado; procure o suporte.',
        );
        return;
      }

      setEmail(normalizedEmail);
      setStep('verification');
      setNotice(
        emailFlowMode === 'link'
          ? 'Confira seu e-mail para confirmar sua conta.'
          : 'Se este endereço puder receber uma confirmação, enviaremos um código. Confira também o lixo eletrônico.',
      );
    } catch (cause) {
      setError(
        connectionError(cause)
          ? 'Falha de conexão. Confira sua internet e tente novamente.'
          : 'Não foi possível concluir o cadastro. Tente novamente.',
      );
    } finally {
      setPending(false);
    }
  };

  const submitVerification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const cleanToken = token.replace(/\s/g, '');
    if (!/^\d*$/.test(cleanToken)) {
      setError('Digite apenas os números do código recebido por e-mail.');
      return;
    }
    if (cleanToken.length !== OTP_DIGITS) {
      setError(
        `Digite o código completo de ${OTP_DIGITS} dígitos recebido por e-mail.`,
      );
      return;
    }

    setPending(true);
    try {
      const result = await verifySignupEmailOtp(email, cleanToken);
      if (result.error || !result.data.user || !result.data.session) {
        setError(
          connectionError(result.error)
            ? 'Falha de conexão. Seu código não foi validado; tente novamente.'
            : 'Código inválido ou expirado. Confira a mensagem mais recente ou solicite outro código.',
        );
        return;
      }

      const [session, user] = await Promise.all([
        getSession(),
        getAuthenticatedUser(),
      ]);
      if (
        !session ||
        !user ||
        user.is_anonymous ||
        !user.email_confirmed_at ||
        session.user.id !== result.data.user.id ||
        user.id !== result.data.user.id ||
        !hasPersistedSupabaseSession()
      ) {
        setError(
          'O serviço não confirmou uma sessão válida. Tente entrar novamente ou solicite um novo código.',
        );
        return;
      }

      setNotice('E-mail confirmado. Preparando sua jornada…');
      router.replace(registrationDestination());
    } catch (cause) {
      setError(
        connectionError(cause)
          ? 'Falha de conexão. Confira sua internet e tente novamente.'
          : 'Não foi possível validar o código. Tente novamente.',
      );
    } finally {
      setPending(false);
    }
  };

  const resendCode = async () => {
    setError(null);
    setNotice('Solicitando um novo código…');
    setPending(true);
    try {
      const result =
        emailFlowMode === 'link'
          ? await resendSignupEmailOtp(email, signupCallbackUrl())
          : await resendSignupEmailOtp(email);
      if (result.error) {
        setNotice(null);
        setError(
          serviceStatus(result.error) === 429
            ? 'Limite de envio atingido. Aguarde antes de solicitar outro código.'
            : connectionError(result.error)
              ? 'Falha de conexão. Tente solicitar o código novamente.'
              : 'Não foi possível reenviar agora. Aguarde um pouco e tente novamente.',
        );
        return;
      }
      setNotice(
        emailFlowMode === 'link'
          ? 'Se este cadastro puder receber outra confirmação, um novo link será enviado.'
          : 'Se este cadastro puder receber outra confirmação, um novo código será enviado. Use sempre o código mais recente.',
      );
    } catch (cause) {
      setNotice(null);
      setError(
        connectionError(cause)
          ? 'Falha de conexão. Tente solicitar o código novamente.'
          : 'Não foi possível reenviar agora. Aguarde um pouco e tente novamente.',
      );
    } finally {
      setPending(false);
    }
  };

  const loginHref = inviteToken
    ? `/auth?next=${encodeURIComponent(`/guilda/convite/${inviteToken}`)}`
    : '/auth';

  return (
    <main
      className={`${styles.page} ${step === 'form' ? styles.registrationPage : styles.verificationPage}`}
      aria-labelledby="registration-title"
    >
      <div className={styles.scenery} aria-hidden="true">
        <Image src={`${art}/cenario.png`} alt="" fill sizes="100vw" priority />
      </div>
      <Link
        className={styles.logo}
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
      <div className={styles.travelers} aria-hidden="true">
        <Image
          className={styles.blue}
          src={`${art}/viajante-azul.png`}
          alt=""
          width={1024}
          height={1536}
          priority
        />
        <Image
          className={styles.red}
          src={`${art}/viajante-vermelha.png`}
          alt=""
          width={1024}
          height={1536}
          priority
        />
      </div>
      <section
        className={`${styles.parchment} ${styles.registrationPanel} ${step === 'verification' ? styles.verificationPanel : ''}`}
        aria-labelledby="registration-title"
      >
        {step === 'form' ? (
          <>
            <span
              className={`${styles.corner} ${styles.cornerTopLeft}`}
              aria-hidden="true"
            />
            <span
              className={`${styles.corner} ${styles.cornerTopRight}`}
              aria-hidden="true"
            />
            <span
              className={`${styles.corner} ${styles.cornerBottomLeft}`}
              aria-hidden="true"
            />
            <span
              className={`${styles.corner} ${styles.cornerBottomRight}`}
              aria-hidden="true"
            />
            <div className={styles.titlePlate}>
              <span className={styles.titleIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.2 0-7 2.3-7 5.3V21h12v-2.7c0-1.4.5-2.7 1.4-3.7A10 10 0 0 0 9 13Z" />
                  <path
                    d="M19 12v8m-4-4h8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <h1 id="registration-title">Criar Conta</h1>
            </div>
            <p className={styles.subtitle}>Comece sua Jornada Bíblica</p>
            <form onSubmit={submitRegistration} noValidate>
              <div className={styles.field}>
                <label htmlFor="registration-display-name">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21v-1a8 8 0 0 1 16 0v1Z" />
                  </svg>
                  Nome de exibição
                </label>
                <span className={styles.inputShell}>
                  <input
                    id="registration-display-name"
                    type="text"
                    name="displayName"
                    minLength={2}
                    maxLength={50}
                    autoComplete="name"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    required
                  />
                </span>
              </div>
              <div className={styles.field}>
                <label htmlFor="registration-email">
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
                <span className={styles.inputShell}>
                  <input
                    id="registration-email"
                    type="email"
                    name="email"
                    inputMode="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </span>
              </div>
              <div className={styles.field}>
                <label htmlFor="registration-password">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2" />
                  </svg>
                  Senha
                </label>
                <span className={styles.inputShell}>
                  <input
                    id="registration-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button
                    className={styles.visibility}
                    type="button"
                    aria-label={
                      showPassword ? 'Ocultar senha' : 'Mostrar senha'
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((visible) => !visible)}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {showPassword ? (
                        <>
                          <path d="M3 3 21 21" />
                          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                          <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.3 0 9 4.6 10 7-.4 1-1.2 2.2-2.4 3.3M6.2 6.2C3.8 7.7 2.4 10 2 12c1 2.4 4.7 7 10 7a10 10 0 0 0 3.1-.5" />
                        </>
                      ) : (
                        <>
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                          <circle cx="12" cy="12" r="3" />
                        </>
                      )}
                    </svg>
                  </button>
                </span>
              </div>
              <div className={styles.field}>
                <label htmlFor="registration-password-confirmation">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2" />
                  </svg>
                  Confirmar senha
                </label>
                <span className={styles.inputShell}>
                  <input
                    id="registration-password-confirmation"
                    type={showPasswordConfirmation ? 'text' : 'password'}
                    name="passwordConfirmation"
                    autoComplete="new-password"
                    value={passwordConfirmation}
                    onChange={(event) =>
                      setPasswordConfirmation(event.target.value)
                    }
                    required
                  />
                  <button
                    className={styles.visibility}
                    type="button"
                    aria-label={
                      showPasswordConfirmation
                        ? 'Ocultar confirmação da senha'
                        : 'Mostrar confirmação da senha'
                    }
                    aria-pressed={showPasswordConfirmation}
                    onClick={() =>
                      setShowPasswordConfirmation((visible) => !visible)
                    }
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {showPasswordConfirmation ? (
                        <>
                          <path d="M3 3 21 21" />
                          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                          <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.3 0 9 4.6 10 7-.4 1-1.2 2.2-2.4 3.3M6.2 6.2C3.8 7.7 2.4 10 2 12c1 2.4 4.7 7 10 7a10 10 0 0 0 3.1-.5" />
                        </>
                      ) : (
                        <>
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                          <circle cx="12" cy="12" r="3" />
                        </>
                      )}
                    </svg>
                  </button>
                </span>
              </div>
              <p className={styles.info}>
                Você confirmará sua conta com um código no próximo passo.
              </p>
              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}
              <button
                className={styles.submit}
                type="submit"
                disabled={pending}
              >
                {pending ? (
                  <span className={styles.loadingMark} aria-hidden="true" />
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.2 0-7 2.3-7 5.3V21h12v-2.7c0-1.4.5-2.7 1.4-3.7A10 10 0 0 0 9 13Z" />
                    <path
                      d="M19 12v8m-4-4h8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.3"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                {pending ? 'Criando conta…' : 'Criar Conta'}
              </button>
            </form>
            <Link className={styles.login} href={loginHref}>
              Já tenho conta
            </Link>
          </>
        ) : (
          <>
            <span
              className={`${styles.corner} ${styles.cornerTopLeft}`}
              aria-hidden="true"
            />
            <span
              className={`${styles.corner} ${styles.cornerTopRight}`}
              aria-hidden="true"
            />
            <span
              className={`${styles.corner} ${styles.cornerBottomLeft}`}
              aria-hidden="true"
            />
            <span
              className={`${styles.corner} ${styles.cornerBottomRight}`}
              aria-hidden="true"
            />
            <div className={styles.titlePlate}>
              <span className={styles.titleIcon} aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2.5" y="4.5" width="15" height="12" rx="2" />
                  <path d="m3.5 6 6.5 5 6.5-5" />
                  <path d="m15.5 17 2 2 4-4" />
                </svg>
              </span>
              <h1 id="registration-title">Confirmar E-mail</h1>
            </div>
            <p className={styles.subtitle}>
              {emailFlowMode === 'link'
                ? 'Abra o link recebido por e-mail e retorne ao jogo.'
                : 'Digite o código enviado para seu e-mail.'}
            </p>
            {emailFlowMode === 'link' ? (
              <>
                <p className={styles.otpInfo}>
                  A confirmação só será concluída depois que você abrir o link
                  recebido. Depois, volte a esta janela para continuar.
                </p>
                {notice && (
                  <p className={styles.notice} role="status">
                    {notice}
                  </p>
                )}
                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className={styles.otpInfo}>
                  Enviamos um código de confirmação para seu e-mail. Você pode
                  colar o código abaixo.
                </p>
                <form onSubmit={submitVerification} noValidate>
                  <label htmlFor="registration-otp">
                    Código de confirmação
                  </label>
                  <div
                    className={styles.otpControl}
                    data-invalid={Boolean(error)}
                  >
                    <div className={styles.otpSlots} aria-hidden="true">
                      {Array.from({ length: OTP_DIGITS }, (_, index) => (
                        <span
                          className={styles.otpSlot}
                          data-filled={Boolean(token[index])}
                          data-active={
                            otpFocused &&
                            index === Math.min(token.length, OTP_DIGITS - 1)
                          }
                          key={index}
                        >
                          {token[index] ?? ''}
                        </span>
                      ))}
                    </div>
                    <input
                      id="registration-otp"
                      type="text"
                      name="otp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={20}
                      value={token}
                      aria-describedby={
                        error
                          ? 'registration-otp-help registration-otp-error'
                          : 'registration-otp-help'
                      }
                      aria-invalid={Boolean(error)}
                      onFocus={() => setOtpFocused(true)}
                      onBlur={() => setOtpFocused(false)}
                      onPaste={(event) => {
                        event.preventDefault();
                        setToken(
                          event.clipboardData
                            .getData('text')
                            .replace(/\s/g, '')
                            .slice(0, OTP_DIGITS),
                        );
                      }}
                      onChange={(event) =>
                        setToken(
                          event.target.value
                            .replace(/\s/g, '')
                            .slice(0, OTP_DIGITS),
                        )
                      }
                      required
                    />
                  </div>
                  <p className={styles.otpHelp} id="registration-otp-help">
                    O código possui validade limitada.
                  </p>
                  {error && (
                    <p
                      className={styles.error}
                      id="registration-otp-error"
                      role="alert"
                    >
                      {error}
                    </p>
                  )}
                  {notice && (
                    <p className={styles.notice} role="status">
                      {notice}
                    </p>
                  )}
                  <button
                    className={styles.submit}
                    type="submit"
                    disabled={pending}
                  >
                    {pending ? (
                      <span className={styles.loadingMark} aria-hidden="true" />
                    ) : (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m5 12 4.5 4.5L19 7" />
                      </svg>
                    )}
                    {pending ? 'Verificando código…' : 'Confirmar Código'}
                  </button>
                </form>
              </>
            )}
            <button
              className={`${styles.login} ${styles.otpLink}`}
              type="button"
              onClick={resendCode}
              disabled={pending}
            >
              {emailFlowMode === 'link' ? 'Reenviar link' : 'Reenviar código'}
            </button>
            <button
              className={styles.back}
              type="button"
              disabled={pending}
              onClick={() => {
                setStep('form');
                setToken('');
                setError(null);
                setNotice(null);
              }}
            >
              Voltar
            </button>
          </>
        )}
        {step === 'form' && notice && (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        )}
      </section>
    </main>
  );
}
