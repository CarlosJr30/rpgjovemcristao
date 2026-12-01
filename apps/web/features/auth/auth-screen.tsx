'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  getAuthenticatedUser,
  getSession,
  signIn,
  signOut,
} from '../../lib/supabase/auth';
import { useAuth } from '../../lib/supabase/auth-context';
import { hasPersistedSupabaseSession } from '../../lib/supabase/client';
import styles from './auth.module.css';
import { GuildInvitePreview } from '../guild-invites/invite-preview';
import Link from 'next/link';
import { entryReturn } from '../../lib/supabase/auth-return';
import { RegistrationScreen } from './registration-screen';

type Mode = 'signIn' | 'signUp';

export function ConnectedAccountScreen({
  email,
  onBack,
  onSignOut,
}: {
  email: string;
  onBack: () => void;
  onSignOut: () => void | Promise<void>;
}) {
  return (
    <main className={styles.loginPage} aria-labelledby="connected-title">
      <div className={styles.loginScenery} aria-hidden="true">
        <Image
          src="/assets/journey/home-entry/cenario.png"
          alt=""
          fill
          sizes="100vw"
          priority
        />
      </div>
      <Link
        className={styles.loginLogo}
        href="/"
        aria-label="RPG Jovem Crist&#227;o, in&#237;cio"
      >
        <Image
          src="/assets/journey/home-entry/logotipo.png"
          alt="RPG Jovem Crist&#227;o"
          width={1536}
          height={1024}
          priority
        />
      </Link>
      <div className={styles.loginTravelers} aria-hidden="true">
        <Image
          className={styles.loginTravelerBlue}
          src="/assets/journey/home-entry/viajante-azul.png"
          alt=""
          width={1024}
          height={1536}
          priority
        />
        <Image
          className={styles.loginTravelerRed}
          src="/assets/journey/home-entry/viajante-vermelha.png"
          alt=""
          width={1024}
          height={1536}
          priority
        />
      </div>
      <section className={styles.loginPanel} aria-labelledby="connected-title">
        <span
          className={`${styles.loginCorner} ${styles.loginCornerTopLeft}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.loginCorner} ${styles.loginCornerTopRight}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.loginCorner} ${styles.loginCornerBottomLeft}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.loginCorner} ${styles.loginCornerBottomRight}`}
          aria-hidden="true"
        />
        <div className={styles.loginTitlePlate}>
          <h1 id="connected-title">Conta Conectada</h1>
        </div>
        <p className={styles.loginSubtitle}>
          Sua conta est&#225; conectada como
          <strong className={styles.connectedEmail}>{email}</strong>
        </p>
        <div className={styles.connectedActions}>
          <button
            className={`${styles.connectedButton} ${styles.connectedPrimary}`}
            type="button"
            onClick={onBack}
          >
            Voltar ao jogo
          </button>
          <button
            className={`${styles.connectedButton} ${styles.connectedSecondary}`}
            type="button"
            onClick={onSignOut}
          >
            Sair da conta
          </button>
        </div>
      </section>
    </main>
  );
}

function registrationHref() {
  const next = new URLSearchParams(window.location.search).get('next');
  return next
    ? `/auth?mode=register&next=${encodeURIComponent(next)}`
    : '/auth?mode=register';
}

