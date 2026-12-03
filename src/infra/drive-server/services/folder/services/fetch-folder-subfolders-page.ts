import { driveServerClient } from '../../../client/drive-server.client.instance';
import { DriveServerError } from '../../../drive-server.error';
import { Result } from '../../../../../context/shared/domain/Result';
import { components } from '../../../../schemas';

type FoldersPage = components['schemas']['GetFolderContentFoldersV2ResponseDto'];

type Props = {
  uuid: string;
  cursor?: string;
};

export async function fetchFolderSubfoldersPage({
  uuid,
  cursor,
}: Props): Promise<Result<FoldersPage, DriveServerError>> {
  const { data, error } = await driveServerClient.GET('/folders/v2/content/{uuid}/folders', {
    path: { uuid },
    query: { limit: 1000, order: 'ASC', cursor },
  });

  if (error) return { error };

  return { data };
}
