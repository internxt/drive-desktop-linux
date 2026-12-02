import { DriveItemStatus } from '@internxt/drive-desktop-core/build/backend';
import type { RemoteSyncedFile } from '../../../../apps/main/remote-sync/helpers';
import { AppDataSource } from '../../../../apps/main/database/data-source';
import { fileRepository } from '../drive-file';
import { createOrUpdateFileByBatch } from './create-or-update-file-by-batch';

vi.mock('../../../../apps/main/database/data-source', async () => {
  const { createSqliteTestDataSource } = await import('../../__test-helpers__/create-sqlite-test-data-source');
  return { AppDataSource: createSqliteTestDataSource() };
});

/**
 * Regression tests against real SQLite for the TypeORM upsert mutation documented on
 * {@link createOrUpdateFileByBatch}.
 */
describe('create-or-update-file-by-batch (real SQLite)', () => {
  beforeAll(async () => {
    await AppDataSource.initialize();
  });

  afterAll(async () => {
    await AppDataSource.destroy();
  });

  beforeEach(async () => {
    await AppDataSource.synchronize(true);
  });

  function remoteFile({ uuid, plainName, type }: Pick<RemoteSyncedFile, 'uuid' | 'plainName' | 'type'>) {
    return {
      uuid,
      plainName,
      type,
      fileId: `contents-${uuid}`,
      size: 1024,
      bucket: 'bucket',
      folderUuid: 'folder-uuid',
      userId: 1,
      modificationTime: '2026-01-01T00:00:00.000Z',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      status: DriveItemStatus.EXISTS,
    } satisfies RemoteSyncedFile;
  }

  // Deliberately NOT sorted by uuid: the bug only shows when input order differs from primary-key order.
  function unsortedFiles() {
    return [
      remoteFile({ uuid: 'c0000000-0000-4000-8000-000000000000', plainName: 'report', type: 'pdf' }),
      remoteFile({ uuid: 'a0000000-0000-4000-8000-000000000000', plainName: 'photo', type: 'jpg' }),
      remoteFile({ uuid: 'b0000000-0000-4000-8000-000000000000', plainName: 'notes', type: 'docx' }),
    ];
  }

  it('documents the TypeORM behaviour this service guards against: raw upsert rewrites caller entities', async () => {
    // Why createOrUpdateFileByBatch uses updateEntity(false) instead of Repository.upsert(). If this starts failing
    // after a TypeORM upgrade, the upstream bug was fixed; the tests below must keep passing either way.
    const entities = unsortedFiles();

    await fileRepository.upsert(entities, { conflictPaths: ['uuid'] });

    expect(entities.map((file) => `${file.uuid[0]}:${file.plainName}.${file.type}`)).toStrictEqual([
      'a:report.jpg',
      'b:photo.docx',
      'c:notes.pdf',
    ]);
  });

  it('overwrites every column of an existing file', async () => {
    // Guards the derived update column list: a DriveFile column missing from it would silently keep stale data.
    const original = remoteFile({ uuid: 'a0000000-0000-4000-8000-000000000000', plainName: 'old', type: 'txt' });
    await createOrUpdateFileByBatch({ files: [original] });
    const updated = {
      ...original,
      plainName: 'new',
      type: 'pdf',
      fileId: 'new-contents-id',
      size: 2048,
      bucket: 'new-bucket',
      folderUuid: 'new-folder-uuid',
      userId: 2,
      modificationTime: '2026-02-02T00:00:00.000Z',
      createdAt: '2026-02-02T00:00:00.000Z',
      updatedAt: '2026-02-02T00:00:00.000Z',
      status: DriveItemStatus.TRASHED,
    };

    await createOrUpdateFileByBatch({ files: [updated] });

    const rows = await AppDataSource.query('SELECT * FROM drive_file');
    expect(rows).toStrictEqual([updated]);
    const entityColumns = fileRepository.metadata.columns.map((column) => column.propertyName).sort();
    expect(Object.keys(updated).sort()).toStrictEqual(entityColumns);
  });

  it.each([
    ['inserting new rows', false],
    ['updating existing rows', true],
  ])('does not mutate the caller files when %s', async (_, preexisting) => {
    if (preexisting) await createOrUpdateFileByBatch({ files: unsortedFiles() });
    const files = unsortedFiles();
    const snapshot = structuredClone(files);

    const result = await createOrUpdateFileByBatch({ files });

    expect(result.error).toBeUndefined();
    expect(files).toStrictEqual(snapshot);
  });

  it('returns every file with its own uuid and extension', async () => {
    const result = await createOrUpdateFileByBatch({ files: unsortedFiles() });

    expect(
      result.data?.map(({ uuid, nameWithExtension, contentsId }) => ({ uuid, nameWithExtension, contentsId })),
    ).toStrictEqual([
      {
        uuid: 'c0000000-0000-4000-8000-000000000000',
        nameWithExtension: 'report.pdf',
        contentsId: 'contents-c0000000-0000-4000-8000-000000000000',
      },
      {
        uuid: 'a0000000-0000-4000-8000-000000000000',
        nameWithExtension: 'photo.jpg',
        contentsId: 'contents-a0000000-0000-4000-8000-000000000000',
      },
      {
        uuid: 'b0000000-0000-4000-8000-000000000000',
        nameWithExtension: 'notes.docx',
        contentsId: 'contents-b0000000-0000-4000-8000-000000000000',
      },
    ]);
  });

  it('keeps uuid, name and extension aligned when a large batch ends in a small chunk', async () => {
    // The permutation depends on SQLite's plan for the re-SELECT: with a few dozen uuids or fewer it does an
    // index search and returns rows sorted by uuid (permuted); with more it uses MULTI-INDEX OR, which returns
    // them in input order (harmless). 1003 files = chunks of 500 + 500 + 3, so the trailing chunk is affected.
    const extensions = ['pdf', 'jpg', 'docx', 'mp4', 'txt', ''];
    const files = Array.from({ length: 1003 }, (_, i) => {
      const uuid = `${String(9999 - i).padStart(8, '0')}-0000-4000-8000-000000000000`;
      return remoteFile({ uuid, plainName: `file-${uuid}`, type: extensions[i % extensions.length] });
    });
    const snapshot = structuredClone(files);

    const result = await createOrUpdateFileByBatch({ files });

    expect(files).toStrictEqual(snapshot);
    expect(result.data?.map(({ uuid, name, extension }) => ({ uuid, name, extension }))).toStrictEqual(
      snapshot.map(({ uuid, plainName, type }) => ({ uuid, name: plainName, extension: type })),
    );
    const rows: Array<{ uuid: string; plainName: string; type: string }> = await AppDataSource.query(
      'SELECT uuid, plainName, type FROM drive_file ORDER BY uuid DESC',
    );
    expect(rows).toStrictEqual(snapshot.map(({ uuid, plainName, type }) => ({ uuid, plainName, type })));
  });
});
