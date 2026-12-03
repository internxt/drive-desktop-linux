import { fetchFolderFilesPage } from '../../../infra/drive-server/services/folder/services/fetch-folder-files-page';
import { fetchFolderSubfoldersPage } from '../../../infra/drive-server/services/folder/services/fetch-folder-subfolders-page';
import { Result } from '../../../context/shared/domain/Result';
import { BackupFolderTree } from './types/BackupFolderTreeSnapshot';

const FOLDERS_FETCHED_IN_PARALLEL = 10;

async function fetchAllFiles(uuid: string): Promise<Result<BackupFolderTree['files'], Error>> {
  const files: BackupFolderTree['files'] = [];
  let cursor: string | undefined;

  do {
    const { data, error } = await fetchFolderFilesPage({ uuid, cursor });
    if (error) return { error };

    for (const { uuid, plainName, type, size, bucket, fileId } of data.files) {
      files.push({ uuid, plainName, type, size, bucket, fileId });
    }
    cursor = data.nextCursor ?? undefined;
  } while (cursor);

  return { data: files };
}

async function fetchAllSubfolders(uuid: string): Promise<Result<BackupFolderTree[], Error>> {
  const subfolders: BackupFolderTree[] = [];
  let cursor: string | undefined;

  do {
    const { data, error } = await fetchFolderSubfoldersPage({ uuid, cursor });
    if (error) return { error };

    for (const { uuid, plainName } of data.folders) {
      subfolders.push({ uuid, plainName, files: [], children: [] });
    }
    cursor = data.nextCursor ?? undefined;
  } while (cursor);

  return { data: subfolders };
}

async function fillFolderContent(folder: BackupFolderTree): Promise<Result<void, Error>> {
  const [files, subfolders] = await Promise.all([fetchAllFiles(folder.uuid), fetchAllSubfolders(folder.uuid)]);
  if (files.error) return { error: files.error };
  if (subfolders.error) return { error: subfolders.error };

  folder.files = files.data;
  folder.children = subfolders.data;
  return { data: undefined };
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
      if (failed?.error) return { error: failed.error };
    }

    level = level.flatMap((folder) => folder.children);
  }

  return { data: root };
}
