// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  auth: { current: { status: 'signedOut', session: null, user: null, isAuthenticated: false } as Record<string, unknown> },
  journey: { current: { status: 'empty' } as Record<string, unknown> },
  registerTraveler: vi.fn(), push: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, replace: mocks.push }) }));
vi.mock('next/link', () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock('next/image', () => ({ default: ({ src, alt }: { src: string; alt: string }) => <span aria-label={alt || undefined} data-src={src} /> }));
vi.mock('../components/official-traveler-portrait', () => ({
  OfficialTravelerPortrait: ({ identity, face = 1, hair = 1, alt = '' }: { identity: string; face?: number; hair?: number; alt?: string }) => <div role={alt ? 'img' : undefined} aria-label={alt || undefined} data-identity={identity} data-face={face} data-hair={hair} />,
}));
vi.mock('../state/use-journey', () => ({ useJourney: () => mocks.journey.current, registerTraveler: mocks.registerTraveler }));
vi.mock('../../../lib/supabase/auth-context', () => ({ useAuth: () => mocks.auth.current }));
vi.mock('../../../lib/supabase/auth', () => ({ profileDisplayName: () => null }));
import { CreateScreen } from './create';
import { travelerCustomizationPortraitFor, travelerCustomizationThumbnailFor, travelerCustomizationV3PortraitFor } from '../data/traveler-visuals';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const signedIn = { status: 'signedIn', session: { user: { id: userId } }, user: { id: userId }, isAuthenticated: true };
beforeEach(() => {
  window.sessionStorage.setItem('rpg-jovem-cristao:traveler-selection:v1', 'male');
  vi.clearAllMocks(); mocks.journey.current = { status: 'empty' }; mocks.auth.current = { status: 'signedOut', session: null, user: null, isAuthenticated: false };
  mocks.registerTraveler.mockResolvedValue(null);
});
afterEach(cleanup);

describe('RPG2-006 traveler customization', () => {
  test('maps all official V3 gender, face, and hair ids to matching full portraits and thumbnails', () => {
    for (const gender of ['male', 'female'] as const) {
      for (const face of [1, 2, 3] as const) {
        for (const hair of [1, 2, 3] as const) {
          const stem = `${gender}_face${face}_hair${hair}.png`;
          expect(travelerCustomizationV3PortraitFor(gender, face, hair).src).toBe(`/assets/journey/rpg2-006-v3/full/${gender}/${stem}`);
          expect(travelerCustomizationThumbnailFor(gender, face, hair)).toBe(`/assets/journey/rpg2-006-v3/thumbnails/${gender}/${stem}`);
        }
      }
    }
  });

  test('existing traveler returns to the game without showing creation', async () => {
    mocks.auth.current = signedIn; mocks.journey.current = { status: 'ready', traveler: { name: 'Existing' } };
    render(<CreateScreen />);
    expect(screen.getByRole('status')).toHaveTextContent('Abrindo sua Jornada');
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/journey'));
    expect(screen.queryByLabelText('Nome do Viajante')).not.toBeInTheDocument();
    expect(mocks.registerTraveler).not.toHaveBeenCalled();
  });

  test.each(['male', 'female'] as const)('creates a %s traveler and persists gender, face, and hair', async gender => {
    window.sessionStorage.setItem('rpg-jovem-cristao:traveler-selection:v1', gender); mocks.auth.current = signedIn;
    render(<CreateScreen selectedGender={gender} />);
    for (const label of gender === 'male'
      ? ['Original', 'Penteado lateral', 'Ondulado volumoso']
      : ['Longo e ondulado', 'Meio-preso', 'Trança lateral']) expect(screen.getByText(label)).toBeVisible();
    fireEvent.change(screen.getByLabelText('Nome do Viajante'), { target: { value: 'Elias' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Jornada' }));
    await waitFor(() => expect(mocks.registerTraveler).toHaveBeenCalledWith(
      'Elias', { hair: 'curto', outfit: gender === 'male' ? 'musgo' : 'azul', skin: 'medio' }, gender, userId, { face: 1, hair: 1 },
    ));
  });

  test('updates the real preview on face and hair choice and persists the exact choices', async () => {
    mocks.auth.current = signedIn; render(<CreateScreen selectedGender="male" />);
    fireEvent.click(screen.getByRole('button', { name: 'Rosto 3' })); fireEvent.click(screen.getByRole('button', { name: /Cabelo 2/ }));
    const preview = screen.getByRole('img', { name: /viajante masculino/i });
    expect(preview).toHaveAttribute('data-face', '3'); expect(preview).toHaveAttribute('data-hair', '2');
    expect(travelerCustomizationPortraitFor('male', 3, 2)).toMatchObject({
      src: '/assets/journey/rpg2-006-v2/assets/male/face-3_hair-2.png', width: 512, height: 768,
    });
    expect(travelerCustomizationPortraitFor('female', 2, 1).src).toBe('/assets/journey/rpg2-006-v2/assets/female/face-2_hair-1.png');
    expect(travelerCustomizationPortraitFor('female', 2, 2)).toMatchObject({
      src: '/assets/journey/rpg2-006/female/face-2_hair-2.png', width: 256, height: 384,
    });
    expect(travelerCustomizationV3PortraitFor('male', 3, 3)).toMatchObject({
      src: '/assets/journey/rpg2-006-v3/full/male/male_face3_hair3.png', width: 512, height: 768,
    });
    expect(travelerCustomizationV3PortraitFor('male', 3, 3).visualScale).toBeGreaterThan(1);
    expect(travelerCustomizationThumbnailFor('male', 3, 2)).toBe('/assets/journey/rpg2-006-v3/thumbnails/male/male_face3_hair2.png');
    expect(Array.from(document.querySelectorAll<HTMLElement>('[data-src]')).some(image => image.dataset.src === travelerCustomizationThumbnailFor('male', 3, 2))).toBe(true);
    fireEvent.change(screen.getByLabelText('Nome do Viajante'), { target: { value: 'Elias' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Jornada' }));
    await waitFor(() => expect(mocks.registerTraveler).toHaveBeenCalledWith(
      'Elias', { hair: 'longo', outfit: 'musgo', skin: 'medio' }, 'male', userId, { face: 3, hair: 2 },
    ));
  });
});
