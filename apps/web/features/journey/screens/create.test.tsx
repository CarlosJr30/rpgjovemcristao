// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  auth: {
    current: {
      status: 'signedOut',
      session: null,
      user: null,
      isAuthenticated: false,
      continueLocally: vi.fn(),
    } as Record<string, unknown>,
  },
  journey: { current: { status: 'empty' } as Record<string, unknown> },
  registerTraveler: vi.fn(),
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.push }),
  usePathname: () => '/journey/create',
}));
vi.mock('next/link', () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));
vi.mock('@rpg/ui', () => ({
  Button: (props: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props} />
  ),
}));
vi.mock('../components/official-traveler-portrait', () => ({
  OfficialTravelerPortrait: ({ identity }: { identity: string }) => (
    <div role="img" aria-label="Official traveler" data-identity={identity} />
  ),
}));
vi.mock('../components/shell', () => ({
  Shell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('../state/use-journey', () => ({
  useJourney: () => mocks.journey.current,
  registerTraveler: mocks.registerTraveler,
}));
vi.mock('../../../lib/supabase/auth-context', () => ({
  useAuth: () => mocks.auth.current,
}));

import { CreateScreen } from './create';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const signedIn = {
  status: 'signedIn',
  session: { user: { id: userId } },
  user: { id: userId },
  isAuthenticated: true,
  continueLocally: vi.fn(),
};

beforeEach(() => {
  window.sessionStorage.setItem('rpg-jovem-cristao:traveler-selection:v1', 'male');
  vi.clearAllMocks();
  mocks.journey.current = { status: 'empty' };
  mocks.auth.current = {
    status: 'signedOut',
    session: null,
    user: null,
    isAuthenticated: false,
    continueLocally: vi.fn(),
  };
  mocks.registerTraveler.mockResolvedValue(null);
});

afterEach(cleanup);

describe('CreateScreen auth guard', () => {
  test('uses the official female portrait and saves the chosen identity', async () => {
    window.sessionStorage.setItem('rpg-jovem-cristao:traveler-selection:v1', 'female');
    mocks.auth.current = {
      ...signedIn,
      user: { id: userId, user_metadata: { display_name: 'Ana' } },
    };
    render(<CreateScreen selectedGender='female' />);
    expect(screen.getByLabelText('Nome do Viajante')).toBeVisible();
    expect(screen.getByRole('img', { name: 'Official traveler' })).toHaveAttribute(
      'data-identity',
      'female',
    );
    expect(screen.queryByText('Viajante do Jardim')).not.toBeInTheDocument();
    expect(screen.queryByText('Viajante do Caminho')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Nome do Viajante'), {
      target: { value: 'Ana' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Começar aventura/ }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/journey'));
    expect(mocks.registerTraveler).toHaveBeenCalledWith(
      'Ana',
      { hair: 'longo', outfit: 'azul', skin: 'escuro' },
      'female',
      userId,
    );
  });

  test('keeps the hero form open if the online save fails', async () => {
    mocks.auth.current = signedIn;
    mocks.registerTraveler.mockResolvedValue(
      'Não conseguimos salvar seu herói.',
    );
    render(<CreateScreen selectedGender="male" />);
    fireEvent.change(screen.getByLabelText('Nome do Viajante'), {
      target: { value: 'João' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Começar aventura/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não conseguimos salvar',
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });
  test('existing traveler returns to the game without seeing creation', async () => {
    mocks.auth.current = signedIn;
    mocks.journey.current = {
      status: 'ready',
      traveler: { name: 'TesteBancoreal' },
    };

    render(<CreateScreen />);

    expect(screen.getByRole('status')).toHaveTextContent('Abrindo sua Jornada');
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/journey'));
    expect(screen.queryByLabelText('Nome do Viajante')).not.toBeInTheDocument();
    expect(mocks.registerTraveler).not.toHaveBeenCalled();
  });

  test('shows session verification instead of a false login error while auth loads', () => {
    mocks.auth.current = {
      ...mocks.auth.current,
      status: 'loading',
    };

    render(<CreateScreen selectedGender='male' />);

    expect(screen.getByText('Verificando sessão…')).toBeVisible();
    expect(
      screen.queryByText(/Entre em uma conta ou escolha explicitamente/),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Criar Viajante/ }),
    ).toBeDisabled();
  });

  test('authenticated user with no travelers can create online', async () => {
    mocks.auth.current = signedIn;
    render(<CreateScreen selectedGender='male' />);

    const button = screen.getByRole('button', { name: /Começar aventura/ });
    expect(button).toBeEnabled();
    expect(screen.getByText(/salvo na sua conta/)).toBeVisible();
    fireEvent.change(screen.getByLabelText('Nome do Viajante'), {
      target: { value: 'TesteSupabaseFinal' },
    });
    fireEvent.click(button);

    await waitFor(() =>
      expect(mocks.registerTraveler).toHaveBeenCalledWith(
        'TesteSupabaseFinal',
        expect.any(Object),
        'male',
        userId,
      ),
    );
  });

  test('a stale local-only auth value cannot create a traveler', async () => {
    mocks.auth.current = {
      status: 'local',
      session: null,
      user: null,
      isAuthenticated: false,
      continueLocally: vi.fn(),
    };
    render(<CreateScreen selectedGender='male' />);

    const button = screen.getByRole('button', { name: /Criar Viajante/ });
    expect(button).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Nome do Viajante'), {
      target: { value: 'Viajante Local' },
    });
    fireEvent.click(button);

    expect(mocks.registerTraveler).not.toHaveBeenCalled();
  });

  test('signed-out user without local-only choice remains blocked', () => {
    render(<CreateScreen selectedGender='male' />);

    expect(
      screen.getByRole('button', { name: /Criar Viajante/ }),
    ).toBeDisabled();
    expect(
      screen.getByText(/Entre em sua conta para criar e salvar/),
    ).toBeVisible();
  });
});
