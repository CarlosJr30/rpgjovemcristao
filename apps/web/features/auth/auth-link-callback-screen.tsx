'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { authLinkCallbackDestination } from '../../lib/supabase/auth-return';
import { getAuthenticatedUser, getSession } from '../../lib/supabase/auth';
import { AUTH_EMAIL_FLOW_MODE } from '../../lib/supabase/auth-email-flow';
import {
  getSupabaseBrowserClient,
  hasPersistedSupabaseSession,
} from '../../lib/supabase/client';
import styles from './registration-screen.module.css';

const art = '/assets/journey/home-entry';

export function AuthLinkCallbackScreen() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const callbackUrl = new URL(window.location.href);
    const flow = callbackUrl.searchParams.get('flow');
    const expectedHashType = flow === 'recovery' ? 'recovery' : 'signup';
    const hashParams = new URLSearchParams(callbackUrl.hash.slice(1));
    const hasSupabaseImplicitResponse =
      Boolean(hashParams.get('access_token')) &&
      Boolean(hashParams.get('refresh_token')) &&
      hashParams.get('type') === expectedHashType;
    const destination = authLinkCallbackDestination(
      flow,
      callbackUrl.searchParams.get('next'),
      callbackUrl.origin,
    );

    const finish = async () => {
      try {
        if (!destination || !hasSupabaseImplicitResponse)
          throw new Error('invalid-link-response');
        if (flow === 'signup' && AUTH_EMAIL_FLOW_MODE !== 'link')
          throw new Error('wrong-email-flow');

        // The browser SDK consumes the Supabase link response and persists its session.
        await getSupabaseBrowserClient().auth.getSession();
        const [session, user] = await Promise.all([
          getSession(),
          getAuthenticatedUser(),
        ]);
        if (
          !session ||
          !user ||
          user.is_anonymous ||
          session.user.id !== user.id ||
          !hasPersistedSupabaseSession() ||
          (flow === 'signup' && !user.email_confirmed_at)
        )
          throw new Error('invalid-confirmed-session');

        if (active) router.replace(destination);
      } catch {
        if (active)
          setError(
            'Este link é inválido ou expirou. Volte ao jogo e solicite um novo link.',
          );
      } finally {
        // The SDK has consumed the URL fragment; keep auth tokens out of browser history.
        window.history.replaceState(
          window.history.state,
          '',
          window.location.pathname,
        );
      }
    };

    void finish();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main
      className={`${styles.page} ${styles.verificationPage}`}
      aria-live="polite"
      aria-busy={!error}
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
        className={`${styles.parchment} ${styles.registrationPanel} ${styles.verificationPanel}`}
      >
        <div className={styles.titlePlate}>
          <h1>{error ? 'Não foi possível confirmar' : 'Confirmar E-mail'}</h1>
        </div>
        {error ? (
          <>
            <p className={styles.error} role="alert">
              {error}
            </p>
            <Link className={styles.login} href="/auth">
              Voltar ao login
            </Link>
          </>
        ) : (
          <p className={styles.notice} role="status">
            Validando o link recebido…
          </p>
        )}
      </section>
    </main>
  );
}
