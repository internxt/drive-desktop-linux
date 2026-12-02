import path from 'node:path';
import { DriveItemStatus } from '@internxt/drive-desktop-core/build/backend';
import { Result } from '@internxt/drive-desktop-core/build/common/result';
import { RemoteSyncedFile, RemoteSyncedFolder } from '../../../../../apps/main/remote-sync/helpers';
import { FileRepository } from '../../../../../context/virtual-drive/files/domain/FileRepository';
import { Folder } from '../../../../../context/virtual-drive/folders/domain/Folder';
import { FolderRepository } from '../../../../../context/virtual-drive/folders/domain/FolderRepository';
import { createFolderFromServerFolder } from '../../../../../context/virtual-drive/folders/application/create/FolderCreatorFromServerFolder';
import { createFileFromServerFile } from '../../../../../context/virtual-drive/remoteTree/application/FileCreatorFromServerFile';
import { fetchFolder } from '../../../../../infra/drive-server/services/folder/services/fetch-folder';
import { createOrUpdateFileByBatch } from '../../../../../infra/sqlite/services/file/create-or-update-file-by-batch';
import { createOrUpdateFolderByBatch } from '../../../../../infra/sqlite/services/folder/create-or-update-folder-by-batch';
import { mapFile } from '../../../remote-sync/map-file';
import { mapFolder } from '../../../remote-sync/map-folder';
import { DirectoryStateRepository } from './directory-state-sqlite-repository';
import { recordSynchronizationFailure } from './record-synchronization-failure';
import { removeStaleChildren } from './remove-stale-children';
import { runWithDirectoryMetadataWriteLock } from './run-with-directory-metadata-write-lock';

type Props = {
  folder: Folder;
  folderRepository: FolderRepository;
  fileRepository: FileRepository;
};

type WriteFetchedDirectoryProps = Props & {
  remoteFolders: RemoteSyncedFolder[];
  remoteFiles: RemoteSyncedFile[];
};

/**
 * Persists a fetched folder listing to SQLite and the in-memory repositories.
 *
 * Virtual-drive files are built from `remoteFiles` before the SQLite upsert so the listing does not depend on
 * those objects staying untouched (see `createOrUpdateFileByBatch`).
 */
async function writeFetchedDirectory({
  folder,
  folderRepository,
  fileRepository,
  remoteFolders,
  remoteFiles,
}: WriteFetchedDirectoryProps) {
  let localMutationStarted = false;
  try {
    // better-sqlite3 has one writer connection, so these batches must remain sequential.
    localMutationStarted = true;
    // A partial refresh must not leave a previous successful load eligible for fallback.
    await DirectoryStateRepository.invalidate({ folderUuid: folder.uuid, statusScope: DriveItemStatus.EXISTS });
    const folderPersistence = await createOrUpdateFolderByBatch({ folders: remoteFolders });
    if (folderPersistence.error) {
      return recordSynchronizationFailure({ folder, error: folderPersistence.error, localMutationStarted });
    }

    const localFiles = remoteFiles.map((remoteFile) => {
      return createFileFromServerFile(remoteFile, path.posix.join(folder.path, fileName(remoteFile)));
    });

    const filePersistence = await createOrUpdateFileByBatch({ files: remoteFiles });
    if (filePersistence.error) {
      return recordSynchronizationFailure({ folder, error: filePersistence.error, localMutationStarted });
    }

    await removeStaleChildren({
      folder,
      folderRepository,
      fileRepository,
      remoteFolderUuids: new Set(remoteFolders.map((child) => child.uuid)),
      remoteFileUuids: new Set(remoteFiles.map((child) => child.uuid)),
      remoteFolderPaths: new Map(
        remoteFolders.map((child) => [child.uuid, path.posix.join(folder.path, child.plainName)]),
      ),
    });

    const localFolders = remoteFolders.map((remoteFolder) => {
      return createFolderFromServerFolder(remoteFolder, path.posix.join(folder.path, remoteFolder.plainName));
    });

    await Promise.all([
      ...localFolders.map((child) => folderRepository.add(child)),
      ...localFiles.map((child) => fileRepository.upsert(child)),
    ]);
    await DirectoryStateRepository.markLoaded({ folderUuid: folder.uuid, statusScope: DriveItemStatus.EXISTS });
    return Result.ok(undefined);
  } catch (error) {
    // Repository and sqlite operations still reject. Fold those failures into the same Result.
    return recordSynchronizationFailure({ folder, error, localMutationStarted });
  }
}

export async function synchronizeDirectoryMetadata({ folder, folderRepository, fileRepository }: Props) {
  try {
    const response = await fetchFolder(folder.uuid);

    if (response.error) {
      return recordSynchronizationFailure({ folder, error: response.error, localMutationStarted: false });
    }

    const remoteFolders = response.data.children.filter(isExistingFolder).map(mapFolder);
    const remoteFiles = response.data.files.filter(isExistingFile).map(mapFile);

    return await runWithDirectoryMetadataWriteLock({
      operation: () =>
        writeFetchedDirectory({
          folder,
          folderRepository,
          fileRepository,
          remoteFolders,
          remoteFiles,
        }),
    });
  } catch (error) {
    return recordSynchronizationFailure({ folder, error, localMutationStarted: false });
  }
}

function isExistingFolder(folder: { status: string }) {
  return folder.status === DriveItemStatus.EXISTS;
}

function isExistingFile(file: { status: string }) {
  return file.status === DriveItemStatus.EXISTS;
}

function fileName(file: RemoteSyncedFile) {
  return file.type ? `${file.plainName}.${file.type}` : file.plainName;
}
