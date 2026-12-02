'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import type { Traveler } from '../domain/traveler';
import {
  MAX_LEVEL,
  TRAVELER_CURRENCY_NAME,
  xpForLevel,
} from '../data/progression';
import { OfficialTravelerPortrait } from '../components/official-traveler-portrait';
import {
  travelerCustomizationThumbnailFor,
  type TravelerFace,
  type TravelerHair,
} from '../data/traveler-visuals';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/supabase/auth-context';
import { signOutAccount } from '../state/use-journey';
import { AudioSettings } from '../components/audio-settings';
import { gameAudio } from '../audio/audio-manager';
import { useGameAudio } from '../hooks/use-game-audio';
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
  {
    id: 'missions',
    label: 'Missões',
    href: '/journey/phases/o-jardim-e-a-escolha',
    icon: 'missions',
    desktop: [18, 48],
    mobile: [78, 47],
  },
  {
    id: 'guild',
    label: 'Guilda',
    href: '/journey/guild',
    icon: 'guild',
    desktop: [29, 30],
    mobile: [24, 36],
  },
  {
    id: 'shop',
    label: 'Suprimentos',
    href: '/journey/shop',
    icon: 'shop',
    desktop: [46, 48],
    mobile: [79, 55],
  },
  {
    id: 'arena',
    label: 'Arena',
    href: '/journey/arena',
    icon: 'arena',
    desktop: [92, 45],
    mobile: [78, 25],
  },
  {
    id: 'journey',
    label: 'Mapa bíblico',
    href: '/journey/worlds',
    icon: 'journey',
    desktop: [72, 48],
    mobile: [73, 40],
  },
  {
    id: 'backpack',
    label: 'Mochila',
    href: '/journey/backpack',
    icon: 'backpack',
    mobile: [78, 67],
  },
];

const menuItems = [
  ['Herói', '/journey/hero', 'hero.png'],
  ['Jornada', '/journey/worlds', 'journey.png'],
  ['Missões', '/journey/phases/o-jardim-e-a-escolha', 'missions.png'],
  ['Mochila', '/journey/backpack', 'backpack.png'],
  ['Coleção', '/journey/collection', 'collection.png'],
  ['Diário', '/journey/diary', 'diary.png'],
  ['Guilda', '/journey/guild', 'guild.png'],
  ['Arena', '/journey/arena', 'arena.png'],
  ['EBD', '/journey/guild/ebd', 'ebd.png'],
  ['Equipamentos', '/journey/equipment', 'equipment-locked.png'],
  ['Loja', '/journey/shop', 'shop-locked.png'],
] as const;

function CampHotspot({ item }: { item: Hotspot }) {
  const pos = {
    '--hotspot-x': `${item.desktop?.[0] ?? 50}%`,
    '--hotspot-y': `${item.desktop?.[1] ?? 50}%`,
    '--hotspot-mobile-x': `${item.mobile?.[0] ?? item.desktop?.[0] ?? 50}%`,
    '--hotspot-mobile-y': `${item.mobile?.[1] ?? item.desktop?.[1] ?? 50}%`,
  } as CSSProperties;
  return (
    <Link
      aria-label={item.label}
      className={css.hotspot}
      data-hotspot={item.id}
      href={item.href}
      prefetch={item.id === 'shop' ? false : undefined}
      style={pos}
    >
      {item.id === 'backpack' ? (
        <span className={css.backpackPlate}>
          <Image
            src="/assets/journey/rpg2-007b/ui/backpack.svg"
            alt=""
            width={20}
            height={20}
          />
          {item.label}
        </span>
      ) : (
        <Image
          src={`/assets/journey/rpg2-008b/hotspots/${item.id === 'shop' ? 'supplies' : item.id}.png`}
          alt=""
          fill
          sizes="120px"
        />
      )}
    </Link>
  );
}

