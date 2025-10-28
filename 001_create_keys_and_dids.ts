import { Pool } from 'pg';
import logger from '@/utils/logger/logger';

/**
 * Migration: Create keys and DIDs tables
 * 
 * This migration creates the foundational tables for:
 * - Key storage and management (SBB-02)
 * - DID storage and management (SBB-01)
 * - DID resolution caching (SBB-03)
 */

export async function up(pool: Pool): Promise<void> {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Create enum types if they don't exist
    await client.query(`
      DO $$ BEGIN
        CREATE TYPE key_type AS ENUM (
          'Ed25519VerificationKey2020',
          'X25519KeyAgreementKey2020',
          'JsonWebKey2020',
          'EcdsaSecp256k1VerificationKey2019'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE key_purpose AS ENUM (
          'authentication',
          'assertionMethod',
          'keyAgreement',
          'capabilityInvocation',
          'capabilityDelegation'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE did_method AS ENUM ('web', 'peer', 'key');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await client.query(`
      DO $$ BEGIN
        CREATE TYPE did_status AS ENUM ('active', 'suspended', 'revoked', 'deactivated');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Create keys table
    await client.query(`
      CREATE TABLE IF NOT EXISTS keys (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        key_id VARCHAR(255) NOT NULL UNIQUE,
        type key_type NOT NULL,
        purpose key_purpose[] NOT NULL DEFAULT '{}',
        controller VARCHAR(500) NOT NULL,
        public_key_multibase TEXT NOT NULL,
        private_key_encrypted BYTEA,
        public_key_jwk JSONB,
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        
        CONSTRAINT keys_key_id_format CHECK (key_id ~ '^[a-zA-Z0-9._-]+$')
      );
    `);

    // Create indexes on keys table
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_keys_controller ON keys(controller);
      CREATE INDEX IF NOT EXISTS idx_keys_type ON keys(type);
      CREATE INDEX IF NOT EXISTS idx_keys_purpose ON keys USING GIN(purpose);
      CREATE INDEX IF NOT EXISTS idx_keys_created_at ON keys(created_at DESC);
    `);

    // Create DIDs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS dids (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        did VARCHAR(500) NOT NULL UNIQUE,
        method did_method NOT NULL,
        method_id VARCHAR(500) NOT NULL,
        document JSONB NOT NULL,
        status did_status NOT NULL DEFAULT 'active',
        version INTEGER NOT NULL DEFAULT 1,
        metadata JSONB DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        deactivated_at TIMESTAMP WITH TIME ZONE,
        
        CONSTRAINT dids_did_format CHECK (did ~ '^did:[a-z0-9]+:'),
        CONSTRAINT dids_status_deactivated CHECK (
          (status = 'deactivated' AND deactivated_at IS NOT NULL) OR
          (status != 'deactivated' AND deactivated_at IS NULL)
        )
      );
    `);

    // Create indexes on DIDs table
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_dids_method ON dids(method);
      CREATE INDEX IF NOT EXISTS idx_dids_method_id ON dids(method_id);
      CREATE INDEX IF NOT EXISTS idx_dids_status ON dids(status);
      CREATE INDEX IF NOT EXISTS idx_dids_created_at ON dids(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_dids_document ON dids USING GIN(document);
    `);

    // Create DID keys relationship table (many-to-many)
    await client.query(`
      CREATE TABLE IF NOT EXISTS did_keys (
        did_id UUID NOT NULL REFERENCES dids(id) ON DELETE CASCADE,
        key_id UUID NOT NULL REFERENCES keys(id) ON DELETE CASCADE,
        relationship key_purpose NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        
        PRIMARY KEY (did_id, key_id, relationship)
      );
    `);

    // Create indexes on did_keys table
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_did_keys_did_id ON did_keys(did_id);
      CREATE INDEX IF NOT EXISTS idx_did_keys_key_id ON did_keys(key_id);
      CREATE INDEX IF NOT EXISTS idx_did_keys_relationship ON did_keys(relationship);
    `);

    // Create DID resolution cache table
    await client.query(`
      CREATE TABLE IF NOT EXISTS did_resolution_cache (
        did VARCHAR(500) PRIMARY KEY,
        document JSONB NOT NULL,
        metadata JSONB DEFAULT '{}',
        cached_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        
        CONSTRAINT did_resolution_cache_did_format CHECK (did ~ '^did:[a-z0-9]+:')
      );
    `);

    // Create index on resolution cache
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_did_resolution_cache_expires_at 
      ON did_resolution_cache(expires_at);
    `);

    // Create DID service endpoints table
    await client.query(`
      CREATE TABLE IF NOT EXISTS did_service_endpoints (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        did_id UUID NOT NULL REFERENCES dids(id) ON DELETE CASCADE,
        service_id VARCHAR(255) NOT NULL,
        type VARCHAR(255) NOT NULL,
        service_endpoint TEXT NOT NULL,
        description TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        
        UNIQUE(did_id, service_id)
      );
    `);

    // Create indexes on service endpoints
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_did_service_endpoints_did_id 
      ON did_service_endpoints(did_id);
      CREATE INDEX IF NOT EXISTS idx_did_service_endpoints_type 
      ON did_service_endpoints(type);
    `);

    // Create updated_at trigger function
    await client.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    // Add triggers for updated_at
    await client.query(`
      DROP TRIGGER IF EXISTS update_keys_updated_at ON keys;
      CREATE TRIGGER update_keys_updated_at
        BEFORE UPDATE ON keys
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();

      DROP TRIGGER IF EXISTS update_dids_updated_at ON dids;
      CREATE TRIGGER update_dids_updated_at
        BEFORE UPDATE ON dids
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();

      DROP TRIGGER IF EXISTS update_did_service_endpoints_updated_at ON did_service_endpoints;
      CREATE TRIGGER update_did_service_endpoints_updated_at
        BEFORE UPDATE ON did_service_endpoints
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `);

    await client.query('COMMIT');
    logger.info('Migration completed: Created keys and DIDs tables');
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Migration failed: Could not create keys and DIDs tables', { error });
    throw error;
  } finally {
    client.release();
  }
}

export async function down(pool: Pool): Promise<void> {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Drop tables in correct order (respecting foreign keys)
    await client.query('DROP TABLE IF EXISTS did_service_endpoints CASCADE;');
    await client.query('DROP TABLE IF EXISTS did_resolution_cache CASCADE;');
    await client.query('DROP TABLE IF EXISTS did_keys CASCADE;');
    await client.query('DROP TABLE IF EXISTS dids CASCADE;');
    await client.query('DROP TABLE IF EXISTS keys CASCADE;');

    // Drop trigger function
    await client.query('DROP FUNCTION IF EXISTS update_updated_at_column CASCADE;');

    // Drop enum types
    await client.query('DROP TYPE IF EXISTS did_status CASCADE;');
    await client.query('DROP TYPE IF EXISTS did_method CASCADE;');
    await client.query('DROP TYPE IF EXISTS key_purpose CASCADE;');
    await client.query('DROP TYPE IF EXISTS key_type CASCADE;');

    await client.query('COMMIT');
    logger.info('Migration rolled back: Dropped keys and DIDs tables');
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Migration rollback failed', { error });
    throw error;
  } finally {
    client.release();
  }
}
