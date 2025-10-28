import { DIDManager } from '@/core/identity/DIDManager';
import { KeyManager } from '@/core/identity/KeyManager';
import { DIDError } from '@/utils/errors/AppError';

describe('DIDManager (SBB-01)', () => {
  let didManager: DIDManager;
  let keyManager: KeyManager;
  const testMasterKey = 'test-master-key-at-least-32-characters-long-for-security';

  beforeEach(() => {
    keyManager = new KeyManager(testMasterKey);
    didManager = new DIDManager(keyManager);
  });

  afterEach(() => {
    keyManager.cleanup();
  });

  describe('DID:Web Creation', () => {
    it('should create a did:web with domain only', async () => {
      const result = await didManager.createDIDWeb({
        domain: 'example.com',
      });

      expect(result.did).toBe('did:web:example.com');
      expect(result.method).toBe('web');
      expect(result.document).toBeDefined();
      expect(result.document.id).toBe('did:web:example.com');
  expect(result.keys).toHaveLength(2); // signing + encryption
  expect(result.metadata['domain']).toBe('example.com');
    });

    it('should create a did:web with domain and path', async () => {
      const result = await didManager.createDIDWeb({
        domain: 'example.com',
        path: '/users/alice',
      });

      expect(result.did).toBe('did:web:example.com:users:alice');
  expect(result.document.id).toBe('did:web:example.com:users:alice');
  expect(result.metadata['path']).toBe('/users/alice');
    });

    it('should normalize domain with protocol', async () => {
      const result = await didManager.createDIDWeb({
        domain: 'https://example.com',
      });

      expect(result.did).toBe('did:web:example.com');
    });

    it('should handle domain with port', async () => {
      const result = await didManager.createDIDWeb({
        domain: 'example.com:3000',
      });

      expect(result.did).toBe('did:web:example.com%3A3000');
    });

    it('should create valid DID document structure', async () => {
      const result = await didManager.createDIDWeb({
        domain: 'example.com',
      });

      const doc = result.document;
      
      expect(doc['@context']).toContain('https://www.w3.org/ns/did/v1');
      expect(doc.verificationMethod).toBeDefined();
      expect(doc.verificationMethod!.length).toBeGreaterThan(0);
      expect(doc.authentication).toBeDefined();
      expect(doc.assertionMethod).toBeDefined();
      expect(doc.keyAgreement).toBeDefined();
      expect(doc.capabilityInvocation).toBeDefined();
      expect(doc.capabilityDelegation).toBeDefined();
    });

    it('should include service endpoints if provided', async () => {
      const serviceEndpoint = {
        id: 'didcomm',
        type: 'DIDCommMessaging',
        serviceEndpoint: 'https://example.com/didcomm',
      };

      const result = await didManager.createDIDWeb({
        domain: 'example.com',
        serviceEndpoints: [serviceEndpoint],
      });

  expect(result.document.service).toBeDefined();
  const services = result.document.service!;
  expect(services).toHaveLength(1);
  expect(services[0]!.type).toBe('DIDCommMessaging');
    });

    it('should use provided keys if given', async () => {
      const customKeys = await keyManager.generateKeySet('did:web:example.com');

      const result = await didManager.createDIDWeb({
        domain: 'example.com',
        keys: { signing: customKeys.signingKey, encryption: customKeys.encryptionKey },
      });

  expect(result.keys[0]!.id).toBe(customKeys.signingKey.id);
  expect(result.keys[1]!.id).toBe(customKeys.encryptionKey.id);
    });

    it('should accept loose key set shape { signing; encryption }', async () => {
      const strict = await keyManager.generateKeySet('did:web:example.com');

      const loose = { signing: strict.signingKey, encryption: strict.encryptionKey };

      const result = await didManager.createDIDWeb({
        domain: 'example.com',
        keys: loose as any,
      });

  expect(result.keys[0]!.id).toBe(strict.signingKey.id);
  expect(result.keys[1]!.id).toBe(strict.encryptionKey.id);
      // Controllers should be set to did:web:example.com
  expect(result.keys[0]!.controller).toBe('did:web:example.com');
  expect(result.keys[1]!.controller).toBe('did:web:example.com');
    });
  });

  describe('DID:Peer Creation', () => {
    it('should create a did:peer with numalgo 2', async () => {
      const result = await didManager.createDIDPeer({
        numalgo: 2,
      });

      expect(result.did).toMatch(/^did:peer:2\./);
      expect(result.method).toBe('peer');
      expect(result.document).toBeDefined();
      expect(result.document.id).toBe(result.did);
  expect(result.keys).toHaveLength(2);
  expect(result.metadata['numalgo']).toBe(2);
    });

    it('should create did:peer with default numalgo 2', async () => {
      const result = await didManager.createDIDPeer({});

      expect(result.did).toMatch(/^did:peer:2\./);
    });

    it('should create valid did:peer document structure', async () => {
      const result = await didManager.createDIDPeer({});

      const doc = result.document;
      
      expect(doc.verificationMethod).toBeDefined();
      expect(doc.verificationMethod!.length).toBe(2); // signing + encryption
      expect(doc.authentication).toBeDefined();
      expect(doc.keyAgreement).toBeDefined();
    });

    it('should include service endpoints in did:peer', async () => {
      const serviceEndpoint = {
        id: 'didcomm',
        type: 'DIDCommMessaging',
        serviceEndpoint: 'https://example.com/didcomm',
      };

      const result = await didManager.createDIDPeer({
        serviceEndpoints: [serviceEndpoint],
      });

      // Service should be encoded in the DID itself
      expect(result.did).toContain('.S'); // Service marker
      expect(result.document.service).toBeDefined();
    });

    it('should update key controllers to actual DID', async () => {
      const result = await didManager.createDIDPeer({});

      for (const key of result.keys) {
        expect(key.controller).toBe(result.did);
      }
    });

    it('should accept loose key set shape for did:peer', async () => {
      const strict = await keyManager.generateKeySet('did:peer:placeholder');
      const loose = { signing: strict.signingKey, encryption: strict.encryptionKey };

      const result = await didManager.createDIDPeer({ keys: loose as any });

      expect(result.did).toMatch(/^did:peer:2\./);
      expect(result.keys).toHaveLength(2);
  expect(result.keys[0]!.id).toBe(strict.signingKey.id);
  expect(result.keys[1]!.id).toBe(strict.encryptionKey.id);
      // After construction, controllers should be updated to actual DID
      for (const key of result.keys) {
        expect(key.controller).toBe(result.did);
      }
    });
  });

  describe('Generic DID Creation', () => {
    it('should create did:web via generic method', async () => {
      const result = await didManager.createDID({
        method: 'web',
        domain: 'example.com',
      } as any);

      expect(result.did).toMatch(/^did:web:/);
      expect(result.method).toBe('web');
    });

    it('should create did:peer via generic method', async () => {
      const result = await didManager.createDID({
        method: 'peer',
      });

      expect(result.did).toMatch(/^did:peer:/);
      expect(result.method).toBe('peer');
    });

    it('should throw error for unsupported method', async () => {
      await expect(
        didManager.createDID({
          method: 'unsupported' as any,
        })
      ).rejects.toThrow(DIDError);
    });
  });

  describe('DID Parsing', () => {
    it('should parse did:web correctly', () => {
      const parsed = didManager.parseDID('did:web:example.com');

      expect(parsed.method).toBe('web');
      expect(parsed.methodId).toBe('example.com');
    });

    it('should parse did:peer correctly', () => {
      const parsed = didManager.parseDID('did:peer:2.Ez6LSghwSE437wnDE1pt3X6hVDUQzSjsHzinpX3XFvMjRAm7y');

      expect(parsed.method).toBe('peer');
      expect(parsed.methodId).toMatch(/^2\./);
    });

    it('should parse DID with fragment', () => {
      const parsed = didManager.parseDID('did:web:example.com#key-1');

      expect(parsed.method).toBe('web');
      expect(parsed.methodId).toBe('example.com');
      expect(parsed.fragment).toBe('key-1');
    });

    it('should parse DID with path', () => {
      const parsed = didManager.parseDID('did:web:example.com:users:alice/profile');

      expect(parsed.method).toBe('web');
      expect(parsed.methodId).toBe('example.com:users:alice');
      expect(parsed.path).toBe('/profile');
    });

    it('should throw error for invalid DID format', () => {
      expect(() => didManager.parseDID('not-a-did')).toThrow(DIDError);
    });

    it('should parse DID parameters, path and fragment', () => {
      const parsed = didManager.parseDID('did:web:example.com;versionId=1;ref=test/users/alice#key-1');

      expect(parsed.method).toBe('web');
      expect(parsed.methodId).toBe('example.com');
      expect(parsed.params).toEqual({ versionId: '1', ref: 'test' });
      expect(parsed.path).toBe('/users/alice');
      expect(parsed.fragment).toBe('key-1');
    });
  });

  describe('DID Service Endpoints', () => {
    it('should create default DIDComm service endpoint', () => {
      const service = didManager.createDIDCommServiceEndpoint('did:web:example.com');

      expect(service.id).toBe('did:web:example.com#didcomm');
      expect(service.type).toBe('DIDCommMessaging');
      expect(service.serviceEndpoint).toBeTruthy();
    });

    it('should create DIDComm service with custom endpoint', () => {
      const customEndpoint = 'https://custom.example.com/messages';
      const service = didManager.createDIDCommServiceEndpoint(
        'did:web:example.com',
        customEndpoint
      );

      expect(service.serviceEndpoint).toBe(customEndpoint);
    });
  });

  describe('DID Document Validation', () => {
    it('should validate correct DID document', async () => {
      const result = await didManager.createDIDWeb({
        domain: 'example.com',
      });

      // If creation succeeds, validation passed
      expect(result.document).toBeDefined();
    });

    it('should have verification methods with correct structure', async () => {
      const result = await didManager.createDIDWeb({
        domain: 'example.com',
      });

      for (const vm of result.document.verificationMethod!) {
        expect(vm.id).toBeTruthy();
        expect(vm.type).toBeTruthy();
        expect(vm.controller).toBe(result.did);
        expect(vm.publicKeyMultibase).toBeTruthy();
      }
    });

    it('should have proper key relationships', async () => {
      const result = await didManager.createDIDWeb({
        domain: 'example.com',
      });

  const auth = result.document.authentication!;
  const ka = result.document.keyAgreement!;
  const am = result.document.assertionMethod!;
  expect(auth).toHaveLength(1);
  expect(ka).toHaveLength(1);
  expect(am).toHaveLength(1);
    });
  });

  describe('Not Yet Implemented Methods', () => {
    it('should throw for getDID', async () => {
      await expect(
        didManager.getDID('did:web:example.com')
      ).rejects.toThrow('NOT_IMPLEMENTED');
    });

    it('should throw for updateDID', async () => {
      await expect(
        didManager.updateDID('did:web:example.com', {})
      ).rejects.toThrow('NOT_IMPLEMENTED');
    });

    it('should throw for deactivateDID', async () => {
      await expect(
        didManager.deactivateDID('did:web:example.com')
      ).rejects.toThrow('NOT_IMPLEMENTED');
    });

    it('should throw for listDIDs', async () => {
      await expect(
        didManager.listDIDs()
      ).rejects.toThrow('NOT_IMPLEMENTED');
    });
  });
});
