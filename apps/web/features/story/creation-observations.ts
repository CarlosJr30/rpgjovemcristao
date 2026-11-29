export type CreationObservation = Readonly<{
  dayNumber: number;
  markerId: string;
}>;

export function recordCreationObservation(
  observations: readonly CreationObservation[],
  observation: CreationObservation,
): readonly CreationObservation[] {
  if (
    observations.some(
      (current) =>
        current.dayNumber === observation.dayNumber &&
        current.markerId === observation.markerId,
    )
  )
    return observations;

  return [...observations, observation];
}
