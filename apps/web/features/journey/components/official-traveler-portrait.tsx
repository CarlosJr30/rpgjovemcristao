import Image from 'next/image';
import {
  travelerVisualFor,
  type TravelerIdentity,
} from '../data/traveler-visuals';

export function OfficialTravelerPortrait({
  identity,
  className,
  sizes,
}: {
  identity: TravelerIdentity;
  className?: string;
  sizes: string;
}) {
  const source = travelerVisualFor(identity).portrait;

  if (source.renderer === 'image')
    return (
      <Image
        className={className}
        src={source.src}
        alt=""
        aria-hidden="true"
        width={1024}
        height={1536}
        sizes={sizes}
        priority
      />
    );

  return null;
}
