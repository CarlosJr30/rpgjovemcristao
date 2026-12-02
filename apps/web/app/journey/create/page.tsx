import { CreateScreen } from '../../../features/journey/screens/create';
import { ReleaseAccess } from '../../../features/release-ebd/shell';
import { isTravelerIdentity } from '../../../features/journey/data/traveler-visuals';
export default async function Page({ searchParams }: { searchParams: Promise<{ gender?: string | string[] }> }) {
  const params = await searchParams;
  const selectedGender = typeof params.gender === 'string' && isTravelerIdentity(params.gender) ? params.gender : null;
  return (
    <ReleaseAccess>
      <CreateScreen key={selectedGender ?? 'none'} selectedGender={selectedGender} />
    </ReleaseAccess>
  );
}
