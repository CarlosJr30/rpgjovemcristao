import Image from 'next/image';
import {
  travelerCustomizationPortraitFor,
  travelerCustomizationV3PortraitFor,
  travelerVisualFor,
  type TravelerFace,
  type TravelerHair,
  type TravelerIdentity,
} from '../data/traveler-visuals';

export function OfficialTravelerPortrait({
  identity,
  className,
  sizes,
  face = 1,
  hair = 1,
  alt = '',
  priority = true,
  customization = false,
}: {
  identity: TravelerIdentity;
  className?: string;
  sizes: string;
  face?: TravelerFace;
  hair?: TravelerHair;
  alt?: string;
  priority?: boolean;
  customization?: boolean;
}) {
  const source = customization
    ? travelerCustomizationV3PortraitFor(identity, face, hair)
    : face === 1 && hair === 1
      ? travelerVisualFor(identity).portrait
      : travelerCustomizationPortraitFor(identity, face, hair);

  if (source.renderer === 'image')
    return (
      <Image
        className={className}
        src={source.src}
        alt={alt}
        aria-hidden={alt ? undefined : true}
        width={source.width ?? 1024}
        height={source.height ?? 1536}
        sizes={sizes}
        priority={priority}
        style={source.visualScale ? { transform: `translateX(-50%) scale(${source.visualScale})`, transformOrigin: 'center bottom' } : undefined}
      />
    );

  return null;
}
