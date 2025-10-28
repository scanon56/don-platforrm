import { DIDDocument, DIDMethod, KeyPair, ServiceEndpoint, VerificationMethod } from '@/types/did.types';
import {
  CreateDIDOptions,
  CreateDIDWebOptions,
  CreateDIDPeerOptions,
  UpdateDIDOptions,
  DIDWithMetadata,
  IDIDManager,
} from './types';
import { KeyManager, getKeyManager } from './KeyManager';
import { DIDError } from '@/utils/errors/AppError';
import logger from '@/utils/logger/logger';
import config from '@/config/app.config';

/**
 * SBB-01: DID Manager
 * 
 * Handles creation and management of Decentralized Identifiers (DIDs).
 * Supports did:web and did:peer methods.
 */
export class DIDManager implements IDIDManager {
  private keyManager: KeyManager;

  constructor(keyManager?: KeyManager) {
    this.keyManager = keyManager || getKeyManager();
  }

  /**
   * Create a new DID based on method
   */
  async createDID(options: CreateDIDOptions): Promise<DIDWithMetadata> {
    switch (options.method) {
      case 'web':
        if (!('domain' in options)) {
          throw new DIDError('Domain required for did:web', 'MISSING_DOMAIN');
        }
        return this.createDIDWeb(options as CreateDIDWebOptions);
      
      case 'peer':
        return this.createDIDPeer(options as CreateDIDPeerOptions);
      
      default:
        throw new DIDError(
          `Unsupported DID method: ${options.method}`,
          'UNSUPPORTED_METHOD'
        );
    }
  }

  /**
   * Create a did:web DID
   * Format: did:web:domain.com or did:web:domain.com:path:to:did
   */
  async createDIDWeb(options: CreateDIDWebOptions): Promise<DIDWithMetadata> {
    try {
      const { domain, path, serviceEndpoints = [], keys, metadata = {} } = options;

      // Construct did:web identifier
      const did = this.constructDIDWeb(domain, path);

      logger.info('Creating did:web', { did, domain, path });

  // Generate or use provided keys
  const rawKeySet = keys || (await this.keyManager.generateKeySet(did));

  // Normalize possible shapes to { signingKey; encryptionKey }
  const keySet = this.normalizeKeySet(rawKeySet);

      // Build DID document
      const document = this.buildDIDDocument(did, keySet, serviceEndpoints);

      // Validate DID document
      this.validateDIDDocument(document);

      const didWithMetadata: DIDWithMetadata = {
        did,
        document,
        method: 'web',
  keys: [keySet.signingKey, keySet.encryptionKey],
        metadata: {
          created: new Date(),
          updated: new Date(),
          version: 1,
          domain,
          path,
          ...metadata,
        },
      };

      logger.info('Created did:web successfully', { did });
      return didWithMetadata;
    } catch (error) {
      logger.error('Failed to create did:web', { error, options });
      throw error;
    }
  }

  /**
   * Create a did:peer DID
   * Format: did:peer:2.Ez...Vm (numalgo 2 - most common)
   */
  async createDIDPeer(options: CreateDIDPeerOptions): Promise<DIDWithMetadata> {
    try {
      const { numalgo = 2, serviceEndpoints = [], keys, metadata = {} } = options;

      logger.info('Creating did:peer', { numalgo });

  // Generate keys if not provided
  const rawKeySet = keys || (await this.keyManager.generateKeySet('did:peer:placeholder'));
  const keySet = this.normalizeKeySet(rawKeySet);

      // Build DID identifier based on numalgo
      const did = await this.constructDIDPeer(numalgo, keySet, serviceEndpoints);

      // Update key controllers to the actual DID
      keySet.signingKey.controller = did;
      keySet.encryptionKey.controller = did;

      // Build DID document
      const document = this.buildDIDDocument(did, keySet, serviceEndpoints);

      // Validate DID document
      this.validateDIDDocument(document);

      const didWithMetadata: DIDWithMetadata = {
        did,
        document,
        method: 'peer',
        keys: [keySet.signingKey, keySet.encryptionKey],
        metadata: {
          created: new Date(),
          updated: new Date(),
          version: 1,
          numalgo,
          ...metadata,
        },
      };

      logger.info('Created did:peer successfully', { did });
      return didWithMetadata;
    } catch (error) {
      logger.error('Failed to create did:peer', { error, options });
      throw error;
    }
  }

  /**
   * Construct did:web identifier
   */
  private constructDIDWeb(domain: string, path?: string): string {
    // Remove protocol and normalize domain
    const normalizedDomain = domain
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '')
      .replace(/:/g, '%3A');