export function MainCamp({ traveler }: { traveler: Traveler }) {
  const [menuOpen, setMenuOpen] = useState(true);
  const [audioOpen, setAudioOpen] = useState(false);
  const router = useRouter();
  const auth = useAuth();
  const menuToggle = useRef<HTMLButtonElement>(null);
  const audioPreferences = useGameAudio(
    '/journey',
    traveler.progress?.gardenStep,
  );
  const closeAudio = useCallback(() => setAudioOpen(false), []);
  useEffect(() => {
    if (!menuOpen || audioOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuToggle.current?.focus();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen, audioOpen]);
  const gender = traveler.avatar.gender === 'female' ? 'female' : 'male';
  const face = (
    [1, 2, 3].includes(traveler.avatar.face) ? traveler.avatar.face : 1
  ) as TravelerFace;
  const hair = (
    [1, 2, 3].includes(traveler.avatar.hair) ? traveler.avatar.hair : 1
  ) as TravelerHair;

  const levelStart = xpForLevel(traveler.level);
  const nextLevel =
    traveler.level < MAX_LEVEL ? xpForLevel(traveler.level + 1) : null;
  const xpSpan = nextLevel === null ? 1 : nextLevel - levelStart;
  const xpProgress =
    nextLevel === null
      ? 1
      : Math.min(xpSpan, Math.max(0, traveler.xp - levelStart));

  return (
    <main
      className={css.camp}
      aria-label="Acampamento Principal"
      data-camp="rpg2-007c"
      data-menu-open={menuOpen}
    >
      <div className={css.scene} aria-hidden="true">
        <Image
          className={css.desktopScene}
          src="/assets/journey/rpg2-007b/scenes/camp-desktop.png"
          alt=""
          fill
          priority
          sizes="100vw"
        />
        <Image
          className={css.mobileScene}
          src="/assets/journey/rpg2-007b/scenes/camp-mobile.png"
          alt=""
          fill
          priority
          sizes="(orientation: portrait) 56.28svh, 100vw"
        />
        <span className={css.fireGlow} />
        <span className={`${css.spark} ${css.sparkOne}`} />
        <span className={`${css.spark} ${css.sparkTwo}`} />
        <span className={`${css.spark} ${css.sparkThree}`} />
      </div>

      <aside
        id="camp-menu"
        className={css.menu}
        aria-label="Menu principal"
        hidden={!menuOpen}
      >
        <Image
          className={css.menuBanner}
          src="/assets/journey/rpg2-008b/menu/banner-desktop.png"
          alt=""
          width={532}
          height={1366}
        />
        <nav className={css.menuLinks} aria-label="Destinos">
          {menuItems.map(([label, href, asset]) => (
            <Link
              key={href}
              href={href}
              prefetch={
                href === '/journey/shop' || href === '/journey/equipment'
                  ? false
                  : undefined
              }
              aria-label={label}
            >
              <Image
                src={`/assets/journey/rpg2-008b/menu/${asset}`}
                alt=""
                fill
                sizes="(orientation: portrait) 30vw, 160px"
              />
            </Link>
          ))}
        </nav>
      </aside>
      <section className={css.sceneCanvas} aria-label="Pontos do Acampamento">
        <nav className={css.hotspots} aria-label="Locais do acampamento">
          {hotspots.map((item) => (
            <CampHotspot key={item.id} item={item} />
          ))}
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

      <header className={css.header} aria-label="Status do Viajante">
        <div className={css.hud}>
          <Link
            href="/journey/hero"
            className={css.identity}
            aria-label={`Abrir perfil e equipamentos de ${traveler.name}`}
          >
            <span className={css.portrait}>
              <Image
                src={travelerCustomizationThumbnailFor(gender, face, hair)}
                alt=""
                className={css.portraitImage}
                fill
                sizes="44px"
              />
            </span>
            <span className={css.identityText}>
              <strong>{traveler.name}</strong>
              <small>Nível {traveler.level}</small>
            </span>
          </Link>
          <div className={css.xp}>
            <span>
              XP {traveler.xp.toLocaleString('pt-BR')}
              {nextLevel === null
                ? ' · Nível máximo'
                : ` / ${nextLevel.toLocaleString('pt-BR')}`}
            </span>
            <progress
              aria-label="Progresso de XP no nível"
              max={xpSpan}
              value={xpProgress}
            />
          </div>
        </div>
        <Image
          className={css.logoBanner}
          src="/assets/journey/rpg2-008b/menu/logo-banner.png"
          alt="RPG Jovem Cristão"
          width={2172}
          height={724}
        />
        <div className={css.wallet} aria-label={TRAVELER_CURRENCY_NAME}>
          <span className={css.coin} aria-hidden="true">
            &#36;
          </span>
          <span>
            <small>Moedas</small>
            <strong>{traveler.coins.toLocaleString('pt-BR')}</strong>
          </span>
        </div>
      </header>

      <div
        className={css.controls}
        role="group"
        aria-label="Controles do acampamento"
      >
        <button type="button" aria-label="Voltar" onClick={() => router.back()}>
          &#x2190;
        </button>
        <button
          type="button"
          ref={menuToggle}
          aria-label={menuOpen ? 'Recolher menu' : 'Abrir menu'}
          aria-controls="camp-menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          &#x2630;
        </button>
        <button
          type="button"
          aria-label="Silenciar áudio"
          aria-pressed={audioPreferences.muted}
          onClick={() =>
            gameAudio.updatePreferences({ muted: !audioPreferences.muted })
          }
        >
          &#x266B;
        </button>
        <button
          type="button"
          aria-label="Configurações de áudio"
          aria-haspopup="dialog"
          onClick={() => setAudioOpen(true)}
        >
          &#x2699;
        </button>
        {auth.status === 'signedIn' && (
          <button
            type="button"
            aria-label="Sair da conta"
            onClick={async () => {
              if (await signOutAccount()) router.replace('/auth');
            }}
          >
            &#x21E5;
          </button>
        )}
      </div>
      {audioOpen && (
        <AudioSettings preferences={audioPreferences} onClose={closeAudio} />
      )}
    </main>
  );
}
