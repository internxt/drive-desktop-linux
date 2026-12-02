import initSqlJs from 'sql.js';
import { DataSource } from 'typeorm';
import { DriveFile } from '../../../apps/main/database/entities/DriveFile';
import { DriveFolder } from '../../../apps/main/database/entities/DriveFolder';

/**
 * In-memory SQLite DataSource for tests that need real TypeORM + SQLite behaviour.
 *
 * Uses `sql.js` (SQLite compiled to WebAssembly) because the production `better-sqlite3` module is compiled
 * for Electron and cannot be loaded by vitest on Node. Both go through the same TypeORM SQLite code paths.
 */
export function createSqliteTestDataSource() {
  return new DataSource({
    type: 'sqljs',
    driver: initSqlJs,
    synchronize: true,
    logging: false,
    entities: [DriveFile, DriveFolder],
  });
}
