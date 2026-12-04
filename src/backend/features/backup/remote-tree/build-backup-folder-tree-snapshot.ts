import { BackupFolderTree, BackupFolderTreeSnapshot } from './types';

function flattenTree(folder: BackupFolderTree): BackupFolderTree[] {
  return [folder, ...folder.children.flatMap(flattenTree)];
}

type Props = {
  tree: BackupFolderTree;
};

export function buildBackupFolderTreeSnapshot({ tree }: Props): BackupFolderTreeSnapshot {
  const folders = flattenTree(tree);
  const files = folders.flatMap((folder) => folder.files);

  return {
    tree,
    folderDecryptedNames: Object.fromEntries(folders.map((folder) => [folder.uuid, folder.plainName])),
    fileDecryptedNames: Object.fromEntries(files.map((file) => [file.uuid, file.plainName])),
    size: files.reduce((total, file) => total + Number(file.size), 0),
  };
}
