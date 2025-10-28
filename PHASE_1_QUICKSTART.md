# Phase 1 Quick Start Guide

## 🚀 Getting Started with Phase 1 Components

Phase 1 adds cryptographic key management, DID creation, and DID resolution capabilities.

## Prerequisites

```bash
# Ensure Phase 0 setup is complete
npm install
cp .env.example .env
docker-compose up -d
```

## 1. Run Database Migrations

```bash
# Run the new migrations
npm run db:migrate

# Verify migration
docker exec -it dbn-postgres psql -U dbn_user -d dbn_platform -c "\dt"
```

You should see tables: `keys`, `dids`, `did_keys`, `did_resolution_cache`, `did_service_endpoints`

## 2. Test the Implementation

```bash
# Run Phase 1 tests
npm test KeyManager
npm test DIDManager
npm test DIDResolver

# Or run all tests
npm test
```

Expected: **70 tests pass** ✅

## 3. Use the Components

### Key Manager Example

```typescript
import { getKeyManager } from '@/core/identity/KeyManager';

const keyManager = getKeyManager();

// Generate keys
const signingKey = await keyManager.generateKeyPair('did:web:example.com', {
  type: 'signing',
  purposes: ['authentication'],
});

// Encrypt for storage
const encrypted = await keyManager.prepareKeyForStorage(signingKey, ['authentication']);

console.log('Key ID:', encrypted.keyId);
console.log('Public Key:', encrypted.publicKeyMultibase);
```

### DID Manager Example

```typescript
import { getDIDManager } from '@/core/identity/DIDManager';

const didManager = getDIDManager();

// Create did:web
const webDID = await didManager.createDIDWeb({
  domain: 'example.com',
});

console.log('Created DID:', webDID.did);
console.log('DID Document:', webDID.document);

// Create did:peer
const peerDID = await didManager.createDIDPeer({
  numalgo: 2,
});

console.log('Created DID:', peerDID.did);
```

### DID Resolver Example

```typescript
import { getDIDResolver } from '@/core/identity/DIDResolver';

const resolver = getDIDResolver();

// Resolve did:peer (works immediately)
const result = await resolver.resolve('did:peer:2.Ez...');

if (result.didDocument) {
  console.log('Resolved:', result.didDocument.id);
  console.log('Keys:', result.didDocument.verificationMethod);
}

// Check cache
console.log('Cache size:', resolver.getCacheStats().size);
```

## 4. Common Workflows

### Workflow 1: Create a DID with Keys

```typescript
import { getDIDManager } from '@/core/identity/DIDManager';
import { getKeyRepository } from '@/repositories/identity/KeyRepository';

const didManager = getDIDManager();
const keyRepo = getKeyRepository();

// 1. Create DID (automatically generates keys)
const did = await didManager.createDIDWeb({
  domain: 'mycompany.com',
  serviceEndpoints: [{
    id: 'didcomm',
    type: 'DIDCommMessaging',
    serviceEndpoint: 'https://mycompany.com/didcomm',
  }],
});

// 2. Store keys in database
for (const key of did.keys) {
  const encryptedKey = await keyManager.prepareKeyForStorage(key, ['authentication']);
  await keyRepo.create(encryptedKey);
}

console.log('DID created:', did.did);
console.log('Keys stored:', did.keys.length);
```

### Workflow 2: Resolve and Verify a DID

```typescript
import { getDIDResolver } from '@/core/identity/DIDResolver';

const resolver = getDIDResolver();

// Resolve the DID
const result = await resolver.resolve('did:peer:2.Ez...');

if (!result.didDocument) {
  console.error('Resolution failed:', result.didResolutionMetadata.error);
  return;
}

// Verify structure
const doc = result.didDocument;
console.log('DID:', doc.id);
console.log('Verification Methods:', doc.verificationMethod?.length);
console.log('Authentication Keys:', doc.authentication?.length);
console.log('Key Agreement Keys:', doc.keyAgreement?.length);
```

### Workflow 3: Key Rotation

```typescript
import { getKeyManager } from '@/core/identity/KeyManager';

const keyManager = getKeyManager();
const did = 'did:web:example.com';

// Rotate a signing key
const oldKeyId = 'key-1';
const newKey = await keyManager.rotateKey(did, oldKeyId, 'signing');

console.log('Old Key:', oldKeyId);
console.log('New Key:', newKey.id);

// Store new key and deactivate old key (implementation needed)
```

## 5. API Integration (Coming Next)

Phase 2 will add REST API endpoints:

```bash
# Create DID (future)
POST /api/v1/dids
{
  "method": "web",
  "domain": "example.com"
}

# Resolve DID (future)
GET /api/v1/dids/resolve?did=did:peer:2.Ez...

# List DIDs (future)
GET /api/v1/dids
```

## 6. Troubleshooting

### Migration Issues

```bash
# Check if migrations ran
docker exec -it dbn-postgres psql -U dbn_user -d dbn_platform -c "SELECT * FROM migrations;"

# Rollback if needed
tsx src/database/migrations/run-migrations.ts down

# Re-run
npm run db:migrate
```

