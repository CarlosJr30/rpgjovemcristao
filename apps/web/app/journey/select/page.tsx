import { ReleaseAccess } from '../../../features/release-ebd/shell';
import { TravelerSelectionScreen } from '../../../features/journey/screens/traveler-selection';

export default function Page() {
  return (
    <ReleaseAccess>
      <TravelerSelectionScreen />
    </ReleaseAccess>
  );
}
