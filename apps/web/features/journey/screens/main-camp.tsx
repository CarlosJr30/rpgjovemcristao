'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { Traveler } from '../domain/traveler';
import { TRAVELER_CURRENCY_NAME } from '../data/progression';
import { OfficialTravelerPortrait } from '../components/official-traveler-portrait';
import type { TravelerFace, TravelerHair } from '../data/traveler-visuals';
import css from './main-camp.module.css';

type Hotspot = {
  id: string;
  label: string;
  href: string;
  icon: string;
  desktop?: readonly [number, number];
  mobile?: readonly [number, number];
};

const hotspots: readonly Hotspot[] = [
  { id: 'missions', label: 'Missões', href: '/journey/phases/o-jardim-e-a-escolha', icon: 'missions', desktop: [13, 48], mobile: [78, 47] },
  { id: 'guild', label: 'Guilda', href: '/journey/guild', icon: 'guild', desktop: [29, 30], mobile: [24, 36] },
  { id: 'shop', label: 'Suprimentos', href: '/journey/shop', icon: 'shop', desktop: [46, 48], mobile: [45, 35] },
  { id: 'arena', label: 'Arena', href: '/journey/arena', icon: 'arena', desktop: [92, 45], mobile: [78, 25] },
  { id: 'journey', label: 'Mapa bíblico', href: '/journey/worlds', icon: 'journey', desktop: [72, 48], mobile: [24, 54] },
  { id: 'backpack', label: 'Mochila', href: '/journey/backpack', icon: 'backpack', mobile: [78, 75] },
];

function CampHotspot({ item }: { item: Hotspot }) {
  const pos = {
    '--hotspot-x': `${item.desktop?.[0] ?? 50}%`,
    '--hotspot-y': `${item.desktop?.[1] ?? 50}%`,
    '--hotspot-mobile-x': `${item.mobile?.[0] ?? item.desktop?.[0] ?? 50}%`,
    '--hotspot-mobile-y': `${item.mobile?.[1] ?? item.desktop?.[1] ?? 50}%`,
  } as CSSProperties;
  return (
    <Link
      className={css.hotspot}
      data-hotspot={item.id}
      href={item.href}
      prefetch={item.id === 'shop' ? false : undefined}
      style={pos}
    >
      <Image src={`/assets/journey/rpg2-007b/ui/${item.icon}.svg`} alt="" width={26} height={26} aria-hidden="true" />
      <span>{item.label}</span>
    </Link>
  );
}

export function MainCamp({ traveler }: { traveler: Traveler }) {
  const gender = traveler.avatar.gender === 'female' ? 'female' : 'male';
  const face = ([1, 2, 3].includes(traveler.avatar.face) ? traveler.avatar.face : 1) as TravelerFace;
  const hair = ([1, 2, 3].includes(traveler.avatar.hair) ? traveler.avatar.hair : 1) as TravelerHair;

  return (
    <main className={css.camp} aria-label="Acampamento Principal" data-camp="rpg2-007c">
      <div className={css.scene} aria-hidden="true">
        <Image className={css.desktopScene} src="/assets/journey/rpg2-007b/scenes/camp-desktop.png" alt="" fill priority sizes="100vw" />
        <Image className={css.mobileScene} src="/assets/journey/rpg2-007b/scenes/camp-mobile.png" alt="" fill priority sizes="(orientation: portrait) 56.28svh, 100vw" />
        <span className={css.fireGlow} />
        <span className={`${css.spark} ${css.sparkOne}`} />
        <span className={`${css.spark} ${css.sparkTwo}`} />
        <span className={`${css.spark} ${css.sparkThree}`} />
      </div>

      <section className={css.sceneCanvas} aria-label="Pontos do Acampamento">
        <nav className={css.hotspots} aria-label="Locais do acampamento">
          {hotspots.map((item) => <CampHotspot key={item.id} item={item} />)}
        </nav>
        <figure className={css.traveler} data-traveler-gender={gender}>
          <OfficialTravelerPortrait
            identity={gender}
            face={face}
            hair={hair}
            customization
            className={css.travelerImage}
            sizes="(max-width: 700px) 31vw, 20vw"
            alt={`${traveler.name}, viajante ${gender === 'female' ? 'feminina' : 'masculino'}`}
          />
        </figure>
      </section>

      <header className={css.hud} aria-label="Status do Viajante">
        <Link href="/journey/hero" className={css.identity} aria-label={`Abrir perfil e equipamentos de ${traveler.name}`}>
          <span className={css.identityMark} aria-hidden="true">✦</span>
          <span className={css.identityText}><strong>{traveler.name}</strong><small>Viajante · Nível {traveler.level}</small></span>
        </Link>
        <div className={css.stats}>
          <span><small>XP</small><strong>{traveler.xp.toLocaleString('pt-BR')}</strong></span>
          <span><small>MOEDAS</small><strong>{traveler.coins.toLocaleString('pt-BR')} <i>{TRAVELER_CURRENCY_NAME}</i></strong></span>
        </div>
      </header>

      <nav className={css.quickActions} aria-label="Acesso do Viajante">
        <Link href="/journey/hero">Viajante</Link>
        <Link href="/journey/backpack">Mochila</Link>
      </nav>
    </main>
  );
}