### Key Manager Issues

```bash
# Ensure master key is set in .env
ENCRYPTION_KEY=your-32-character-key-here

# Test key generation
npm test KeyManager
```

### DID Resolution Issues

```bash
# Test resolver
npm test DIDResolver

# Check cache
const stats = resolver.getCacheStats();
console.log(stats);

# Clear cache
resolver.clearAllCache();
```

## 7. Configuration

Key environment variables for Phase 1:

```bash
# .env
ENCRYPTION_KEY=your-32-byte-encryption-key-here-change-this
DID_WEB_DOMAIN=localhost:3000
DID_KEY_STORAGE_PATH=./storage/keys
```

## 8. Security Checklist

Before production:

- [ ] Generate strong `ENCRYPTION_KEY` (32+ characters)
- [ ] Secure key storage directory permissions
- [ ] Enable database encryption at rest
- [ ] Set up key backup procedures
- [ ] Configure key rotation policies
- [ ] Review and audit key access logs

## 9. Testing Different Scenarios

### Test 1: Basic Key Generation

```typescript
import { getKeyManager } from '@/core/identity/KeyManager';

const keyManager = getKeyManager();
const key = await keyManager.generateKeyPair('did:web:test.com', {
  type: 'signing',
});

console.log('✅ Key generated:', key.id);
console.log('✅ Type:', key.type);
console.log('✅ Valid:', validateKeyPair(key));
```

### Test 2: DID Creation

```typescript
import { getDIDManager } from '@/core/identity/DIDManager';

const didManager = getDIDManager();

// Test did:web
const webDID = await didManager.createDIDWeb({
  domain: 'example.com',
  path: '/users/alice',
});
console.log('✅ did:web created:', webDID.did);

// Test did:peer
const peerDID = await didManager.createDIDPeer({});
console.log('✅ did:peer created:', peerDID.did);
```

### Test 3: Resolution

```typescript
import { getDIDResolver } from '@/core/identity/DIDResolver';
import { getDIDManager } from '@/core/identity/DIDManager';

const resolver = getDIDResolver();
const didManager = getDIDManager();

// Create and resolve
const created = await didManager.createDIDPeer({});
const resolved = await resolver.resolve(created.did);

console.log('✅ DID resolved:', resolved.didDocument?.id);
console.log('✅ From cache:', resolver.getCacheStats().size > 0);
```

## 10. Performance Tips

### Key Generation
- Generate keys asynchronously for bulk operations
- Reuse KeyManager instance (singleton)

### DID Resolution
- Enable caching for frequently accessed DIDs
- Use batch resolution for multiple DIDs
- Set appropriate cache durations

### Database Operations
- Use transactions for related operations
- Create indexes on frequently queried fields
- Monitor connection pool usage

## 11. Common Patterns

### Pattern 1: Singleton Usage

```typescript
// ✅ Good - Use singletons
import { getKeyManager, getDIDManager, getDIDResolver } from '@/core/identity';

const keyManager = getKeyManager();
const didManager = getDIDManager();
const resolver = getDIDResolver();
```

### Pattern 2: Error Handling

```typescript
import { DIDError } from '@/utils/errors/AppError';

try {
  const did = await didManager.createDIDWeb({ domain: 'example.com' });
} catch (error) {
  if (error instanceof DIDError) {
    console.error('DID error:', error.code, error.message);
  } else {
    console.error('Unexpected error:', error);
  }
}
```

### Pattern 3: Key Storage

```typescript
// Always encrypt before storing
const keyPair = await keyManager.generateKeyPair('did:web:example.com', {
  type: 'signing',
});

const encrypted = await keyManager.prepareKeyForStorage(keyPair, ['authentication']);
await keyRepo.create(encrypted);

// Never store unencrypted private keys!
```

## 12. Next Steps

After mastering Phase 1:

1. **Implement DID Repository** - Add persistence for DIDs
2. **Add REST API Endpoints** - Expose functionality via HTTP
3. **Integrate with DIDComm** - Enable messaging
4. **Add Credential Support** - Issue and verify VCs

## 13. Resources

### Documentation
- [PHASE_1_COMPLETE.md](./PHASE_1_COMPLETE.md) - Complete implementation details
- [KeyManager.ts](./src/core/identity/KeyManager.ts) - Key management source
- [DIDManager.ts](./src/core/identity/DIDManager.ts) - DID management source
- [DIDResolver.ts](./src/core/identity/DIDResolver.ts) - DID resolution source

### Standards
- [W3C DID Core](https://www.w3.org/TR/did-core/)
- [did:web Method](https://w3c-ccg.github.io/did-method-web/)
- [did:peer Method](https://identity.foundation/peer-did-method-spec/)

### Tests
- [KeyManager.test.ts](./tests/unit/core/identity/KeyManager.test.ts)
- [DIDManager.test.ts](./tests/unit/core/identity/DIDManager.test.ts)
- [DIDResolver.test.ts](./tests/unit/core/identity/DIDResolver.test.ts)

---

**Questions?** Check the test files for comprehensive usage examples!

**Ready for Phase 2?** Implement DID Repository and REST API!
