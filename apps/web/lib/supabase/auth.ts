import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { authDiagnostic, safeAuthError } from './auth-diagnostics';
import { getSupabaseBrowserClient } from './client';
export const signUp = async (
  email: string,
  password: string,
  emailRedirectTo?: string,
  displayName?: string,
) =>
  getSupabaseBrowserClient().auth.signUp({
    email,
    password,
    ...(emailRedirectTo || displayName
      ? {
          options: {
            ...(emailRedirectTo ? { emailRedirectTo } : {}),
            ...(displayName
              ? { data: { display_name: displayName.trim() } }
              : {}),
          },
        }
      : {}),
  });

export const verifySignupEmailOtp = async (email: string, token: string) =>
  getSupabaseBrowserClient().auth.verifyOtp({
    email,
    token,
    type: 'email',
  });

export const resendSignupEmailOtp = async (
  email: string,
  emailRedirectTo?: string,
) =>
  getSupabaseBrowserClient().auth.resend({
    email,
    type: 'signup',
    ...(emailRedirectTo ? { options: { emailRedirectTo } } : {}),
  });

export const signIn = async (email: string, password: string) => {
  authDiagnostic('signIn:start');
  const result = await getSupabaseBrowserClient().auth.signInWithPassword({
    email,
    password,
  });
  authDiagnostic('signIn:end', {
    error: safeAuthError(result.error),
    sessionPresent: Boolean(result.data.session),
    userPresent: Boolean(result.data.user),
  });
  return result;
};

export const signOut = async () => getSupabaseBrowserClient().auth.signOut();

export const getSession = async (): Promise<Session | null> => {
  authDiagnostic('getSession:start');
  const { data, error } = await getSupabaseBrowserClient().auth.getSession();
  authDiagnostic('getSession:end', {
    error: safeAuthError(error),
    sessionPresent: Boolean(data.session),
    userPresent: Boolean(data.session?.user),
  });
  if (error)
    throw new Error('Não foi possível verificar sua sessão.', {
      cause: error,
    });
  return data.session;
};

export const getAuthenticatedUser = async (): Promise<User | null> => {
  authDiagnostic('getUser:start');
  const { data, error } = await getSupabaseBrowserClient().auth.getUser();
  authDiagnostic('getUser:end', {
    error: safeAuthError(error),
    userPresent: Boolean(data.user),
  });
  if (error)
    throw new Error('Não foi possível validar sua conta.', { cause: error });
  return data.user;
};

export const onAuthStateChange = (
  listener: (event: AuthChangeEvent, session: Session | null) => void,
) =>
  getSupabaseBrowserClient().auth.onAuthStateChange((event, session) => {
    authDiagnostic('stateChange', {
      event,
      sessionPresent: Boolean(session),
      userPresent: Boolean(session?.user),
    });
    listener(event, session);
  }).data.subscription;

export const profileDisplayName = (user: User): string | null => {
  const value = user.user_metadata?.display_name;
  return typeof value === 'string' && value.trim().length >= 2
    ? value.trim().slice(0, 50)
    : null;
};
