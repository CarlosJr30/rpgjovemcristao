'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import authStyles from '../../auth/registration-screen.module.css';
import { entryReturn } from '../../../lib/supabase/auth-return';
import { JOURNEY_ROUTES as routes } from '../data/campaign';
import {
  isTravelerIdentity,
  SELECTED_TRAVELER_SESSION_KEY,
  travelerVisualFor,
  type TravelerIdentity,
} from '../data/traveler-visuals';
import { OfficialTravelerPortrait } from '../components/official-traveler-portrait';
import styles from './traveler-selection.module.css';

const travelers: readonly TravelerIdentity[] = ['male', 'female'];
const selectionListeners = new Set<() => void>();

function subscribeToSelection(listener: () => void) {
  selectionListeners.add(listener);
  return () => selectionListeners.delete(listener);
}

function getSelectionSnapshot(): TravelerIdentity | null {
  if (typeof window === 'undefined') return null;
  const stored = window.sessionStorage.getItem(SELECTED_TRAVELER_SESSION_KEY);
  return isTravelerIdentity(stored) ? stored : null;
}

function getServerSelectionSnapshot(): null {
  return null;
}

function saveSelection(identity: TravelerIdentity) {
  window.sessionStorage.setItem(SELECTED_TRAVELER_SESSION_KEY, identity);
  selectionListeners.forEach((listener) => listener());
}

export function TravelerSelectionScreen() {
  const router = useRouter();
  const selected = useSyncExternalStore(
    subscribeToSelection,
    getSelectionSnapshot,
    getServerSelectionSnapshot,
  );

  function select(identity: TravelerIdentity) {
    saveSelection(identity);
  }

  function continueToCustomization() {
    if (!selected) return;
    const next = entryReturn('');
    const query = new URLSearchParams({ gender: selected });
    if (next) query.set('next', next);
    router.push(`${routes.create}?${query.toString()}`);
  }

  return (
    <main className={styles.page}>
      <div className={authStyles.scenery} aria-hidden="true">
        <Image
          src="/assets/journey/home-entry/cenario.png"
          alt=""
          fill
          priority
          sizes="100vw"
        />
      </div>
      <Link className={styles.backLink} href="/">
        <span aria-hidden="true">←</span> Voltar
      </Link>
      <Link className={styles.logo} href="/" aria-label="RPG Jovem Cristão">
        <Image
          src="/assets/journey/home-entry/logotipo.png"
          alt=""
          width={1536}
          height={1024}
          priority
          sizes="(max-width: 700px) 42vw, 14rem"
        />
      </Link>

      <section className={styles.content} aria-labelledby="traveler-title">
        <header className={styles.heading}>
          <p className={styles.step}>ETAPA 1 · SUA JORNADA</p>
          <h1 id="traveler-title">Escolha seu Viajante</h1>
          <p>Defina quem iniciará sua Jornada Bíblica.</p>
        </header>

        <fieldset className={styles.choices}>
          <legend className={styles.visuallyHidden}>
            Escolha um Viajante masculino ou feminino
          </legend>
          {travelers.map((identity) => {
            const visual = travelerVisualFor(identity);
            const isSelected = selected === identity;
            return (
              <label className={styles.choice} key={identity}>
                <input
                  className={styles.radio}
                  type="radio"
                  name="traveler-identity"
                  value={identity}
                  checked={isSelected}
                  onChange={() => select(identity)}
                />
                <span
                  className={`${styles.card} ${isSelected ? styles.selected : ''}`}
                  data-selected={isSelected}
                >
                  <span className={styles.portraitStage}>
                    <OfficialTravelerPortrait
                      identity={identity}
                      className={styles.portrait}
                      sizes="(max-width: 480px) 42vw, (max-width: 900px) 34vw, 23rem"
                    />
                  </span>
                  <span className={styles.choiceName}>Viajante {visual.label}</span>
                  <span className={styles.cape}>{visual.cape}</span>
                  <span className={styles.selectedText}>
                    <span className={styles.indicator} aria-hidden="true">
                      {isSelected ? '✓' : '+'}
                    </span>
                    {isSelected ? 'Selecionado' : 'Selecionar'}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <footer className={styles.actions}>
          <p className={styles.selectionHint} aria-live="polite">
            {selected
              ? `Viajante ${travelerVisualFor(selected).label} selecionado.`
              : 'Escolha um Viajante para continuar.'}
          </p>
          <button
            className={styles.continue}
            type="button"
            disabled={!selected}
            onClick={continueToCustomization}
          >
            Continuar <span aria-hidden="true">→</span>
          </button>
        </footer>
      </section>
    </main>
  );
}
