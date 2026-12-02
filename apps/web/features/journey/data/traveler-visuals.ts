export type TravelerIdentity = 'male' | 'female';
export type TravelerFace = 1 | 2 | 3;
export type TravelerHair = 1 | 2 | 3;

export type TravelerPortraitSource = {
  renderer: 'image';
  src: string;
  width?: number;
  height?: number;
  visualScale?: number;
};

export const SELECTED_TRAVELER_SESSION_KEY =
  'rpg-jovem-cristao:traveler-selection:v1';

const travelerVisuals: Record<
  TravelerIdentity,
  { label: string; cape: string; portrait: TravelerPortraitSource }
> = {
  male: {
    label: 'Masculino',
    cape: 'Capa azul',
    portrait: {
      renderer: 'image',
      src: '/assets/journey/home-entry/viajante-azul.png',
    },
  },
  female: {
    label: 'Feminino',
    cape: 'Capa vermelha',
    portrait: {
      renderer: 'image',
      src: '/assets/journey/home-entry/viajante-vermelha.png',
    },
  },
};

export function isTravelerIdentity(value: unknown): value is TravelerIdentity {
  return value === 'male' || value === 'female';
}

export function travelerVisualFor(identity: TravelerIdentity) {
  return travelerVisuals[identity];
}

export function travelerCustomizationPortraitFor(
  identity: TravelerIdentity,
  face: TravelerFace,
  hair: TravelerHair,
): TravelerPortraitSource {
  if (face === 1 && hair === 1) return travelerVisualFor(identity).portrait;
  const newCandidates = identity === 'male'
    ? ['2-1', '3-1', '3-2', '3-3']
    : ['2-1', '3-1'];
  const isNewCandidate = newCandidates.includes(`${face}-${hair}`);
  return {
    renderer: 'image',
    src: isNewCandidate
      ? `/assets/journey/rpg2-006-v2/assets/${identity}/face-${face}_hair-${hair}.png`
      : `/assets/journey/rpg2-006/${identity}/face-${face}_hair-${hair}.png`,
    width: isNewCandidate ? 512 : 256,
    height: isNewCandidate ? 768 : 384,
  };
}

export function travelerCustomizationThumbnailFor(
  identity: TravelerIdentity,
  face: TravelerFace,
  hair: TravelerHair,
) {
  return `/assets/journey/rpg2-006-v3/thumbnails/${identity}/${identity}_face${face}_hair${hair}.png`;
}

const v3VisibleHeights: Record<TravelerIdentity, readonly number[]> = {
  male: [474, 509, 539, 450, 454, 505, 467, 530, 496],
  female: [497, 449, 465, 540, 489, 497, 479, 479, 494],
};

export function travelerCustomizationV3PortraitFor(
  identity: TravelerIdentity,
  face: TravelerFace,
  hair: TravelerHair,
): TravelerPortraitSource {
  const visibleHeight = v3VisibleHeights[identity][(face - 1) * 3 + hair - 1];
  return {
    renderer: 'image',
    src: `/assets/journey/rpg2-006-v3/full/${identity}/${identity}_face${face}_hair${hair}.png`,
    width: 512,
    height: 768,
    visualScale: (0.89 * 768) / visibleHeight,
  };
}