    if (path) {
      // Remove leading/trailing slashes and join with colons
      const normalizedPath = path
        .replace(/^\/|\/$/g, '')
        .split('/')
        .join(':');
      return `did:web:${normalizedDomain}:${normalizedPath}`;
    }

    return `did:web:${normalizedDomain}`;
  }

  /**
   * Construct did:peer identifier
   * Currently implements numalgo 2 (most common)
   */
  private async constructDIDPeer(
    numalgo: number,
    keySet: { signingKey: KeyPair; encryptionKey: KeyPair },
    serviceEndpoints: ServiceEndpoint[]
  ): Promise<string> {
    if (numalgo !== 2) {
      throw new DIDError(
        `DID Peer numalgo ${numalgo} not yet implemented`,
        'UNSUPPORTED_NUMALGO'
      );
    }

    // Numalgo 2: did:peer:2.Ez...Vm
    // Format: did:peer:2.<encnumbasis>.<signumbasis>
    
    const elements: string[] = [];

    // Add encryption key (E for encryption)
    const encKeyMultibase = keySet.encryptionKey.publicKeyMultibase!;
    elements.push(`E${encKeyMultibase}`);

    // Add signing key (V for verification)
    const signKeyMultibase = keySet.signingKey.publicKeyMultibase!;
    elements.push(`V${signKeyMultibase}`);

    // Add service endpoints if any (S for service)
    for (const service of serviceEndpoints) {
      const serviceJson = JSON.stringify({
        t: service.type,
        s: service.serviceEndpoint,
      });
      const serviceEncoded = Buffer.from(serviceJson).toString('base64url');
      elements.push(`S${serviceEncoded}`);
    }

    // Construct the DID
    const did = `did:peer:2.${elements.join('.')}`;

    return did;
  }

  /**
   * Build DID document from keys and services
   */
  private buildDIDDocument(
    did: string,
    keySet: { signingKey: KeyPair; encryptionKey: KeyPair },
    serviceEndpoints: ServiceEndpoint[]
  ): DIDDocument {
    const { signingKey, encryptionKey } = keySet;

    // Build verification methods
    const verificationMethods: VerificationMethod[] = [
      {
        id: `${did}#${signingKey.id}`,
        type: signingKey.type,
        controller: did,
        publicKeyMultibase: signingKey.publicKeyMultibase!,
      },
      {
        id: `${did}#${encryptionKey.id}`,
        type: encryptionKey.type,
        controller: did,
        publicKeyMultibase: encryptionKey.publicKeyMultibase!,
      },
    ];

    // Build DID document
    const document: DIDDocument = {
      '@context': [
        'https://www.w3.org/ns/did/v1',
        'https://w3id.org/security/suites/ed25519-2020/v1',
        'https://w3id.org/security/suites/x25519-2020/v1',
      ],
      id: did,
      verificationMethod: verificationMethods,
      authentication: [`${did}#${signingKey.id}`],
      assertionMethod: [`${did}#${signingKey.id}`],
      keyAgreement: [`${did}#${encryptionKey.id}`],
      capabilityInvocation: [`${did}#${signingKey.id}`],
      capabilityDelegation: [`${did}#${signingKey.id}`],
    };

    // Add service endpoints if any
    if (serviceEndpoints.length > 0) {
      document.service = serviceEndpoints.map((service) => ({
        ...service,
        id: service.id.startsWith(did) ? service.id : `${did}#${service.id}`,
      }));
    }

    return document;
  }

  /**
   * Normalize various key set shapes into strict { signingKey; encryptionKey }
   */
  private normalizeKeySet(
    keys:
      | { signingKey: KeyPair; encryptionKey: KeyPair }
      | { signing?: KeyPair; encryption?: KeyPair }
  ): { signingKey: KeyPair; encryptionKey: KeyPair } {
    if ('signingKey' in keys && 'encryptionKey' in keys && keys.signingKey && keys.encryptionKey) {
      return keys;
    }
    const signing = (keys as { signing?: KeyPair }).signing;
    const encryption = (keys as { encryption?: KeyPair }).encryption;
    if (signing && encryption) {
      return { signingKey: signing, encryptionKey: encryption };
    }
    throw new DIDError('Missing signing or encryption key for DID operations', 'INVALID_KEYS');
  }

  /**
   * Validate DID document structure
   */
  private validateDIDDocument(document: DIDDocument): void {
    if (!document.id) {
      throw new DIDError('DID document missing id', 'INVALID_DID_DOCUMENT');
    }

    if (!document.id.startsWith('did:')) {
      throw new DIDError('Invalid DID format', 'INVALID_DID_FORMAT');
    }

    if (!document.verificationMethod || document.verificationMethod.length === 0) {
      throw new DIDError(
        'DID document must have at least one verification method',
        'INVALID_DID_DOCUMENT'
      );
    }

    // Validate that all verification methods have required fields
    for (const vm of document.verificationMethod) {
      if (!vm.id || !vm.type || !vm.controller) {
        throw new DIDError(
          'Verification method missing required fields',
          'INVALID_VERIFICATION_METHOD'
        );
      }

      if (!vm.publicKeyMultibase && !vm.publicKeyJwk && !vm.publicKeyBase58) {
        throw new DIDError(
          'Verification method must have public key material',
          'INVALID_VERIFICATION_METHOD'
        );
      }
    }

    logger.debug('DID document validation passed', { did: document.id });
  }

  /**
   * Get DID by identifier (stub - needs repository integration)
   */
  async getDID(did: string): Promise<DIDWithMetadata | null> {
    // TODO: Implement with DID repository
    logger.warn('getDID not yet implemented', { did });
    throw new DIDError('getDID - NOT_IMPLEMENTED', 'NOT_IMPLEMENTED');
  }

  /**
   * Update DID document (stub)
   */
  async updateDID(did: string, options: UpdateDIDOptions): Promise<DIDWithMetadata> {
    // TODO: Implement with DID repository
    logger.warn('updateDID not yet implemented', { did, options });
    throw new DIDError('updateDID - NOT_IMPLEMENTED', 'NOT_IMPLEMENTED');
  }

  /**
   * Deactivate DID (stub)
   */
  async deactivateDID(did: string): Promise<void> {
    // TODO: Implement with DID repository
    logger.warn('deactivateDID not yet implemented', { did });
    throw new DIDError('deactivateDID - NOT_IMPLEMENTED', 'NOT_IMPLEMENTED');
  }

  /**
   * List DIDs (stub)
   */
  async listDIDs(method?: DIDMethod): Promise<DIDWithMetadata[]> {
    // TODO: Implement with DID repository
    logger.warn('listDIDs not yet implemented', { method });
    throw new DIDError('listDIDs - NOT_IMPLEMENTED', 'NOT_IMPLEMENTED');
  }

  /**
   * Export DID document without private keys
   */
  async exportDIDDocument(did: string): Promise<DIDDocument> {
    const didWithMetadata = await this.getDID(did);
    
    if (!didWithMetadata) {
      throw new DIDError(`DID not found: ${did}`, 'DID_NOT_FOUND');
    }

    return didWithMetadata.document;
  }

  /**
   * Parse DID into components
   */
  parseDID(did: string): {
    method: string;
    methodId: string;
    params?: Record<string, string>;
    path?: string;
    fragment?: string;
  } {
    // Format: did:method:method-id[;params][/path][#fragment]
    const didRegex = /^did:([a-z0-9]+):([^;/?#]+)(;[^/?#]*)?(\/[^#]*)?(#.*)?$/;
    const match = did.match(didRegex);

    if (!match) {
      throw new DIDError(`Invalid DID format: ${did}`, 'INVALID_DID_FORMAT');
    }

  const method = match[1]!;
  const methodId = match[2]!;
  const paramsStr = match[3];
  const path = match[4];
  const fragment = match[5];

    const params: Record<string, string> = {};
    if (paramsStr) {
      paramsStr
        .slice(1) // Remove leading ';'
        .split(';')
        .forEach((param) => {
          const [key, value] = param.split('=');
          if (key) params[key] = value || '';
        });
    }

    return {
      method,
      methodId,
      params: Object.keys(params).length > 0 ? params : undefined,
      path: path || undefined,
      fragment: fragment?.slice(1) || undefined, // Remove '#'
    };
  }

  /**
   * Generate a default DIDComm service endpoint
   */
  createDIDCommServiceEndpoint(did: string, endpoint?: string): ServiceEndpoint {
    return {
      id: `${did}#didcomm`,
      type: 'DIDCommMessaging',
      serviceEndpoint: endpoint || config.didcomm.serviceEndpoint,
    };
  }
}

// Singleton instance
let didManagerInstance: DIDManager | null = null;

/**
 * Get DID Manager singleton instance
 */
export function getDIDManager(): DIDManager {
  if (!didManagerInstance) {
    didManagerInstance = new DIDManager();
  }
  return didManagerInstance;
}

/**
 * Create a new DID Manager instance
 */
export function createDIDManager(keyManager?: KeyManager): DIDManager {
  return new DIDManager(keyManager);
}
