import { Pool, PoolClient } from 'pg';
import database from '@/database/connection';
import { KeyType } from '@/types/did.types';
import type { JsonWebKey } from '@/types/did.types';
import { KeyPurpose, EncryptedKey } from '@/core/identity/KeyManager';
import logger from '@/utils/logger/logger';
import { DatabaseError, NotFoundError } from '@/utils/errors/AppError';

/**
 * Database model for keys table
 */
export interface KeyRecord {
  id: string;
  key_id: string;
  type: KeyType;
  purpose: KeyPurpose[];
  controller: string;
  public_key_multibase: string;
  private_key_encrypted: Buffer | null;
  public_key_jwk: JsonWebKey | null;
  metadata: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

/**
 * Key Repository - Handles database operations for keys
 */
export class KeyRepository {
  private pool: Pool;

  constructor(pool?: Pool) {
    this.pool = pool || database.getPool();
  }

  /**
   * Create a new key record
   */
  async create(encryptedKey: EncryptedKey, client?: PoolClient): Promise<string> {
    const query = `
      INSERT INTO keys (
        key_id,
        type,
        purpose,
        controller,
        public_key_multibase,
        private_key_encrypted,
        public_key_jwk,
        metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id
    `;

    const values = [
      encryptedKey.keyId,
      encryptedKey.type,
      encryptedKey.metadata.purposes,
      encryptedKey.controller,
      encryptedKey.publicKeyMultibase,
      encryptedKey.privateKeyEncrypted,
      encryptedKey.publicKeyJwk ? JSON.stringify(encryptedKey.publicKeyJwk) : null,
      JSON.stringify(encryptedKey.metadata),
    ];

    try {
      const executor = client || this.pool;
      const result = await executor.query(query, values);
      const id = result.rows[0]?.id as string;

      logger.info('Created key record', { id, keyId: encryptedKey.keyId });
      return id;
    } catch (error) {
      logger.error('Failed to create key record', { error, keyId: encryptedKey.keyId });
      throw new DatabaseError('Failed to create key record');
    }
  }

