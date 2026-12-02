// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

const state = vi.hoisted(() => ({
  auth: { status: 'signedIn' as string },
  journey: { status: 'loading' as string, traveler: null as unknown },
  replace: vi.fn(),
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    prefetch,
    ...props
  }: React.PropsWithChildren<{ href: string; prefetch?: boolean }>) => (
    <a
      href={href}
      data-prefetch={prefetch === false ? 'false' : undefined}
      {...props}
    >
      {children}
    </a>
  ),
}));
vi.mock('next/image', () => ({
  default: ({ src, alt, className }: { src: string; alt: string; className?: string }) => <span role={alt ? 'img' : undefined} aria-label={alt || undefined} data-src={src} className={className} />,
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: state.replace }) }));
vi.mock('../../../lib/supabase/auth-context', () => ({ useAuth: () => state.auth }));
vi.mock('../state/use-journey', () => ({ useJourney: () => state.journey }));
vi.mock('../../../lib/supabase/online-sync', () => ({ listTravelersForCurrentSession: () => [] }));
vi.mock('../../release-ebd/shell', () => ({ ReleaseShell: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
vi.mock('../../release-ebd/sanctuary', () => ({ ReleasedSanctuary: () => null }));
vi.mock('../../release-ebd/home-entry', () => ({ HomeEntry: () => null }));

import { ReleaseHome } from '../../release-ebd/home';
import { createTraveler } from '../domain/traveler';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

test('authenticated traveler enters the camp with saved appearance, real HUD values and existing destinations', () => {
  const traveler = createTraveler('Ester', { hair: 'longo', outfit: 'azul', skin: 'medio' }, 'traveler-rpg2-007c', '2026-12-02T12:00:00.000Z');
  traveler.level = 7;
  traveler.xp = 1840;
  traveler.coins = 275;
  traveler.avatar.gender = 'female';
  traveler.avatar.face = 2;
  traveler.avatar.hair = 3;
  state.auth.status = 'signedIn';
  state.journey = { status: 'ready', traveler };

  render(<ReleaseHome />);

  expect(screen.getByRole('main', { name: 'Acampamento Principal' })).toHaveAttribute('data-camp', 'rpg2-007c');
  expect(screen.getByText('Ester')).toBeInTheDocument();
  expect(screen.getByText('Nível 7')).toBeInTheDocument();
  expect(screen.getByText(/XP 1\.840 \/ 5\.600/)).toBeInTheDocument();
  expect(screen.getByText('275')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Ester, viajante feminina' })).toHaveAttribute('data-src', expect.stringContaining('female_face2_hair3.png'));
  expect(screen.getAllByRole('link', { name: 'Missões' })).toHaveLength(2);
  expect(screen.getAllByRole('link', { name: 'Missões' })[0]).toHaveAttribute('href', '/journey/phases/o-jardim-e-a-escolha');
  expect(screen.getByRole('link', { name: /Mapa bíblico/ })).toHaveAttribute('href', '/journey/worlds');
  expect(screen.getByRole('link', { name: /Abrir perfil e equipamentos de Ester/ })).toHaveAttribute('href', '/journey/hero');
  expect(screen.getByRole('link', { name: 'Equipamentos' })).toHaveAttribute('href', '/journey/equipment');
  expect(screen.getByRole('link', { name: 'Equipamentos' })).toHaveAttribute('data-prefetch', 'false');
  expect(screen.getByRole('link', { name: 'Loja' })).toHaveAttribute('href', '/journey/shop');
  expect(screen.getByRole('link', { name: 'Loja' })).toHaveAttribute('data-prefetch', 'false');
  expect(screen.getByRole('link', { name: /Abrir perfil e equipamentos de Ester/ })).toHaveAttribute('href', '/journey/hero');
  expect(screen.getAllByRole('link', { name: 'Mochila' })[0]).toHaveAttribute('href', '/journey/backpack');
  expect(screen.queryByText('Bem-vindo, Ester')).not.toBeInTheDocument();
});