function SignInScreen({ inviteToken }: { inviteToken?: string }) {
  const auth = useAuth();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    setError(null);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
      setError('Confira seu e-mail e senha.');
      return;
    }
    setPending(true);
    try {
      const result = await signIn(email, password);
      if (process.env.NODE_ENV === 'development') {
        console.info(
          '[AUTH SIGNIN] error:',
          result.error
            ? {
                name: result.error.name,
                message: result.error.message,
                status: result.error.status,
              }
            : null,
        );
        console.info('[AUTH SIGNIN] user present:', Boolean(result.data.user));
        console.info(
          '[AUTH SIGNIN] session present:',
          Boolean(result.data.session),
        );
      }
      if (result.error || !result.data.user || !result.data.session)
        throw new Error('O Supabase não retornou uma sessão válida.');

      const [session, user] = await Promise.all([
        getSession(),
        getAuthenticatedUser(),
      ]);
      const storagePresent = hasPersistedSupabaseSession();
      if (process.env.NODE_ENV === 'development')
        console.info('SUPABASE SESSION STORAGE PRESENT:', storagePresent);
      if (
        !session ||
        !user ||
        user.is_anonymous ||
        session.user.id !== result.data.user.id ||
        user.id !== result.data.user.id ||
        !storagePresent
      )
        throw new Error('A sessão não permaneceu disponível após o login.');
      router.replace(entryReturn('/'));
    } catch (cause) {
      const developmentDetails =
        process.env.NODE_ENV === 'development' && cause instanceof Error
          ? ` ${cause.message}`
          : '';
      setError(
        'Não foi possível entrar. Confira seus dados e tente novamente.' +
          developmentDetails,
      );
    } finally {
      setPending(false);
    }
  };

  if (auth.status === 'signedIn') {
    return (
      <ConnectedAccountScreen
        email={auth.user.email ?? ''}
        onBack={() => router.replace(entryReturn('/'))}
        onSignOut={async () => {
          const result = await signOut();
          if (!result.error) router.replace('/');
        }}
      />
    );
  }
  return (
    <main className={styles.loginPage} aria-labelledby="auth-title">
      <div className={styles.loginScenery} aria-hidden="true">
        <Image
          src="/assets/journey/home-entry/cenario.png"
          alt=""
          fill
          sizes="100vw"
          priority
        />
      </div>
      <Link
        className={styles.loginLogo}
        href="/"
        aria-label="RPG Jovem Cristão, início"
      >
        <Image
          src="/assets/journey/home-entry/logotipo.png"
          alt="RPG Jovem Cristão"
          width={1536}
          height={1024}
          priority
        />
      </Link>
      <div className={styles.loginTravelers} aria-hidden="true">
        <Image
          className={styles.loginTravelerBlue}
          src="/assets/journey/home-entry/viajante-azul.png"
          alt=""
          width={1024}
          height={1536}
          priority
        />
        <Image
          className={styles.loginTravelerRed}
          src="/assets/journey/home-entry/viajante-vermelha.png"
          alt=""
          width={1024}
          height={1536}
          priority
        />
      </div>
      <section className={styles.loginPanel} aria-labelledby="auth-title">
        <span
          className={`${styles.loginCorner} ${styles.loginCornerTopLeft}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.loginCorner} ${styles.loginCornerTopRight}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.loginCorner} ${styles.loginCornerBottomLeft}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.loginCorner} ${styles.loginCornerBottomRight}`}
          aria-hidden="true"
        />
        <div className={styles.loginTitlePlate}>
          <span className={styles.loginTitleIcon} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" />
              <path d="M13 8l4 4-4 4m4-4H8" />
            </svg>
          </span>
          <h1 id="auth-title">Entrar</h1>
        </div>
        <p className={styles.loginSubtitle}>
          Acesse sua conta e continue sua Jornada Bíblica.
        </p>
        {inviteToken && (
          <GuildInvitePreview key={inviteToken} token={inviteToken} />
        )}
        <form onSubmit={submit} noValidate>
          <div className={styles.loginField}>
            <label htmlFor="signin-email">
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
              id="signin-email"
              name="email"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="email"
              required
            />
          </div>
          <div className={styles.loginField}>
            <label htmlFor="signin-password">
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
            <span className={styles.loginInputShell}>
              <input
                id="signin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
              />
              <button
                className={styles.loginVisibility}
                type="button"
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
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
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <button
            className={styles.loginSubmit}
            type="submit"
            disabled={pending || auth.status === 'loading'}
          >
            {pending ? (
              <span className={styles.loginLoading} aria-hidden="true" />
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" />
                <path d="M13 8l4 4-4 4m4-4H8" />
              </svg>
            )}
            {pending ? 'Aguarde…' : 'Entrar'}
          </button>
        </form>
        <nav className={styles.loginLinks} aria-label="Opções da conta">
          <Link href="/auth/recover">Esqueci minha senha</Link>
          <Link href={registrationHref()}>Criar Conta</Link>
        </nav>
      </section>
    </main>
  );
}

export function AuthScreen({
  inviteToken,
  initialMode = 'signIn',
}: {
  inviteToken?: string;
  initialMode?: Mode;
}) {
  if (initialMode === 'signUp')
    return <RegistrationScreen inviteToken={inviteToken} />;
  return <SignInScreen inviteToken={inviteToken} />;
}