  /**
   * Find key by key_id
   */
  async findByKeyId(keyId: string): Promise<KeyRecord | null> {
    const query = `
      SELECT * FROM keys
      WHERE key_id = $1
    `;

    try {
      const result = await this.pool.query(query, [keyId]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return this.mapToKeyRecord(result.rows[0]);
    } catch (error) {
      logger.error('Failed to find key by keyId', { error, keyId });
      throw new DatabaseError('Failed to find key');
    }
  }

  /**
   * Find key by database ID
   */
  async findById(id: string): Promise<KeyRecord | null> {
    const query = `
      SELECT * FROM keys
      WHERE id = $1
    `;

    try {
      const result = await this.pool.query(query, [id]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return this.mapToKeyRecord(result.rows[0]);
    } catch (error) {
      logger.error('Failed to find key by id', { error, id });
      throw new DatabaseError('Failed to find key');
    }
  }

  /**
   * Find all keys for a controller
   */
  async findByController(controller: string): Promise<KeyRecord[]> {
    const query = `
      SELECT * FROM keys
      WHERE controller = $1
      ORDER BY created_at DESC
    `;

    try {
      const result = await this.pool.query(query, [controller]);
      return result.rows.map((row) => this.mapToKeyRecord(row));
    } catch (error) {
      logger.error('Failed to find keys by controller', { error, controller });
      throw new DatabaseError('Failed to find keys');
    }
  }

  /**
   * Find keys by purpose
   */
  async findByPurpose(controller: string, purpose: KeyPurpose): Promise<KeyRecord[]> {
    const query = `
      SELECT * FROM keys
      WHERE controller = $1
        AND $2 = ANY(purpose)
      ORDER BY created_at DESC
    `;

    try {
      const result = await this.pool.query(query, [controller, purpose]);
      return result.rows.map((row) => this.mapToKeyRecord(row));
    } catch (error) {
      logger.error('Failed to find keys by purpose', { error, controller, purpose });
      throw new DatabaseError('Failed to find keys');
    }
  }

  /**
   * Find keys by type
   */
  async findByType(controller: string, type: KeyType): Promise<KeyRecord[]> {
    const query = `
      SELECT * FROM keys
      WHERE controller = $1
        AND type = $2
      ORDER BY created_at DESC
    `;

    try {
      const result = await this.pool.query(query, [controller, type]);
      return result.rows.map((row) => this.mapToKeyRecord(row));
    } catch (error) {
      logger.error('Failed to find keys by type', { error, controller, type });
      throw new DatabaseError('Failed to find keys');
    }
  }

  /**
   * Update key metadata
   */
  async updateMetadata(
    keyId: string,
    metadata: Record<string, unknown>
  ): Promise<void> {
    const query = `
      UPDATE keys
      SET metadata = $1,
          updated_at = NOW()
      WHERE key_id = $2
    `;

    try {
      const result = await this.pool.query(query, [JSON.stringify(metadata), keyId]);
      
      if (result.rowCount === 0) {
        throw new NotFoundError(`Key not found: ${keyId}`);
      }

      logger.info('Updated key metadata', { keyId });
    } catch (error) {
      logger.error('Failed to update key metadata', { error, keyId });
      throw new DatabaseError('Failed to update key metadata');
    }
  }

  /**
   * Delete a key (soft delete by marking in metadata or hard delete)
   */
  async delete(keyId: string): Promise<void> {
    const query = `
      DELETE FROM keys
      WHERE key_id = $1
    `;

    try {
      const result = await this.pool.query(query, [keyId]);
      
      if (result.rowCount === 0) {
        throw new NotFoundError(`Key not found: ${keyId}`);
      }

      logger.info('Deleted key', { keyId });
    } catch (error) {
      logger.error('Failed to delete key', { error, keyId });
      throw new DatabaseError('Failed to delete key');
    }
  }

  /**
   * Check if key exists
   */
  async exists(keyId: string): Promise<boolean> {
    const query = `
      SELECT 1 FROM keys
      WHERE key_id = $1
    `;

    try {
      const result = await this.pool.query(query, [keyId]);
      return result.rows.length > 0;
    } catch (error) {
      logger.error('Failed to check key existence', { error, keyId });
      throw new DatabaseError('Failed to check key existence');
    }
  }

  /**
   * Count keys for a controller
   */
  async count(controller: string): Promise<number> {
    const query = `
      SELECT COUNT(*) as count
      FROM keys
      WHERE controller = $1
    `;

    try {
      const result = await this.pool.query(query, [controller]);
      return parseInt(result.rows[0]?.count || '0', 10);
    } catch (error) {
      logger.error('Failed to count keys', { error, controller });
      throw new DatabaseError('Failed to count keys');
    }
  }

  /**
   * Map database row to KeyRecord
   */
  private mapToKeyRecord(row: any): KeyRecord {
    return {
      id: row.id,
      key_id: row.key_id,
      type: row.type,
      purpose: row.purpose,
      controller: row.controller,
      public_key_multibase: row.public_key_multibase,
      private_key_encrypted: row.private_key_encrypted,
      public_key_jwk: row.public_key_jwk,
      metadata: row.metadata,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  /**
   * Convert KeyRecord to EncryptedKey
   */
  toEncryptedKey(record: KeyRecord): EncryptedKey {
    return {
      keyId: record.key_id,
      type: record.type,
      controller: record.controller,
      publicKeyMultibase: record.public_key_multibase,
      privateKeyEncrypted: record.private_key_encrypted!,
      publicKeyJwk: record.public_key_jwk || undefined,
      metadata: record.metadata as any,
    };
  }
}

// Singleton instance
let keyRepositoryInstance: KeyRepository | null = null;

/**
 * Get KeyRepository singleton instance
 */
export function getKeyRepository(): KeyRepository {
  if (!keyRepositoryInstance) {
    keyRepositoryInstance = new KeyRepository();
  }
  return keyRepositoryInstance;
}
