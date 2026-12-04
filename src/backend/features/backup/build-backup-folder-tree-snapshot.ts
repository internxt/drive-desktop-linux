import { BackupFolderTree } from './types/BackupFolderTree';
import { BackupFolderTreeSnapshot } from './types/BackupFolderTreeSnapshot';

type NodeSnapshot = {
  folderUuid: string;
  folderName: string;
  fileNames: Record<string, string>;
  size: number;
};

function snapshotNode({ node }: { node: BackupFolderTree }): NodeSnapshot {
  const fileNames: Record<string, string> = {};
  let size = 0;

  for (const file of node.files) {
    fileNames[file.uuid] = file.plainName;
    size += Number(file.size);
  }

  return { folderUuid: node.uuid, folderName: node.plainName, fileNames, size };
}

type Props = {
  tree: BackupFolderTree;
};

export function buildBackupFolderTreeSnapshot({ tree }: Props): BackupFolderTreeSnapshot {
  let size = 0;
  const folderDecryptedNames: Record<string, string> = {};
  const fileDecryptedNames: Record<string, string> = {};

  const stack = [tree];

  while (stack.length > 0) {
    const currentNode = stack.pop()!;
    const { folderUuid, folderName, fileNames, size: nodeSize } = snapshotNode({ node: currentNode });

    folderDecryptedNames[folderUuid] = folderName;
    Object.assign(fileDecryptedNames, fileNames);
    size += nodeSize;

    stack.push(...currentNode.children);
  }

  return { tree, folderDecryptedNames, fileDecryptedNames, size };
}
