import { Pool, PoolClient, PoolConfig } from 'pg';
import config from '@/config/app.config';
import logger from '@/utils/logger/logger';

class Database {
  private pool: Pool;
  private static instance: Database;

  private constructor() {
    const poolConfig: PoolConfig = {
      host: config.database.host,
      port: config.database.port,
      database: config.database.name,
      user: config.database.user,
      password: config.database.password,
      min: config.database.poolMin,
      max: config.database.poolMax,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      ssl: config.database.ssl ? { rejectUnauthorized: false } : false,
    };

    this.pool = new Pool(poolConfig);

    // Pool error handling
    this.pool.on('error', (err: Error) => {
      logger.error('Unexpected error on idle PostgreSQL client', { error: err });
    });

    // Pool connection event
    this.pool.on('connect', () => {
      logger.debug('New PostgreSQL client connected to pool');
    });

    // Pool acquire event
    this.pool.on('acquire', () => {
      logger.debug('PostgreSQL client acquired from pool');
    });

    // Pool remove event
    this.pool.on('remove', () => {
      logger.debug('PostgreSQL client removed from pool');
    });
  }

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  public getPool(): Pool {
    return this.pool;
  }

  public async getClient(): Promise<PoolClient> {
    try {
      const client = await this.pool.connect();
      return client;
    } catch (error) {
      logger.error('Failed to get database client', { error });
      throw error;
    }
  }

  public async query<T>(text: string, params?: unknown[]): Promise<T[]> {
    const start = Date.now();
    try {
      const result = await this.pool.query(text, params);
      const duration = Date.now() - start;
      logger.debug('Executed query', {
        text: text.substring(0, 100),
        duration,
        rows: result.rowCount,
      });
      return result.rows as T[];
    } catch (error) {
      logger.error('Database query error', {
        error,
        query: text.substring(0, 100),
      });
      throw error;
    }
  }

  public async transaction<T>(
    callback: (client: PoolClient) => Promise<T>
  ): Promise<T> {
    const client = await this.getClient();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Transaction rolled back', { error });
      throw error;
    } finally {
      client.release();
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      const result = await this.pool.query('SELECT NOW()');
      logger.info('Database connection test successful', {
        timestamp: result.rows[0]?.now,
      });
      return true;
    } catch (error) {
      logger.error('Database connection test failed', { error });
      return false;
    }
  }

  public async close(): Promise<void> {
    try {
      await this.pool.end();
      logger.info('Database connection pool closed');
    } catch (error) {
      logger.error('Error closing database connection pool', { error });
      throw error;
    }
  }

  public async getPoolStats(): Promise<{
    total: number;
    idle: number;
    waiting: number;
  }> {
    return {
      total: this.pool.totalCount,
      idle: this.pool.idleCount,
      waiting: this.pool.waitingCount,
    };
  }
}

export const database = Database.getInstance();
export default database;
