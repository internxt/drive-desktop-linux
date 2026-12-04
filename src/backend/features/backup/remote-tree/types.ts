import type { components } from '@internxt/drive-desktop-core/build/backend';

type FileDto = components['schemas']['FileDto'];

export type BackupFolderTreeFile = Pick<FileDto, 'uuid' | 'plainName' | 'type' | 'size' | 'bucket' | 'fileId'>;

export type BackupFolderTree = {
  uuid: string;
  plainName: string;
  files: BackupFolderTreeFile[];
  children: BackupFolderTree[];
};

export type BackupSubfolder = Pick<BackupFolderTree, 'uuid' | 'plainName'>;

export type BackupFolderTreeSnapshot = {
  tree: BackupFolderTree;
  folderDecryptedNames: Record<string, string>;
  fileDecryptedNames: Record<string, string>;
  size: number;
};
