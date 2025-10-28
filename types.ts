import { DIDDocument, DIDMethod, ServiceEndpoint } from '@/types/did.types';
import { KeyPair } from '@/types/did.types';

/**
 * DID creation options
 */
export interface CreateDIDOptions {
  method: DIDMethod;
  serviceEndpoints?: ServiceEndpoint[];
  keys?: {
    signing?: KeyPair;
    encryption?: KeyPair;
  };
  metadata?: Record<string, unknown>;
}

/**
 * did:web specific options
 */
export interface CreateDIDWebOptions extends Omit<CreateDIDOptions, 'method'> {
  domain: string;
  path?: string;
}

/**
 * did:peer specific options
 */
export interface CreateDIDPeerOptions extends Omit<CreateDIDOptions, 'method'> {
  numalgo?: 0 | 1 | 2 | 3; // DID Peer numAlgo (0, 1, 2, or 3)
}

/**
 * DID update options
 */
export interface UpdateDIDOptions {
  serviceEndpoints?: ServiceEndpoint[];
  addKeys?: KeyPair[];
  removeKeys?: string[];
  metadata?: Record<string, unknown>;
}

/**
 * DID with metadata
 */
export interface DIDWithMetadata {
  did: string;
  document: DIDDocument;
  method: DIDMethod;
  keys: KeyPair[];
  metadata: {
    created: Date;
    updated: Date;
    version: number;
    [key: string]: unknown;
  };
}

/**
 * DID Manager interface
 */
export interface IDIDManager {
  /**
   * Create a new DID
   */
  createDID(options: CreateDIDOptions): Promise<DIDWithMetadata>;

  /**
   * Create a did:web DID
   */
  createDIDWeb(options: CreateDIDWebOptions): Promise<DIDWithMetadata>;

  /**
   * Create a did:peer DID
   */
  createDIDPeer(options: CreateDIDPeerOptions): Promise<DIDWithMetadata>;

  /**
   * Get DID by identifier
   */
  getDID(did: string): Promise<DIDWithMetadata | null>;

  /**
   * Update DID document
   */
  updateDID(did: string, options: UpdateDIDOptions): Promise<DIDWithMetadata>;

  /**
   * Deactivate DID
   */
  deactivateDID(did: string): Promise<void>;

  /**
   * List DIDs by method
   */
  listDIDs(method?: DIDMethod): Promise<DIDWithMetadata[]>;

  /**
   * Export DID document (without private keys)
   */
  exportDIDDocument(did: string): Promise<DIDDocument>;
}

/**
 * DID validation result
 */
export interface DIDValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * DID key relationship types
 */
export type DIDKeyRelationship =
  | 'authentication'
  | 'assertionMethod'
  | 'keyAgreement'
  | 'capabilityInvocation'
  | 'capabilityDelegation';
