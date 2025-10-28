import { KeyPair, KeyType } from '@/types/did.types';
import type { JsonWebKey } from '@/types/did.types';
import {
  generateEd25519KeyPair,
  generateX25519KeyPair,
  validateKeyPair,
  ed25519ToJWK,
  x25519ToJWK,
} from '@/utils/crypto/keys';
import {
  encrypt,
  decrypt,
  deriveKey,
  packageEncryptedData,
  unpackageEncryptedData,
  generateEncryptionKey,
  zeroize,
} from '@/utils/crypto/encryption';
import config from '@/config/app.config';
import logger from '@/utils/logger/logger';
import { DIDError } from '@/utils/errors/AppError';

/**
 * Key Purpose types for DID verification relationships
 */
export type KeyPurpose =
  | 'authentication'
  | 'assertionMethod'
  | 'keyAgreement'
  | 'capabilityInvocation'
  | 'capabilityDelegation';

/**
 * Key metadata for storage
 */
export interface KeyMetadata {
  created: Date;
  algorithm: string;
  purposes: KeyPurpose[];
  [key: string]: unknown;
}

/**
 * Encrypted key storage format
 */
export interface EncryptedKey {
  keyId: string;
  type: KeyType;
  controller: string;
  publicKeyMultibase: string;
  privateKeyEncrypted: Buffer;
  publicKeyJwk?: JsonWebKey;
  metadata: KeyMetadata;
}

/**
 * Key generation options
 */
export interface KeyGenerationOptions {
  type: 'signing' | 'encryption';
  purposes?: KeyPurpose[];
  metadata?: Record<string, unknown>;
}

/**
 * SBB-02: Key Manager
 * 
 * Handles cryptographic key generation, storage, and management.
 * Supports Ed25519 (signing) and X25519 (encryption) key types.
 */
export class KeyManager {
  private masterKey: Buffer;

  constructor(masterKeySource?: string) {
    // Use provided master key or get from config
    const keySource = masterKeySource || config.security.encryptionKey;
    this.masterKey = Buffer.from(keySource, 'utf-8');
    
    if (this.masterKey.length < 32) {
      throw new DIDError(
        'Master encryption key must be at least 32 characters',
        'INVALID_MASTER_KEY'
      );
    }
  }

  /**
   * Generate a new key pair
   */
  async generateKeyPair(
    controller: string,
    options: KeyGenerationOptions
  ): Promise<KeyPair> {
    try {
      let keyPair: KeyPair;

      if (options.type === 'signing') {
        keyPair = await generateEd25519KeyPair(controller);
      } else if (options.type === 'encryption') {
        keyPair = await generateX25519KeyPair(controller);
      } else {
        throw new DIDError(`Unsupported key type: ${options.type}`, 'INVALID_KEY_TYPE');
      }

      // Validate the generated key pair
      if (!validateKeyPair(keyPair)) {
        throw new DIDError('Generated key pair validation failed', 'KEY_GENERATION_FAILED');
      }

      logger.info('Generated new key pair', {
        keyId: keyPair.id,
        type: keyPair.type,
        controller,
      });

      return keyPair;
    } catch (error) {
      logger.error('Failed to generate key pair', { error, controller, options });
      throw error;
    }
  }

  /**
   * Encrypt a private key for storage
   */
  async encryptPrivateKey(keyPair: KeyPair): Promise<Buffer> {
    if (!keyPair.privateKey) {
      throw new DIDError('Key pair has no private key to encrypt', 'NO_PRIVATE_KEY');
    }

    try {
      // Generate salt for key derivation
      const salt = await generateEncryptionKey();

      // Derive encryption key from master key
      const derivedKey = await deriveKey(this.masterKey, salt);

      // Encrypt the private key
      const { encrypted, iv, authTag } = encrypt(
        Buffer.from(keyPair.privateKey),
        derivedKey
      );

      // Package encrypted data with metadata
      const packagedData = packageEncryptedData(encrypted, iv, authTag, salt);

      // Zeroize sensitive data from memory
      zeroize(derivedKey);

      logger.debug('Encrypted private key', { keyId: keyPair.id });

      return packagedData;
    } catch (error) {
      logger.error('Failed to encrypt private key', { error, keyId: keyPair.id });
      throw new DIDError('Failed to encrypt private key', 'ENCRYPTION_FAILED');
    }
  }

  /**
   * Decrypt a private key from storage
   */
  async decryptPrivateKey(
    encryptedData: Buffer,
    keyId: string
  ): Promise<Uint8Array> {
    try {
      // Unpackage encrypted data
      const { encrypted, iv, authTag, salt } = unpackageEncryptedData(encryptedData);

      if (!salt) {
        throw new DIDError('Encrypted key missing salt', 'INVALID_ENCRYPTED_DATA');
      }

      // Derive encryption key from master key
      const derivedKey = await deriveKey(this.masterKey, salt);

      // Decrypt the private key
      const decrypted = decrypt(encrypted, derivedKey, iv, authTag);

      // Zeroize sensitive data from memory
      zeroize(derivedKey);

      logger.debug('Decrypted private key', { keyId });

      return new Uint8Array(decrypted);
    } catch (error) {
      logger.error('Failed to decrypt private key', { error, keyId });
      throw new DIDError('Failed to decrypt private key', 'DECRYPTION_FAILED');
    }
  }

