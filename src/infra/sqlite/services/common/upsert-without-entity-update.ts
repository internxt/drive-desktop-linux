import type { ObjectLiteral, Repository } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

type Props<Entity extends ObjectLiteral> = {
  repository: Repository<Entity>;
  rows: QueryDeepPartialEntity<Entity>[];
  conflictColumn: string;
};

/**
 * Batch upsert that never writes back onto `rows`.
 *
 * `Repository.upsert()` re-reads columns with a default after saving and assigns them to the passed objects by
 * position, and SQLite may return those rows in another order. `updateEntity(false)` skips that step.
 * See docs/0003-upsert-without-entity-update.md.
 */
export async function upsertWithoutEntityUpdate<Entity extends ObjectLiteral>({
  repository,
  rows,
  conflictColumn,
}: Props<Entity>) {
  await repository
    .createQueryBuilder()
    .insert()
    .values(rows)
    .orUpdate(columnsToUpdate({ repository, rows, conflictColumn }), [conflictColumn])
    .updateEntity(false)
    .execute();
}

/**
 * Columns to overwrite when the row already exists. Derived from the entity with the same rule as
 * `Repository.upsert()`, so new columns are included without maintaining a list by hand.
 */
function columnsToUpdate<Entity extends ObjectLiteral>({ repository, rows, conflictColumn }: Props<Entity>) {
  return repository.metadata.columns
    .filter((column) => column.databaseName !== conflictColumn)
    .filter((column) => column.isUpdate !== false && !column.generatedType)
    .filter((column) => rows.some((row) => column.getEntityValue(row) !== undefined))
    .map((column) => column.databaseName);
}
