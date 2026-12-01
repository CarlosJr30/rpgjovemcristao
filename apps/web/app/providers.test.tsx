// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  pathname: '/auth/callback',
  auth: { status: 'loading', session: null, user: null },
}));

vi.mock('next/navigation', () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('../lib/supabase/auth-context', () => ({
  AuthProvider: ({ children }: React.PropsWithChildren) => children,
  useAuth: () => mocks.auth,
}));
vi.mock('../features/training-qa/provider', () => ({
  TrainingQAProvider: ({ children }: React.PropsWithChildren) => children,
}));
vi.mock('../features/auth/auth-screen', () => ({
  AuthScreen: () => <div>login</div>,
}));

import { Providers } from './providers';

beforeEach(() => {
  mocks.pathname = '/auth/callback';
  mocks.auth = { status: 'loading', session: null, user: null };
});

afterEach(cleanup);

describe('callback startup gate', () => {
  test('renders the callback immediately while the provider initializes the session', () => {
    render(
      <Providers>
        <div data-testid="callback-screen">callback</div>
      </Providers>,
    );

    expect(screen.getByTestId('callback-screen')).toBeInTheDocument();
    expect(
      screen.queryByText(/Preparando sua jornada/),
    ).not.toBeInTheDocument();
  });
});
