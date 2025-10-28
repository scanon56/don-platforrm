import { DIDResolver } from '@/core/identity/DIDResolver';
import { DIDManager } from '@/core/identity/DIDManager';
import { KeyManager } from '@/core/identity/KeyManager';
import type { VerificationMethod } from '@/types/did.types';

describe('DIDResolver (SBB-03)', () => {
  let resolver: DIDResolver;
  let didManager: DIDManager;
  let keyManager: KeyManager;
  const testMasterKey = 'test-master-key-at-least-32-characters-long-for-security';

  beforeEach(() => {
    resolver = new DIDResolver();
    keyManager = new KeyManager(testMasterKey);
    didManager = new DIDManager(keyManager);
  });

  afterEach(() => {
    keyManager.cleanup();
    resolver.clearAllCache();
  });

  describe('Method Resolution', () => {
    it('should resolve did:peer', async () => {
      // Create a did:peer
      const created = await didManager.createDIDPeer({});
      
      // Resolve it
      const result = await resolver.resolve(created.did);

      expect(result.didDocument).toBeDefined();
      expect(result.didDocument?.id).toBe(created.did);
      expect(result.didResolutionMetadata.error).toBeUndefined();
    });

    it('should handle unsupported DID method', async () => {
      const result = await resolver.resolve('did:unsupported:123');

      expect(result.didDocument).toBeNull();
      expect(result.didResolutionMetadata.error).toBe('methodNotSupported');
    });

    it('should handle invalid DID format', async () => {
      const result = await resolver.resolve('not-a-did');

      expect(result.didDocument).toBeNull();
      expect(result.didResolutionMetadata.error).toBeDefined();
    });
  });

  describe('did:peer Resolution', () => {
    it('should resolve did:peer:2 correctly', async () => {
      const created = await didManager.createDIDPeer({ numalgo: 2 });
      const result = await resolver.resolve(created.did);

      expect(result.didDocument).toBeDefined();
      expect(result.didDocument?.id).toBe(created.did);
      expect(result.didDocument?.verificationMethod).toBeDefined();
      expect(result.didDocument?.verificationMethod!.length).toBeGreaterThan(0);
    });

    it('should extract verification methods from did:peer', async () => {
      const created = await didManager.createDIDPeer({});
      const result = await resolver.resolve(created.did);

      expect(result.didDocument?.verificationMethod).toHaveLength(2);
      
      // Should have Ed25519 signing key
      const signingKey = result.didDocument?.verificationMethod?.find(
        (vm: VerificationMethod) => vm.type === 'Ed25519VerificationKey2020'
      );
      expect(signingKey).toBeDefined();

      // Should have X25519 encryption key
      const encryptionKey = result.didDocument?.verificationMethod?.find(
        (vm: VerificationMethod) => vm.type === 'X25519KeyAgreementKey2020'
      );
      expect(encryptionKey).toBeDefined();
    });

    it('should extract service endpoints from did:peer', async () => {
      const service = {
        id: 'service-1',
        type: 'DIDCommMessaging',
        serviceEndpoint: 'https://example.com/didcomm',
      };

      const created = await didManager.createDIDPeer({
        serviceEndpoints: [service],
      });

      const result = await resolver.resolve(created.did);

      expect(result.didDocument?.service).toBeDefined();
      expect(result.didDocument?.service!.length).toBeGreaterThan(0);
    });

    it('should handle did:peer without service endpoints', async () => {
      const created = await didManager.createDIDPeer({});
      const result = await resolver.resolve(created.did);

      expect(result.didDocument).toBeDefined();
      // Service may or may not be defined, but should not error
    });
  });

  describe('Resolution Caching', () => {
    it('should cache resolution results by default', async () => {
      const created = await didManager.createDIDPeer({});
      
      // First resolution
      const result1 = await resolver.resolve(created.did);
      expect(result1.didDocument).toBeDefined();

      // Second resolution should come from cache
      const result2 = await resolver.resolve(created.did);
      expect(result2.didDocument).toBeDefined();
      expect(result2.didDocument?.id).toBe(result1.didDocument?.id);

      // Verify cache has the entry
      const stats = resolver.getCacheStats();
      expect(stats.size).toBe(1);
    });

    it('should not cache when caching is disabled', async () => {
      const created = await didManager.createDIDPeer({});
      
      // Resolve with caching disabled
      await resolver.resolve(created.did, { cache: false });

      // Cache should be empty
      const stats = resolver.getCacheStats();
      expect(stats.size).toBe(0);
    });

    it('should respect custom cache duration', async () => {
      const created = await didManager.createDIDPeer({});
      
      // Cache for 1 second
      await resolver.resolve(created.did, { cacheDuration: 1 });

      const stats = resolver.getCacheStats();
      expect(stats.size).toBe(1);

      // Wait for cache to expire
      await new Promise((resolve) => setTimeout(resolve, 1100));

      // Should resolve again (cache expired)
      const result = await resolver.resolve(created.did);
      expect(result.didDocument).toBeDefined();
    });

    it('should clear specific cache entry', async () => {
      const created = await didManager.createDIDPeer({});
      
      await resolver.resolve(created.did);
      expect(resolver.getCacheStats().size).toBe(1);

      resolver.clearCache(created.did);
      expect(resolver.getCacheStats().size).toBe(0);
    });

    it('should clear all cache', async () => {
      const created1 = await didManager.createDIDPeer({});
      const created2 = await didManager.createDIDPeer({});
      
      await resolver.resolve(created1.did);
      await resolver.resolve(created2.did);
      expect(resolver.getCacheStats().size).toBe(2);

      resolver.clearAllCache();
      expect(resolver.getCacheStats().size).toBe(0);
    });
  });

  describe('Batch Resolution', () => {
    it('should resolve multiple DIDs concurrently', async () => {
      const created1 = await didManager.createDIDPeer({});
      const created2 = await didManager.createDIDPeer({});
      const created3 = await didManager.createDIDPeer({});

      const results = await resolver.resolveMany([
        created1.did,
        created2.did,
        created3.did,
      ]);

      expect(results.size).toBe(3);
      expect(results.get(created1.did)?.didDocument).toBeDefined();
      expect(results.get(created2.did)?.didDocument).toBeDefined();
      expect(results.get(created3.did)?.didDocument).toBeDefined();
    });

    it('should handle mixed success and failure in batch', async () => {
      const created = await didManager.createDIDPeer({});

      const results = await resolver.resolveMany([
        created.did,
        'did:unsupported:123',
        'invalid-did',
      ]);

      expect(results.size).toBe(3);
      expect(results.get(created.did)?.didDocument).toBeDefined();
      expect(results.get('did:unsupported:123')?.didDocument).toBeNull();
      expect(results.get('invalid-did')?.didDocument).toBeNull();
    });
  });

  describe('Cache Management', () => {
    it('should provide cache statistics', async () => {
      const created1 = await didManager.createDIDPeer({});
      const created2 = await didManager.createDIDPeer({});

      await resolver.resolve(created1.did);
      await resolver.resolve(created2.did);

      const stats = resolver.getCacheStats();
      
      expect(stats.size).toBe(2);
      expect(stats.entries).toHaveLength(2);
  expect(stats.entries[0]!.did).toBeTruthy();
  expect(stats.entries[0]!.expiresAt).toBeInstanceOf(Date);
    });

    it('should cleanup expired cache entries automatically', async () => {
      const created = await didManager.createDIDPeer({});
      
      // Cache with very short duration
      await resolver.resolve(created.did, { cacheDuration: 0.1 });
      expect(resolver.getCacheStats().size).toBe(1);

      // Wait for automatic cleanup (runs every 5 minutes in production, but we test the logic)
      await new Promise((resolve) => setTimeout(resolve, 200));

      // Manually trigger cleanup (in production this happens automatically)
      resolver['cleanupCache']();

      expect(resolver.getCacheStats().size).toBe(0);
    });
  });

  describe('Resolution Metadata', () => {
    it('should include content type in metadata', async () => {
      const created = await didManager.createDIDPeer({});
      const result = await resolver.resolve(created.did);

      expect(result.didResolutionMetadata.contentType).toBe('application/did+json');
    });

    it('should include error in metadata for failed resolutions', async () => {
      const result = await resolver.resolve('did:unsupported:123');

      expect(result.didResolutionMetadata.error).toBe('methodNotSupported');
      expect(result.didResolutionMetadata.message).toBeTruthy();
    });
  });

  describe('DID Document Validation', () => {
    it('should resolve to valid DID document structure', async () => {
      const created = await didManager.createDIDPeer({});
      const result = await resolver.resolve(created.did);

      const doc = result.didDocument;
      expect(doc).toBeDefined();
      expect(doc?.['@context']).toBeDefined();
      expect(doc?.id).toBe(created.did);
      expect(doc?.verificationMethod).toBeInstanceOf(Array);
    });

    it('should have consistent verification method IDs', async () => {
      const created = await didManager.createDIDPeer({});
      const result = await resolver.resolve(created.did);

      const vms = result.didDocument?.verificationMethod || [];
      
      for (const vm of vms) {
        expect(vm.id).toContain(created.did);
        expect(vm.controller).toBe(created.did);
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle resolution errors gracefully', async () => {
      const result = await resolver.resolve('did:peer:invalid-format');

      expect(result.didDocument).toBeNull();
      expect(result.didResolutionMetadata.error).toBeDefined();
    });

    it('should not throw on resolution failure', async () => {
      await expect(
        resolver.resolve('did:malformed')
      ).resolves.toBeDefined();
    });
  });
});
