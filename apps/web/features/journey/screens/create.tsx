'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { validateName, type Appearance } from '../domain/traveler';
import { registerTraveler, useJourney } from '../state/use-journey';
import { JOURNEY_ROUTES as routes } from '../data/campaign';
import { OfficialTravelerPortrait } from '../components/official-traveler-portrait';
import { useAuth } from '../../../lib/supabase/auth-context';
import { profileDisplayName } from '../../../lib/supabase/auth';
import { entryReturn } from '../../../lib/supabase/auth-return';
import {
  isTravelerIdentity,
  SELECTED_TRAVELER_SESSION_KEY,
  travelerCustomizationThumbnailFor,
  type TravelerFace,
  type TravelerHair,
  type TravelerIdentity,
} from '../data/traveler-visuals';
import styles from './traveler-customization.module.css';

const hairAppearance = ['curto', 'longo', 'cacheado'] as const;
const art = '/assets/journey/home-entry';
const hairLabels: Record<TravelerIdentity, readonly [string, string, string]> = {
  male: ['Original', 'Penteado lateral', 'Ondulado volumoso'],
  female: ['Longo e ondulado', 'Meio-preso', 'Trança lateral'],
};

export function CreateScreen({ selectedGender = null }: { selectedGender?: TravelerIdentity | null }) {
  const [name, setName] = useState('');
  const [face, setFace] = useState<TravelerFace>(1);
  const [hair, setHair] = useState<TravelerHair>(1);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const state = useJourney();
  const auth = useAuth();
  const router = useRouter();
  const canCreateTraveler = auth.status === 'signedIn';
  const suggestedName = canCreateTraveler ? (profileDisplayName(auth.user)?.slice(0, 24) ?? '') : '';

  useEffect(() => {
    if (auth.status !== 'signedIn') return;
    if (state.status === 'ready') {
      if (!selectedGender) router.replace(entryReturn(routes.map));
      return;
    }
    const stored = window.sessionStorage.getItem(SELECTED_TRAVELER_SESSION_KEY);
    if (!selectedGender || !isTravelerIdentity(stored) || stored !== selectedGender) {
      const next = entryReturn('');
      router.replace(next ? `${routes.selectTraveler}?next=${encodeURIComponent(next)}` : routes.selectTraveler);
    }
  }, [auth.status, router, selectedGender, state.status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !canCreateTraveler || state.status === 'loading' || !selectedGender ||
      window.sessionStorage.getItem(SELECTED_TRAVELER_SESSION_KEY) !== selectedGender) return;
    const invalid = validateName(name);
    setNameError(invalid);
    if (invalid) { event.currentTarget.querySelector('input')?.focus(); return; }
    setIsSubmitting(true);
    setError(null);
    const appearance: Appearance = {
      hair: hairAppearance[hair - 1],
      outfit: selectedGender === 'male' ? 'musgo' : 'azul',
      skin: 'medio',
    };
    try {
      const failure = await registerTraveler(name, appearance, selectedGender,
        auth.status === 'signedIn' ? auth.user.id : undefined, { face, hair });
      setError(failure);
      if (!failure) {
        window.sessionStorage.removeItem(SELECTED_TRAVELER_SESSION_KEY);
        router.push(entryReturn(routes.map));
      }
    } finally { setIsSubmitting(false); }
  }

  const travelerName = name.trim() || (suggestedName && !validateName(suggestedName) ? suggestedName : 'Seu Viajante');
  const savingDisabled = isSubmitting || !canCreateTraveler || !selectedGender || state.status === 'loading' || state.status === 'unavailable';

  return <main className={styles.page} data-official-identity={selectedGender ?? undefined}>
    <div className={styles.scenery} aria-hidden="true"><Image src={`${art}/cenario.png`} alt="" fill priority sizes="100vw" /></div>
    <header className={styles.topbar}>
      <Link className={styles.back} href="/journey/select">← Voltar</Link>
      <Image className={styles.logo} src={`${art}/logotipo.png`} alt="RPG Jovem Cristão" width={1536} height={1024} priority />
      <span className={styles.step}>ETAPA 2 · PERSONALIZAÇÃO</span>
    </header>
    <section className={styles.content}>
      <header className={styles.heading}><span>JORNADA BÍBLICA</span><h1>Personalize seu Viajante</h1><p>Dê um nome e escolha seu rosto e cabelo para iniciar a jornada.</p></header>
      {state.status === 'ready' && !selectedGender ? <p className={styles.status} role="status">Abrindo sua Jornada…</p> : selectedGender ? <div className={styles.layout}>
        <section className={styles.stage} aria-label="Prévia do viajante">
          <div className={styles.portrait}><span className={styles.glow} aria-hidden="true"/><OfficialTravelerPortrait identity={selectedGender} face={face} hair={hair} customization className={styles.fullBody} sizes="(max-width: 800px) 70vw, 34vw" alt={`${travelerName}, viajante ${selectedGender === 'male' ? 'masculino' : 'feminino'}`} /></div>
          <h2>{travelerName}</h2><p>Viajante · Nível 1</p>
        </section>
        <form className={styles.panel} onSubmit={submit} noValidate>
          {state.status === 'corrupt' && <p role="alert" className={styles.alert}>O registro local não pôde ser recuperado.</p>}
          {state.status === 'unavailable' && <p role="alert" className={styles.alert}>Armazenamento indisponível neste navegador.</p>}
          <label className={styles.label} htmlFor="traveler-name">Nome do Viajante</label>
          <input className={styles.nameInput} id="traveler-name" name="traveler-name" value={name} onChange={e => { setName(e.target.value); setNameError(null); }} maxLength={24} autoComplete="off" placeholder="Como você será chamado?" required aria-invalid={Boolean(nameError)} aria-describedby={nameError ? 'name-error' : 'name-hint'} />
          <p className={styles.hint} id="name-hint">De 2 a 24 caracteres. Escolha um apelido.</p>
          {nameError && <p id="name-error" role="alert" className={styles.alert}>{nameError}</p>}
          <fieldset className={styles.choices}><legend>ROSTO</legend><div className={styles.options}>{([1, 2, 3] as TravelerFace[]).map(option => <button key={option} type="button" className={`${styles.option} ${face === option ? styles.selected : ''}`} aria-pressed={face === option} aria-label={`Rosto ${option}`} onClick={() => setFace(option)}><span className={styles.thumb}><Image src={travelerCustomizationThumbnailFor(selectedGender, option, hair)} alt="" width={160} height={160} sizes="5rem" className={styles.thumbImage} /></span><span>Rosto {option}{face === option && <b aria-hidden="true"> ✓</b>}</span></button>)}</div></fieldset>
          <fieldset className={styles.choices}><legend>CABELO</legend><div className={styles.options}>{([1, 2, 3] as TravelerHair[]).map(option => { const label = hairLabels[selectedGender][option - 1]; return <button key={option} type="button" className={`${styles.option} ${hair === option ? styles.selected : ''}`} aria-pressed={hair === option} aria-label={`Cabelo ${option} — ${label}`} onClick={() => setHair(option)}><span className={styles.thumb}><Image src={travelerCustomizationThumbnailFor(selectedGender, face, option)} alt="" width={160} height={160} sizes="5rem" className={styles.thumbImage} /></span><span>{label}{hair === option && <b aria-hidden="true"> ✓</b>}</span></button>; })}</div></fieldset>
          {error && <p role="alert" className={styles.alert}>{error}</p>}
          <button className={styles.start} type="submit" disabled={savingDisabled}>{isSubmitting ? 'Salvando…' : 'Iniciar Jornada'} <span aria-hidden="true">→</span></button>
          <p className={styles.account}>{canCreateTraveler ? 'Seu viajante será salvo na sua conta.' : auth.status === 'loading' ? 'Verificando sessão…' : 'Entre em sua conta para criar e salvar seu viajante.'}</p>
        </form>
      </div> : <p className={styles.status} role="status">Carregando sua escolha de Viajante…</p>}
    </section>
  </main>;
}
