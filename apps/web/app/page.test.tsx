// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import HomePage from './page';
const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/',
}));
vi.mock('../lib/supabase/auth-context', () => ({
  useAuth: () => ({ status: 'signedOut' }),
}));
vi.mock('../features/journey/state/use-journey', () => ({
  useJourney: () => ({ status: 'logged-out' }),
}));
afterEach(cleanup);
test('mostra a entrada oficial com os dois caminhos de autenticação', () => {
  render(<HomePage />);
  expect(
    screen.getByRole('heading', {
      level: 1,
      name: 'RPG Jovem Cristão',
    }),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: 'Criar Conta' })).toHaveAttribute(
    'href',
    '/auth?mode=register',
  );
  expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute(
    'href',
    '/auth',
  );
  expect(screen.getAllByRole('link')).toHaveLength(2);
  expect(
    screen.queryByRole('button', { name: 'Criar Viajante' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByText(/Arena|Torre|Loja|Recompensa/),
  ).not.toBeInTheDocument();
});
