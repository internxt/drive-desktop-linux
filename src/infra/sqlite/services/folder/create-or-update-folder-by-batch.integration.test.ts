import { DriveItemStatus } from '@internxt/drive-desktop-core/build/backend';
import type { RemoteSyncedFolder } from '../../../../apps/main/remote-sync/helpers';
import { AppDataSource } from '../../../../apps/main/database/data-source';
import { folderRepository } from '../drive-folder';
import { createOrUpdateFolderByBatch } from './create-or-update-folder-by-batch';

vi.mock('../../../../apps/main/database/data-source', async () => {
  const { createSqliteTestDataSource } = await import('../../__test-helpers__/create-sqlite-test-data-source');
  return { AppDataSource: createSqliteTestDataSource() };
});

/**
 * Preventive tests against real SQLite for the folder batch upsert (see docs/0003-upsert-without-entity-update.md).
 */
describe('create-or-update-folder-by-batch (real SQLite)', () => {
  beforeAll(async () => {
    await AppDataSource.initialize();
  });

  afterAll(async () => {
    await AppDataSource.destroy();
  });

  beforeEach(async () => {
    await AppDataSource.synchronize(true);
  });

  function remoteFolder({ uuid, plainName }: Pick<RemoteSyncedFolder, 'uuid' | 'plainName'>) {
    return {
      uuid,
      plainName,
      type: 'folder',
      bucket: null,
      userId: 1,
      parentUuid: 'parent-uuid',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      status: DriveItemStatus.EXISTS,
    } satisfies RemoteSyncedFolder;
  }

  // Deliberately NOT sorted by uuid, as in real folder listings.
  function unsortedFolders() {
    return [
      remoteFolder({ uuid: 'c0000000-0000-4000-8000-000000000000', plainName: 'Documents' }),
      remoteFolder({ uuid: 'a0000000-0000-4000-8000-000000000000', plainName: 'Photos' }),
      remoteFolder({ uuid: 'b0000000-0000-4000-8000-000000000000', plainName: 'Music' }),
    ];
  }

  it.each([
    ['inserting new rows', false],
    ['updating existing rows', true],
  ])('does not mutate the caller folders when %s', async (_, preexisting) => {
    if (preexisting) await createOrUpdateFolderByBatch({ folders: unsortedFolders() });
    const folders = unsortedFolders();
    const snapshot = structuredClone(folders);

    const result = await createOrUpdateFolderByBatch({ folders });

    expect(result.error).toBeUndefined();
    expect(folders).toStrictEqual(snapshot);
    expect(result.data?.map(({ uuid, name }) => ({ uuid, name }))).toStrictEqual(
      snapshot.map(({ uuid, plainName }) => ({ uuid, name: plainName })),
    );
  });

  it('overwrites every column of an existing folder', async () => {
    // Guards the derived update column list: a DriveFolder column missing from it would silently keep stale data.
    const original = remoteFolder({ uuid: 'a0000000-0000-4000-8000-000000000000', plainName: 'old' });
    await createOrUpdateFolderByBatch({ folders: [original] });
    const updated = {
      ...original,
      plainName: 'new',
      type: 'new-type',
      bucket: 'new-bucket',
      userId: 2,
      parentUuid: 'new-parent-uuid',
      createdAt: '2026-02-02T00:00:00.000Z',
      updatedAt: '2026-02-02T00:00:00.000Z',
      status: DriveItemStatus.TRASHED,
    };

    await createOrUpdateFolderByBatch({ folders: [updated] });

    const rows = await AppDataSource.query('SELECT * FROM drive_folder');
    expect(rows).toStrictEqual([updated]);
    const entityColumns = folderRepository.metadata.columns.map((column) => column.propertyName).sort();
    expect(Object.keys(updated).sort()).toStrictEqual(entityColumns);
  });
});