  /**
   * Prepare key for storage (encrypt private key)
   */
  async prepareKeyForStorage(keyPair: KeyPair, purposes: KeyPurpose[]): Promise<EncryptedKey> {
    const privateKeyEncrypted = await this.encryptPrivateKey(keyPair);

    const metadata: KeyMetadata = {
      created: new Date(),
      algorithm: keyPair.type === 'Ed25519VerificationKey2020' ? 'Ed25519' : 'X25519',
      purposes,
    };

    // Generate JWK representation
    let publicKeyJwk: JsonWebKey | undefined;
    if (keyPair.type === 'Ed25519VerificationKey2020') {
      publicKeyJwk = ed25519ToJWK(keyPair, false);
    } else if (keyPair.type === 'X25519KeyAgreementKey2020') {
      publicKeyJwk = x25519ToJWK(keyPair, false);
    }

    return {
      keyId: keyPair.id,
      type: keyPair.type,
      controller: keyPair.controller,
      publicKeyMultibase: keyPair.publicKeyMultibase!,
      privateKeyEncrypted,
      publicKeyJwk,
      metadata,
    };
  }

  /**
   * Restore key from storage (decrypt private key)
   */
  async restoreKeyFromStorage(encryptedKey: EncryptedKey): Promise<KeyPair> {
    const privateKey = await this.decryptPrivateKey(
      encryptedKey.privateKeyEncrypted,
      encryptedKey.keyId
    );

    // Decode public key from multibase
    const { decodeMultibase } = await import('@/utils/crypto/keys');
    const publicKey = decodeMultibase(encryptedKey.publicKeyMultibase);

    // Reconstruct key pair
    const keyPair: KeyPair = {
      id: encryptedKey.keyId,
      type: encryptedKey.type,
      controller: encryptedKey.controller,
      publicKey,
      privateKey,
      publicKeyMultibase: encryptedKey.publicKeyMultibase,
    };

    // Validate restored key pair
    if (!validateKeyPair(keyPair)) {
      throw new DIDError('Restored key pair validation failed', 'INVALID_KEY_PAIR');
    }

    return keyPair;
  }

  /**
   * Generate a complete key set for a DID (signing + encryption)
   */
  async generateKeySet(controller: string): Promise<{
    signingKey: KeyPair;
    encryptionKey: KeyPair;
  }> {
    const signingKey = await this.generateKeyPair(controller, {
      type: 'signing',
      purposes: ['authentication', 'assertionMethod'],
    });

    const encryptionKey = await this.generateKeyPair(controller, {
      type: 'encryption',
      purposes: ['keyAgreement'],
    });

    logger.info('Generated complete key set', {
      controller,
      signingKeyId: signingKey.id,
      encryptionKeyId: encryptionKey.id,
    });

    return { signingKey, encryptionKey };
  }

  /**
   * Rotate a key (generate new key to replace an existing one)
   */
  async rotateKey(
    controller: string,
    oldKeyId: string,
    keyType: 'signing' | 'encryption'
  ): Promise<KeyPair> {
    logger.info('Rotating key', { controller, oldKeyId, keyType });

    const newKey = await this.generateKeyPair(controller, { type: keyType });

    logger.info('Key rotated successfully', {
      controller,
      oldKeyId,
      newKeyId: newKey.id,
    });

    return newKey;
  }

  /**
   * Export public key only (safe to share)
   */
  exportPublicKey(keyPair: KeyPair): Omit<KeyPair, 'privateKey' | 'privateKeyMultibase'> {
    return {
      id: keyPair.id,
      type: keyPair.type,
      controller: keyPair.controller,
      publicKey: keyPair.publicKey,
      publicKeyMultibase: keyPair.publicKeyMultibase,
    };
  }

  /**
   * Cleanup - zeroize master key from memory (call on shutdown)
   */
  cleanup(): void {
    zeroize(this.masterKey);
    logger.info('KeyManager cleaned up - master key zeroized');
  }
}

// Singleton instance
let keyManagerInstance: KeyManager | null = null;

/**
 * Get Key Manager singleton instance
 */
export function getKeyManager(): KeyManager {
  if (!keyManagerInstance) {
    keyManagerInstance = new KeyManager();
  }
  return keyManagerInstance;
}

/**
 * Create a new Key Manager instance with custom master key
 */
export function createKeyManager(masterKey: string): KeyManager {
  return new KeyManager(masterKey);
}
