import { driveServerClient } from '../../../client/drive-server.client.instance';
import { DriveServerError } from '../../../drive-server.error';
import { Result } from '../../../../../context/shared/domain/Result';
import { components } from '../../../../schemas';

type FolderStatsDto = components['schemas']['FolderStatsDto'];

export async function fetchFolderStats(uuid: string): Promise<Result<FolderStatsDto, DriveServerError>> {
  const { data, error } = await driveServerClient.GET('/folders/{uuid}/stats', {
    path: { uuid },
  });

  if (error) return { error };

  return { data };
}
