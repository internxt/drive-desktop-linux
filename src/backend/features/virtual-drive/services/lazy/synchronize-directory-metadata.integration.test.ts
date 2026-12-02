import { AppDataSource } from '../../../../../apps/main/database/data-source';
import { DIRECTORY_STATE_TABLE_SQL } from '../../../../../apps/main/database/initialize-virtual-drive-sqlite';
import { FolderMother } from '../../../../../context/virtual-drive/folders/domain/__test-helpers__/FolderMother';
import { InMemoryFolderRepository } from '../../../../../context/virtual-drive/folders/infrastructure/InMemoryFolderRepository';
import { InMemoryFileRepository } from '../../../../../context/virtual-drive/files/infrastructure/InMemoryFileRepository';
import { synchronizeDirectoryMetadata } from './synchronize-directory-metadata';

const { fetchFolderMock } = vi.hoisted(() => ({ fetchFolderMock: vi.fn() }));

vi.mock('../../../../../apps/main/database/data-source', async () => {
  const { createSqliteTestDataSource } =
    await import('../../../../../infra/sqlite/__test-helpers__/create-sqlite-test-data-source');
  return { AppDataSource: createSqliteTestDataSource() };
});

vi.mock('../../../../../infra/drive-server/services/folder/services/fetch-folder', () => ({
  fetchFolder: fetchFolderMock,
}));

/**
 * Lazy folder listing against real SQLite (only the HTTP call is mocked). Ensures every listed file keeps its
 * own uuid, contents and extension. Root cause documented on `createOrUpdateFileByBatch`.
 */
describe('synchronize-directory-metadata (real SQLite)', () => {
  beforeAll(async () => {
    await AppDataSource.initialize();
  });

  afterAll(async () => {
    await AppDataSource.destroy();
  });

  beforeEach(async () => {
    await AppDataSource.synchronize(true);
    await AppDataSource.query(DIRECTORY_STATE_TABLE_SQL);
  });

  // Bucket entry ids are 24 characters; derive a distinct one per file so a uuid/contents mix-up is visible.
  const contentsIdOf = (uuid: string) => uuid[0].repeat(24);

  function serverFile({ uuid, plainName, type }: { uuid: string; plainName: string; type: string }) {
    return {
      uuid,
      plainName,
      type,
      fileId: contentsIdOf(uuid),
      size: '5040',
      bucket: 'bucket',
      userId: 1,
      modificationTime: '2026-01-01T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      status: 'EXISTS',
    };
  }

  // Server order is not uuid order, as in real folder listings.
  const remote = [
    { uuid: 'd0000000-0000-4000-8000-000000000000', plainName: 'libre_office_save_test', type: 'docx' },
    { uuid: 'a0000000-0000-4000-8000-000000000000', plainName: 'holiday', type: 'mp4' },
    { uuid: 'c0000000-0000-4000-8000-000000000000', plainName: 'invoice', type: 'pdf' },
    { uuid: 'b0000000-0000-4000-8000-000000000000', plainName: 'Makefile', type: '' },
  ];

  it.each([
    ['first listing', 1],
    ['re-listing an already synced folder', 2],
  ])('maps every file to its own uuid, contents and extension on %s', async (_, listings) => {
    const folder = FolderMother.root();
    fetchFolderMock.mockResolvedValue({
      data: { children: [], files: remote.map((file) => ({ ...serverFile(file), folderUuid: folder.uuid })) },
    });
    const fileRepository = new InMemoryFileRepository();

    for (let i = 0; i < listings; i++) {
      const result = await synchronizeDirectoryMetadata({
        folder,
        folderRepository: new InMemoryFolderRepository(),
        fileRepository,
      });
      expect(result.error).toBeUndefined();
    }

    const listed = (await fileRepository.all()).map((file) => ({
      uuid: file.uuid,
      contentsId: file.contentsId,
      path: file.path,
    }));
    expect(listed).toHaveLength(remote.length);
    expect(listed).toStrictEqual(
      expect.arrayContaining(
        remote.map(({ uuid, plainName, type }) => ({
          uuid,
          contentsId: contentsIdOf(uuid),
          path: type ? `/${plainName}.${type}` : `/${plainName}`,
        })),
      ),
    );

    const rows = await AppDataSource.query('SELECT uuid, plainName, type FROM drive_file');
    expect(rows).toStrictEqual(expect.arrayContaining(remote));
  });
});
