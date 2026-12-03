import { driveServerClient } from '../../../client/drive-server.client.instance';
import { DriveServerError } from '../../../drive-server.error';
import { Result } from '../../../../../context/shared/domain/Result';
import { components } from '../../../../schemas';

type FilesPage = components['schemas']['GetFolderContentFilesV2ResponseDto'];

type Props = {
  uuid: string;
  cursor?: string;
};

export async function fetchFolderFilesPage({ uuid, cursor }: Props): Promise<Result<FilesPage, DriveServerError>> {
  const { data, error } = await driveServerClient.GET('/folders/v2/content/{uuid}/files', {
    path: { uuid },
    query: { limit: 1000, order: 'ASC', cursor },
  });

  if (error) return { error };

  return { data };
}
