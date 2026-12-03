import { components } from '../../../../infra/schemas';

type FileDto = components['schemas']['FileDto'];

export type BackupFolderTree = {
  uuid: string;
  plainName: string;
  files: Array<Pick<FileDto, 'uuid' | 'plainName' | 'type' | 'size' | 'bucket' | 'fileId'>>;
  children: BackupFolderTree[];
};

export type BackupFolderTreeSnapshot = {
  tree: BackupFolderTree;
  folderDecryptedNames: Record<string, string>;
  fileDecryptedNames: Record<string, string>;
  size: number;
};
