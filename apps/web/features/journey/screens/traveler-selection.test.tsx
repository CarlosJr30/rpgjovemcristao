// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

import { TravelerSelectionScreen } from './traveler-selection';
import { SELECTED_TRAVELER_SESSION_KEY } from '../data/traveler-visuals';

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.clearAllMocks();
});

describe('TravelerSelectionScreen', () => {
  test('requires an explicit choice and carries the male identity into customization', () => {
    render(<TravelerSelectionScreen />);
    const continueButton = screen.getByRole('button', { name: /Continuar/ });
    expect(continueButton).toBeDisabled();
    fireEvent.click(screen.getByLabelText(/Viajante Masculino/));
    expect(continueButton).toBeEnabled();
    expect(window.sessionStorage.getItem(SELECTED_TRAVELER_SESSION_KEY)).toBe('male');
    fireEvent.click(continueButton);
    expect(mocks.push).toHaveBeenCalledWith('/journey/create?gender=male');
  });

  test('supports keyboard choice and persists the female identity', () => {
    render(<TravelerSelectionScreen />);
    const female = screen.getByLabelText(/Viajante Feminino/);
    female.focus();
    fireEvent.keyDown(female, { key: ' ' });
    fireEvent.click(female);
    expect(female).toBeChecked();
    expect(window.sessionStorage.getItem(SELECTED_TRAVELER_SESSION_KEY)).toBe('female');
    expect(screen.getByRole('button', { name: /Continuar/ })).toBeEnabled();
  });
});
