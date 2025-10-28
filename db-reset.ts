import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function resetDatabase(): Promise<void> {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: 'postgres', // Connect to postgres database first
    user: process.env.DB_USER || 'dbn_user',
    password: process.env.DB_PASSWORD || 'dbn_password',
  });

  try {
    console.log('🔄 Resetting database...');

    // Terminate existing connections
    const dbName = process.env.DB_NAME || 'dbn_platform';
    console.log(`Terminating connections to ${dbName}...`);
    
    await pool.query(`
      SELECT pg_terminate_backend(pg_stat_activity.pid)
      FROM pg_stat_activity
      WHERE pg_stat_activity.datname = $1
        AND pid <> pg_backend_pid();
    `, [dbName]);

    // Drop database if exists
    console.log(`Dropping database ${dbName}...`);
    await pool.query(`DROP DATABASE IF EXISTS ${dbName};`);

    // Create database
    console.log(`Creating database ${dbName}...`);
    await pool.query(`CREATE DATABASE ${dbName};`);

    console.log('✅ Database reset complete!');
    console.log('');
    console.log('Next steps:');
    console.log('  1. Run migrations: npm run db:migrate');
    console.log('  2. Seed data (optional): npm run db:seed');

  } catch (error) {
    console.error('❌ Error resetting database:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run the reset
resetDatabase()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
