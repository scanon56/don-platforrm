import database from '@/database/connection';
import logger from '@/utils/logger/logger';
import * as migration001 from './001_create_keys_and_dids';

interface Migration {
  id: string;
  name: string;
  up: (pool: any) => Promise<void>;
  down: (pool: any) => Promise<void>;
}

const migrations: Migration[] = [
  {
    id: '001',
    name: 'create_keys_and_dids',
    up: migration001.up,
    down: migration001.down,
  },
];

async function createMigrationsTable(): Promise<void> {
  await database.query(`
    CREATE TABLE IF NOT EXISTS migrations (
      id VARCHAR(255) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);
}

async function getExecutedMigrations(): Promise<string[]> {
  const result = await database.query<{ id: string }>(
    'SELECT id FROM migrations ORDER BY id'
  );
  return result.map((row) => row.id);
}

async function recordMigration(id: string, name: string): Promise<void> {
  await database.query(
    'INSERT INTO migrations (id, name) VALUES ($1, $2)',
    [id, name]
  );
}

async function removeMigration(id: string): Promise<void> {
  await database.query('DELETE FROM migrations WHERE id = $1', [id]);
}

export async function runMigrations(): Promise<void> {
  try {
    logger.info('Starting database migrations...');

    // Ensure migrations table exists
    await createMigrationsTable();

    // Get already executed migrations
    const executedMigrations = await getExecutedMigrations();

    // Run pending migrations
    for (const migration of migrations) {
      if (!executedMigrations.includes(migration.id)) {
        logger.info(`Running migration: ${migration.id} - ${migration.name}`);
        
        await migration.up(database.getPool());
        await recordMigration(migration.id, migration.name);
        
        logger.info(`Completed migration: ${migration.id}`);
      } else {
        logger.debug(`Skipping already executed migration: ${migration.id}`);
      }
    }

    logger.info('All migrations completed successfully');
  } catch (error) {
    logger.error('Migration failed', { error });
    throw error;
  }
}

export async function rollbackLastMigration(): Promise<void> {
  try {
    logger.info('Rolling back last migration...');

    // Get executed migrations
    const executedMigrations = await getExecutedMigrations();
    
    if (executedMigrations.length === 0) {
      logger.info('No migrations to rollback');
      return;
    }

    // Get last migration
    const lastMigrationId = executedMigrations[executedMigrations.length - 1];
    const migration = migrations.find((m) => m.id === lastMigrationId);

    if (!migration) {
      throw new Error(`Migration ${lastMigrationId} not found`);
    }

    logger.info(`Rolling back migration: ${migration.id} - ${migration.name}`);
    
    await migration.down(database.getPool());
    await removeMigration(migration.id);
    
    logger.info(`Rolled back migration: ${migration.id}`);
  } catch (error) {
    logger.error('Rollback failed', { error });
    throw error;
  }
}

// CLI execution
if (require.main === module) {
  const command = process.argv[2];

  if (command === 'up') {
    runMigrations()
      .then(() => {
        logger.info('✅ Migrations completed');
        process.exit(0);
      })
      .catch((error) => {
        logger.error('❌ Migrations failed', { error });
        process.exit(1);
      });
  } else if (command === 'down') {
    rollbackLastMigration()
      .then(() => {
        logger.info('✅ Rollback completed');
        process.exit(0);
      })
      .catch((error) => {
        logger.error('❌ Rollback failed', { error });
        process.exit(1);
      });
  } else {
    console.log('Usage: tsx run-migrations.ts [up|down]');
    process.exit(1);
  }
}
