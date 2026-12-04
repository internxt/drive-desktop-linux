import Bottleneck from 'bottleneck';
import { Result } from '@internxt/drive-desktop-core/build/common/result';
import { fetchFolderContent } from './fetch-folder-content';
import { BackupFolderTree, BackupSubfolder } from './types';

const FOLDERS_FETCHED_IN_PARALLEL = 10;

type Props = {
  rootFolderUuid: string;
};

/**
 * Builds the whole tree under a folder with paginated requests per folder, so the server
 * never has to load the full tree in a single request.
 */
export function fetchBackupFolderTree({ rootFolderUuid }: Props): Promise<Result<BackupFolderTree, Error>> {
  const limiter = new Bottleneck({ maxConcurrent: FOLDERS_FETCHED_IN_PARALLEL });

  async function fetchFolderNode({ uuid, plainName }: BackupSubfolder): Promise<Result<BackupFolderTree, Error>> {
    const content = await limiter.schedule(() => fetchFolderContent(uuid));
    if (content.error) return Result.err(content.error);

    const children = await Promise.all(content.data.subfolders.map(fetchFolderNode));
    const failed = children.find((child) => child.error);
    if (failed?.error) return Result.err(failed.error);

    return Result.ok({
      uuid,
      plainName,
      files: content.data.files,
      children: children.flatMap((child) => (child.data ? [child.data] : [])),
    });
  }

  return fetchFolderNode({ uuid: rootFolderUuid, plainName: '' });
}
