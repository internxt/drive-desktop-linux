import { fetchFolderFilesPage } from '../../../infra/drive-server/services/folder/services/fetch-folder-files-page';
import { fetchFolderSubfoldersPage } from '../../../infra/drive-server/services/folder/services/fetch-folder-subfolders-page';
import { Result } from '@internxt/drive-desktop-core/build/common/result';
import { BackupFolderTree, BackupFolderTreeFile } from './types/BackupFolderTree';

const FOLDERS_FETCHED_IN_PARALLEL = 10;

async function fetchAllFiles(uuid: string): Promise<Result<BackupFolderTreeFile[], Error>> {
  const files: BackupFolderTreeFile[] = [];
  let cursor: string | undefined;

  do {
    const { data, error } = await fetchFolderFilesPage({ uuid, cursor });
    if (error) return Result.err(error);

    for (const { uuid, plainName, type, size, bucket, fileId } of data.files) {
      files.push({ uuid, plainName, type, size, bucket, fileId });
    }
    cursor = data.nextCursor ?? undefined;
  } while (cursor);

  return Result.ok(files);
}

async function fetchAllSubfolders(uuid: string): Promise<Result<BackupFolderTree[], Error>> {
  const subfolders: BackupFolderTree[] = [];
  let cursor: string | undefined;

  do {
    const { data, error } = await fetchFolderSubfoldersPage({ uuid, cursor });
    if (error) return Result.err(error);

    for (const { uuid, plainName } of data.folders) {
      subfolders.push({ uuid, plainName, files: [], children: [] });
    }
    cursor = data.nextCursor ?? undefined;
  } while (cursor);

  return Result.ok(subfolders);
}

async function fillFolderContent(folder: BackupFolderTree): Promise<Result<void, Error>> {
  const [files, subfolders] = await Promise.all([fetchAllFiles(folder.uuid), fetchAllSubfolders(folder.uuid)]);
  if (files.error) return Result.err(files.error);
  if (subfolders.error) return Result.err(subfolders.error);

  folder.files = files.data;
  folder.children = subfolders.data;
  return Result.ok(undefined);
}

type Props = {
  rootFolderUuid: string;
};

/**
 * Builds the whole tree under a folder one level at a time, with paginated requests per folder,
 * so the server never has to load the full tree in a single request.
 */
export async function fetchBackupFolderTree({ rootFolderUuid }: Props): Promise<Result<BackupFolderTree, Error>> {
  const root: BackupFolderTree = { uuid: rootFolderUuid, plainName: '', files: [], children: [] };
  let level = [root];

  while (level.length > 0) {
    for (let i = 0; i < level.length; i += FOLDERS_FETCHED_IN_PARALLEL) {
      const batch = level.slice(i, i + FOLDERS_FETCHED_IN_PARALLEL);
      const results = await Promise.all(batch.map(fillFolderContent));
      const failed = results.find((result) => result.error);
      if (failed?.error) return Result.err(failed.error);
    }

    level = level.flatMap((folder) => folder.children);
  }

  return Result.ok(root);
}
