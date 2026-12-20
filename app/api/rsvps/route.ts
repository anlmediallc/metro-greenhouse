import { publicSubmissionsDisabledResponse } from '../../../lib/publicSubmissionsDisabled';

export async function POST() {
  return publicSubmissionsDisabledResponse();
}
