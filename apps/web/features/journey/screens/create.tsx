'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@rpg/ui';
import {
  DEFAULT_APPEARANCE,
  PROTOTYPE_BASE_STATS,
  validateName,
  type Appearance,
} from '../domain/traveler';
import { registerTraveler, useJourney } from '../state/use-journey';
import { JOURNEY_ROUTES as routes } from '../data/campaign';
import { ReleaseShell as Shell } from '../../release-ebd/shell';
import { ResponsivePanel } from '../components/responsive-panel';
import { OfficialTravelerPortrait } from '../components/official-traveler-portrait';
import styles from '../journey.module.css';
import { useAuth } from '../../../lib/supabase/auth-context';
import { profileDisplayName } from '../../../lib/supabase/auth';
import { entryReturn } from '../../../lib/supabase/auth-return';
import releaseStyles from '../../release-ebd/release.module.css';
import {
  isTravelerIdentity,
  SELECTED_TRAVELER_SESSION_KEY,
  type TravelerIdentity,
} from '../data/traveler-visuals';

const identityAppearance: Record<TravelerIdentity, Appearance> = {
  male: { hair: 'curto', outfit: 'musgo', skin: 'medio' },
  female: { hair: 'longo', outfit: 'azul', skin: 'escuro' },
};

const options = {
  hair: [
    { value: 'curto', label: 'Curto' },
    { value: 'longo', label: 'Longo' },
    { value: 'cacheado', label: 'Cacheado' },
  ],
  outfit: [
    { value: 'musgo', label: 'Musgo' },
    { value: 'ocre', label: 'Ocre' },
    { value: 'azul', label: 'Azul' },
  ],
  skin: [
    { value: 'claro', label: 'Claro' },
    { value: 'medio', label: 'Médio' },
    { value: 'escuro', label: 'Escuro' },
  ],
} as const;
const labels = { hair: 'Cabelo', outfit: 'Roupa', skin: 'Tom de pele' };
export function CreateScreen({ selectedGender = null }: { selectedGender?: TravelerIdentity | null }) {
  const [name, setName] = useState('');
  const [appearance, setAppearance] = useState<Appearance>(() => ({
    ...(selectedGender ? identityAppearance[selectedGender] : DEFAULT_APPEARANCE),
  }));
  const bodyType = selectedGender ?? 'male';
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const state = useJourney();
  const auth = useAuth();
  const router = useRouter();
  const authLoading = auth.status === 'loading';
  const canCreateTraveler = auth.status === 'signedIn';
  const suggestedName =
    auth.status === 'signedIn'
      ? (profileDisplayName(auth.user)?.slice(0, 24) ?? 'Viajante')
      : '';
  const heroName =
    name ||
    (suggestedName && !validateName(suggestedName)
      ? suggestedName
      : 'Viajante');

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    console.info('[CREATE SCREEN AUTH]', {
      authLoading,
      status: auth.status,
      sessionPresent: Boolean(auth.session),
      userPresent: Boolean(auth.user),
      isAuthenticated: auth.isAuthenticated,
    });
  }, [auth, authLoading]);

  useEffect(() => {
    if (auth.status !== 'signedIn') return;
    if (state.status === 'ready') {
      if (!selectedGender) router.replace(entryReturn(routes.map));
      return;
    }
    const stored = window.sessionStorage.getItem(SELECTED_TRAVELER_SESSION_KEY);
    if (!selectedGender || !isTravelerIdentity(stored) || stored !== selectedGender) {
      const next = entryReturn('');
      router.replace(
        next
          ? `${routes.selectTraveler}?next=${encodeURIComponent(next)}`
          : routes.selectTraveler,
      );
    }
  }, [auth.status, router, selectedGender, state.status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      isSubmitting ||
      !canCreateTraveler ||
      state.status === 'loading' ||
      !selectedGender ||
      window.sessionStorage.getItem(SELECTED_TRAVELER_SESSION_KEY) !== selectedGender
    )
      return;
    const selectedName = name;
    const invalid = validateName(selectedName);
    setNameError(invalid);
    if (invalid) {
      event.currentTarget.querySelector('input')?.focus();
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const failure = await registerTraveler(
        selectedName,
        appearance,
        bodyType,
        auth.status === 'signedIn' ? auth.user.id : undefined,
      );
      setError(failure);
      if (!failure) {
        window.sessionStorage.removeItem(SELECTED_TRAVELER_SESSION_KEY);
        router.push(entryReturn(routes.map));
      }
    } finally {
      setIsSubmitting(false);
    }
  }
  return (
    <Shell back="/" backLabel="Voltar ao início">
      <section
        className={`${styles.createSection} ${releaseStyles.content}`}
        data-official-identity={selectedGender ?? undefined}
      >
        <div className={styles.sectionHeading}>
          <p className={styles.eyebrow}>ETAPA 2 · PERSONALIZAÇÃO</p>
          <h1>{selectedGender ? 'Personalize seu Viajante' : 'Sua jornada começa aqui'}</h1>
          <p>{selectedGender
            ? 'Dê um nome e ajuste sua aparência antes de iniciar sua jornada.'
            : 'Seu Viajante já está pronto? Continue sua Jornada Bíblica.'}</p>
        </div>
        {state.status === 'ready' && !selectedGender ? (
          <p className={styles.micro} role="status">Abrindo sua Jornada…</p>
        ) : selectedGender ? (
          <div className={styles.createGrid}>
            <aside className={styles.characterStage}>
              <span className={styles.eyebrow}>
                {state.status === 'ready'
                  ? 'OUTRO VIAJANTE'
                  : 'UM NOVO VIAJANTE'}
              </span>
              <div className={styles.avatarScene}>
                <span className={styles.avatarHalo} />
                <OfficialTravelerPortrait
                  identity={selectedGender}
                  className={styles.officialPortrait}
                  sizes="(max-width: 800px) 12rem, 17rem"
                />
                <span className={styles.pedestal} />
              </div>
              <h2>
                {auth.status === 'signedIn'
                  ? heroName
                  : name.trim() || 'Seu Viajante'}
              </h2>
              <p>
                Viajante <span>·</span> Nível 1
              </p>
              <ResponsivePanel title="Atributos iniciais">
                  <div className={styles.stats} aria-label="Atributos iniciais">
                    <div>
                      <strong>{PROTOTYPE_BASE_STATS.life}</strong>Vida
                    </div>
                    <div>
                      <strong>{PROTOTYPE_BASE_STATS.strength}</strong>Força
                    </div>
                    <div>
                      <strong>{PROTOTYPE_BASE_STATS.defense}</strong>Defesa
                    </div>
                    <div>
                      <strong>{PROTOTYPE_BASE_STATS.wisdom}</strong>Sabedoria
                    </div>
                  </div>
                  <p className={styles.statNote}>
                    Atributos de jogo. Sabedoria não mede espiritualidade.
                  </p>
              </ResponsivePanel>
            </aside>
            <form className={styles.createForm} onSubmit={submit} noValidate>
              <div
                id="hero-customization"
              >
                {state.status === 'corrupt' && (
                  <p role="alert" className={styles.notice}>
                    O registro local não pôde ser recuperado. Criar um novo
                    Viajante substituirá esse registro inválido.
                  </p>
                )}
                {state.status === 'unavailable' && (
                  <p role="alert" className={styles.notice}>
                    Armazenamento indisponível. Permita que este site salve
                    dados neste navegador para continuar.
                  </p>
                )}
                <label className={styles.fieldLabel} htmlFor="traveler-name">
                  Nome do Viajante
                </label>
                <input
                  id="traveler-name"
                  name="traveler-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setNameError(null);
                  }}
                  maxLength={24}
                  autoComplete="off"
                  placeholder="Como você será chamado?"
                  required
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={
                    nameError ? 'name-hint name-error' : 'name-hint'
                  }
                />
                <p id="name-hint" className={styles.hint}>
                  De 2 a 24 caracteres. Escolha um apelido, não precisa ser seu
                  nome real.
                </p>
                {nameError && (
                  <p id="name-error" role="alert" className={styles.error}>
                    {nameError}
                  </p>
                )}
                <div className={styles.formDivider}>
                  <span>DEIXE A SUA MARCA</span>
                  <span>01 — APARÊNCIA</span>
                </div>
                {(Object.keys(options) as (keyof Appearance)[]).map((key) => (
                  <fieldset className={styles.options} key={key}>
                    <legend>{labels[key]}</legend>
                    <div>
                      {options[key].map((option) => (
                        <label key={option.value} className={styles.option}>
                          <input
                            type="radio"
                            name={key}
                            value={option.value}
                            checked={appearance[key] === option.value}
                            onChange={() =>
                              setAppearance((current) => ({
                                ...current,
                                [key]: option.value,
                              }))
                            }
                          />
                          <span>
                            {key !== 'hair' && (
                              <i
                                className={styles[option.value]}
                                aria-hidden="true"
                              />
                            )}
                            {option.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <p className={styles.hint}>
                  Seu estilo é só seu. Todos começam com os mesmos atributos.
                </p>
              </div>
              {error && (
                <p role="alert" className={styles.error}>
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className={styles.primary}
                disabled={
                  isSubmitting ||
                  !canCreateTraveler ||
                  !selectedGender ||
                  state.status === 'loading' ||
                  state.status === 'unavailable'
                }
              >
                {isSubmitting
                  ? 'Salvando seu herói…'
                  : auth.status === 'signedIn'
                    ? 'Começar aventura'
                    : 'Criar Viajante'}{' '}
                {!isSubmitting && <span aria-hidden="true">→</span>}
              </Button>
              <p className={styles.micro}>
                {auth.status === 'signedIn'
                  ? 'Seu herói será salvo na sua conta.'
                  : auth.status === 'loading'
                    ? 'Verificando sessão…'
                    : 'Entre em sua conta para criar e salvar seu herói.'}
              </p>
            </form>
          </div>
        ) : (
          <p className={styles.micro} role="status">Carregando sua escolha de Viajante…</p>
        )}
      </section>
    </Shell>
  );
}
