/**
 * Supported DID methods
 */
export type DIDMethod = 'web' | 'peer' | 'key';

/**
 * DID Document structure based on W3C DID specification
 */
export interface DIDDocument {
  '@context': string | string[];
  id: string;
  alsoKnownAs?: string[];
  controller?: string | string[];
  verificationMethod?: VerificationMethod[];
  authentication?: (string | VerificationMethod)[];
  assertionMethod?: (string | VerificationMethod)[];
  keyAgreement?: (string | VerificationMethod)[];
  capabilityInvocation?: (string | VerificationMethod)[];
  capabilityDelegation?: (string | VerificationMethod)[];
  service?: ServiceEndpoint[];
}

/**
 * Verification method in DID Document
 */
export interface VerificationMethod {
  id: string;
  type: string;
  controller: string;
  publicKeyMultibase?: string;
  publicKeyJwk?: JsonWebKey;
  publicKeyBase58?: string;
}

/**
 * Service endpoint in DID Document
 */
export interface ServiceEndpoint {
  id: string;
  type: string | string[];
  serviceEndpoint: string | string[] | Record<string, unknown>;
  description?: string;
}

/**
 * DID Resolution result
 */
export interface DIDResolutionResult {
  didDocument: DIDDocument | null;
  didResolutionMetadata: DIDResolutionMetadata;
  didDocumentMetadata: DIDDocumentMetadata;
}

/**
 * DID Resolution metadata
 */
export interface DIDResolutionMetadata {
  contentType?: string;
  error?: string;
  message?: string;
}

/**
 * DID Document metadata
 */
export interface DIDDocumentMetadata {
  created?: string;
  updated?: string;
  deactivated?: boolean;
  versionId?: string;
  nextUpdate?: string;
  nextVersionId?: string;
}

/**
 * Key pair for cryptographic operations
 */
export interface KeyPair {
  id: string;
  type: KeyType;
  controller: string;
  publicKey: Uint8Array;
  privateKey?: Uint8Array;
  publicKeyMultibase?: string;
  privateKeyMultibase?: string;
}

/**
 * Key types
 */
export type KeyType =
  | 'Ed25519VerificationKey2020'
  | 'X25519KeyAgreementKey2020'
  | 'JsonWebKey2020'
  | 'EcdsaSecp256k1VerificationKey2019';

/**
 * DID creation options
 */
export interface CreateDIDOptions {
  method: DIDMethod;
  keyType?: KeyType;
  serviceEndpoints?: ServiceEndpoint[];
  controllers?: string[];
}

/**
 * DID with keys (for storage)
 */
export interface DIDWithKeys {
  did: string;
  document: DIDDocument;
  keys: KeyPair[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * DID metadata for database storage
 */
export interface DIDMetadata {
  did: string;
  method: DIDMethod;
  status: 'active' | 'suspended' | 'revoked';
  createdAt: Date;
  updatedAt: Date;
  lastResolvedAt?: Date;
}

// filepath: /Users/stephanecanon/dbn-platform/src/types/did.types.ts
// ...existing code...
export interface JsonWebKey {
  kty: string;
  use?: string;
  key_ops?: string[];
  alg?: string;
  kid?: string;
  crv?: string;
  x?: string;
  y?: string;
  n?: string;
  e?: string;
  d?: string;
  p?: string;
  q?: string;
  dp?: string;
  dq?: string;
  qi?: string;
  oth?: unknown;
}
// ...existing code...