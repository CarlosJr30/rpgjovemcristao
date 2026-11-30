import { AuthScreen } from '../../features/auth/auth-screen';

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; mode?: string | string[] }>;
}) {
  const { next, mode } = await searchParams;
  const inviteToken =
    typeof next === 'string'
      ? next.match(/^\/guilda\/convite\/([a-f0-9]{64})$/)?.[1]
      : undefined;
  const initialMode = mode === 'register' ? 'signUp' : 'signIn';
  return (
    <AuthScreen
      key={initialMode}
      inviteToken={inviteToken}
      initialMode={initialMode}
    />
  );
}
