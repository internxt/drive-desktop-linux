import { BackupFolderTree } from './BackupFolderTree';

export type BackupFolderTreeSnapshot = {
  tree: BackupFolderTree;
  folderDecryptedNames: Record<string, string>;
  fileDecryptedNames: Record<string, string>;
  size: number;
};
