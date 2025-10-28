import { KeyManager, KeyPurpose } from '@/core/identity/KeyManager';
import { validateKeyPair } from '@/utils/crypto/keys';
import { DIDError } from '@/utils/errors/AppError';

describe('KeyManager (SBB-02)', () => {
  let keyManager: KeyManager;
  const testController = 'did:web:example.com';
  const testMasterKey = 'test-master-key-at-least-32-characters-long-for-security';

  beforeEach(() => {
    keyManager = new KeyManager(testMasterKey);
  });

  afterEach(() => {
    keyManager.cleanup();
  });

  describe('Key Generation', () => {
    it('should generate a signing key pair (Ed25519)', async () => {
      const keyPair = await keyManager.generateKeyPair(testController, {
        type: 'signing',
      });

      expect(keyPair).toBeDefined();
      expect(keyPair.type).toBe('Ed25519VerificationKey2020');
      expect(keyPair.controller).toBe(testController);
      expect(keyPair.publicKey).toBeInstanceOf(Uint8Array);
      expect(keyPair.privateKey).toBeInstanceOf(Uint8Array);
      expect(keyPair.publicKeyMultibase).toMatch(/^z/); // Base58btc prefix
      expect(keyPair.id).toBeTruthy();
    });

    it('should generate an encryption key pair (X25519)', async () => {
      const keyPair = await keyManager.generateKeyPair(testController, {
        type: 'encryption',
      });

      expect(keyPair).toBeDefined();
      expect(keyPair.type).toBe('X25519KeyAgreementKey2020');
      expect(keyPair.controller).toBe(testController);
      expect(keyPair.publicKey).toBeInstanceOf(Uint8Array);
      expect(keyPair.privateKey).toBeInstanceOf(Uint8Array);
      expect(keyPair.publicKeyMultibase).toMatch(/^z/);
    });

    it('should generate valid key pairs that pass validation', async () => {
      const signingKey = await keyManager.generateKeyPair(testController, {
        type: 'signing',
      });
      expect(validateKeyPair(signingKey)).toBe(true);

      const encryptionKey = await keyManager.generateKeyPair(testController, {
        type: 'encryption',
      });
      expect(validateKeyPair(encryptionKey)).toBe(true);
    });

    it('should generate a complete key set', async () => {
      const keySet = await keyManager.generateKeySet(testController);

      expect(keySet.signingKey).toBeDefined();
      expect(keySet.encryptionKey).toBeDefined();
      expect(keySet.signingKey.type).toBe('Ed25519VerificationKey2020');
      expect(keySet.encryptionKey.type).toBe('X25519KeyAgreementKey2020');
      expect(validateKeyPair(keySet.signingKey)).toBe(true);
      expect(validateKeyPair(keySet.encryptionKey)).toBe(true);
    });

    it('should throw error for unsupported key type', async () => {
      await expect(
        keyManager.generateKeyPair(testController, { type: 'invalid' as any })
      ).rejects.toThrow(DIDError);
    });
  });

  describe('Key Encryption/Decryption', () => {
    it('should encrypt a private key', async () => {
      const keyPair = await keyManager.generateKeyPair(testController, {
        type: 'signing',
      });

      const encrypted = await keyManager.encryptPrivateKey(keyPair);

      expect(encrypted).toBeInstanceOf(Buffer);
      expect(encrypted.length).toBeGreaterThan(0);
      // Ensure encrypted data is different from original
      expect(encrypted.toString('hex')).not.toBe(
        Buffer.from(keyPair.privateKey!).toString('hex')
      );
    });

    it('should decrypt a private key', async () => {
      const keyPair = await keyManager.generateKeyPair(testController, {
        type: 'signing',
      });
      const originalPrivateKey = Buffer.from(keyPair.privateKey!);

      const encrypted = await keyManager.encryptPrivateKey(keyPair);
      const decrypted = await keyManager.decryptPrivateKey(encrypted, keyPair.id);

      expect(Buffer.from(decrypted)).toEqual(originalPrivateKey);
    });

    it('should handle encryption/decryption round trip', async () => {
      const keyPair = await keyManager.generateKeyPair(testController, {
        type: 'encryption',
      });

      const encrypted = await keyManager.encryptPrivateKey(keyPair);
      const decrypted = await keyManager.decryptPrivateKey(encrypted, keyPair.id);

      // Verify the decrypted key works
      const reconstructedKeyPair = {
        ...keyPair,
        privateKey: decrypted,
      };

      expect(validateKeyPair(reconstructedKeyPair)).toBe(true);
    });

    it('should throw error when encrypting key without private key', async () => {
      const keyPair = await keyManager.generateKeyPair(testController, {
        type: 'signing',
      });
      delete keyPair.privateKey;

      await expect(keyManager.encryptPrivateKey(keyPair)).rejects.toThrow(DIDError);
    });

    it('should throw error when decrypting with invalid data', async () => {
      const invalidData = Buffer.from('invalid encrypted data');

      await expect(
        keyManager.decryptPrivateKey(invalidData, 'test-key')
      ).rejects.toThrow();
    });
  });

  describe('Key Storage Preparation', () => {
    it('should prepare key for storage', async () => {
      const keyPair = await keyManager.generateKeyPair(testController, {
        type: 'signing',
      });

      const purposes: KeyPurpose[] = ['authentication', 'assertionMethod'];
      const encryptedKey = await keyManager.prepareKeyForStorage(keyPair, purposes);

      expect(encryptedKey.keyId).toBe(keyPair.id);
      expect(encryptedKey.type).toBe(keyPair.type);
      expect(encryptedKey.controller).toBe(testController);
      expect(encryptedKey.publicKeyMultibase).toBe(keyPair.publicKeyMultibase);
      expect(encryptedKey.privateKeyEncrypted).toBeInstanceOf(Buffer);
      expect(encryptedKey.metadata).toBeDefined();
      expect(encryptedKey.metadata.purposes).toEqual(purposes);
      expect(encryptedKey.publicKeyJwk).toBeDefined();
    });

    it('should restore key from storage', async () => {
      const keyPair = await keyManager.generateKeyPair(testController, {
        type: 'signing',
      });

      const purposes: KeyPurpose[] = ['authentication'];
      const encryptedKey = await keyManager.prepareKeyForStorage(keyPair, purposes);
      
      const restoredKey = await keyManager.restoreKeyFromStorage(encryptedKey);

      expect(restoredKey.id).toBe(keyPair.id);
      expect(restoredKey.type).toBe(keyPair.type);
      expect(restoredKey.controller).toBe(testController);
      expect(validateKeyPair(restoredKey)).toBe(true);
    });
  });

  describe('Key Rotation', () => {
    it('should rotate a signing key', async () => {
      const oldKey = await keyManager.generateKeyPair(testController, {
        type: 'signing',
      });

      const newKey = await keyManager.rotateKey(
        testController,
        oldKey.id,
        'signing'
      );

      expect(newKey.id).not.toBe(oldKey.id);
      expect(newKey.type).toBe(oldKey.type);
      expect(newKey.controller).toBe(testController);
      expect(validateKeyPair(newKey)).toBe(true);
    });

    it('should rotate an encryption key', async () => {
      const oldKey = await keyManager.generateKeyPair(testController, {
        type: 'encryption',
      });

      const newKey = await keyManager.rotateKey(
        testController,
        oldKey.id,
        'encryption'
      );

      expect(newKey.id).not.toBe(oldKey.id);
      expect(newKey.type).toBe(oldKey.type);
      expect(validateKeyPair(newKey)).toBe(true);
    });
  });

  describe('Key Export', () => {
    it('should export public key only', async () => {
      const keyPair = await keyManager.generateKeyPair(testController, {
        type: 'signing',
      });

      const publicKey = keyManager.exportPublicKey(keyPair);

      expect(publicKey.id).toBe(keyPair.id);
      expect(publicKey.type).toBe(keyPair.type);
      expect(publicKey.publicKey).toBe(keyPair.publicKey);
      expect(publicKey).not.toHaveProperty('privateKey');
      expect(publicKey).not.toHaveProperty('privateKeyMultibase');
    });
  });

  describe('Master Key Validation', () => {
    it('should throw error for short master key', () => {
      expect(() => new KeyManager('short')).toThrow(DIDError);
    });

    it('should accept master key of minimum length', () => {
      const validKey = 'a'.repeat(32);
      expect(() => new KeyManager(validKey)).not.toThrow();
    });
  });

  describe('Cleanup', () => {
    it('should cleanup without errors', () => {
      expect(() => keyManager.cleanup()).not.toThrow();
    });
  });
});
