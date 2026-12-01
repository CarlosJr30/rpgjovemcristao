export type TravelerIdentity = 'male' | 'female';

export type TravelerPortraitSource = {
  renderer: 'image';
  src: string;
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
