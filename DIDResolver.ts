import { DIDDocument, DIDResolutionResult } from '@/types/did.types';
import logger from '@/utils/logger/logger';
import { DIDResolutionError } from '@/utils/errors/AppError';
import fetch from 'node-fetch';

/**
 * DID Resolver options
 */
export interface ResolverOptions {
  accept?: string;
  cache?: boolean;
  cacheDuration?: number; // in seconds
}

/**
 * Resolver for specific DID method
 */
export interface MethodResolver {
  method: string;
  resolve(did: string, options?: ResolverOptions): Promise<DIDResolutionResult>;
}

/**
 * SBB-03: DID Resolver
 * 
 * Resolves DIDs to DID Documents.
 * Supports did:web and did:peer methods with caching.
 */
export class DIDResolver {
  private resolvers: Map<string, MethodResolver>;
  private cache: Map<string, { result: DIDResolutionResult; expiresAt: number }>;
  private defaultCacheDuration: number = 3600; // 1 hour in seconds

  constructor() {
    this.resolvers = new Map();
    this.cache = new Map();

    // Register built-in resolvers
    this.registerResolver(new DIDWebResolver());
    this.registerResolver(new DIDPeerResolver());

    // Start cache cleanup interval (every 5 minutes)
    setInterval(() => this.cleanupCache(), 5 * 60 * 1000);
  }

  /**
   * Register a resolver for a specific DID method
   */
  registerResolver(resolver: MethodResolver): void {
    this.resolvers.set(resolver.method, resolver);
    logger.info('Registered DID resolver', { method: resolver.method });
  }

  /**
   * Resolve a DID to a DID Document
   */
  async resolve(did: string, options: ResolverOptions = {}): Promise<DIDResolutionResult> {
    try {
      logger.debug('Resolving DID', { did, options });

      // Check cache first if caching is enabled
      if (options.cache !== false) {
        const cached = this.getFromCache(did);
        if (cached) {
          logger.debug('DID resolved from cache', { did });
          return cached;
        }
      }

      // Parse DID to extract method
      const method = this.extractMethod(did);

      // Get resolver for method
      const resolver = this.resolvers.get(method);
      if (!resolver) {
        return this.createErrorResult(
          'methodNotSupported',
          `DID method not supported: ${method}`
        );
      }

      // Resolve using method-specific resolver
      const result = await resolver.resolve(did, options);

      // Cache result if successful and caching is enabled
      if (options.cache !== false && result.didDocument) {
        const cacheDuration = options.cacheDuration || this.defaultCacheDuration;
        this.addToCache(did, result, cacheDuration);
      }

      logger.info('DID resolved successfully', { did, method });
      return result;
    } catch (error) {
      logger.error('Failed to resolve DID', { error, did });
      return this.createErrorResult(
        'internalError',
        error instanceof Error ? error.message : 'Unknown error'
      );
    }
  }

  /**
   * Resolve multiple DIDs concurrently
   */
  async resolveMany(
    dids: string[],
    options: ResolverOptions = {}
  ): Promise<Map<string, DIDResolutionResult>> {
    const results = new Map<string, DIDResolutionResult>();

    await Promise.all(
      dids.map(async (did) => {
        const result = await this.resolve(did, options);
        results.set(did, result);
      })
    );

    return results;
  }

  /**
   * Extract method from DID
   */
  private extractMethod(did: string): string {
    const match = did.match(/^did:([a-z0-9]+):/);
    if (!match) {
      throw new DIDResolutionError(`Invalid DID format: ${did}`);
    }
    return match[1]!;
  }

  /**
   * Get result from cache
   */
  private getFromCache(did: string): DIDResolutionResult | null {
    const cached = this.cache.get(did);
    
    if (!cached) {
      return null;
    }

    // Check if expired
    if (Date.now() > cached.expiresAt) {
      this.cache.delete(did);
      return null;
    }

    return cached.result;
  }

  /**
   * Add result to cache
   */
  private addToCache(did: string, result: DIDResolutionResult, durationSeconds: number): void {
    const expiresAt = Date.now() + durationSeconds * 1000;
    this.cache.set(did, { result, expiresAt });
    logger.debug('DID result cached', { did, expiresAt: new Date(expiresAt) });
  }

  /**
   * Clear cache entry
   */
  clearCache(did: string): void {
    this.cache.delete(did);
    logger.debug('Cache cleared', { did });
  }

  /**
   * Clear all cache
   */
  clearAllCache(): void {
    this.cache.clear();
    logger.info('All DID cache cleared');
  }

  /**
   * Cleanup expired cache entries
   */
  private cleanupCache(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [did, cached] of this.cache.entries()) {
      if (now > cached.expiresAt) {
        this.cache.delete(did);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      logger.debug('Cache cleanup completed', { cleaned });
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    size: number;
    entries: Array<{ did: string; expiresAt: Date }>;
  } {
    const entries = Array.from(this.cache.entries()).map(([did, cached]) => ({
      did,
      expiresAt: new Date(cached.expiresAt),
    }));

    return {
      size: this.cache.size,
      entries,
    };
  }

  /**
   * Create error resolution result
   */
  private createErrorResult(
    error: string,
    message: string
  ): DIDResolutionResult {
    return {
      didDocument: null,
      didResolutionMetadata: {
        error,
        message,
      },
      didDocumentMetadata: {},
    };
  }
}

/**
 * did:web Resolver
 * Resolves did:web by fetching from HTTPS endpoint
 */
class DIDWebResolver implements MethodResolver {
  method = 'web';

  async resolve(did: string, _options?: ResolverOptions): Promise<DIDResolutionResult> {
    try {
      // Convert did:web to HTTPS URL
      const url = this.didWebToUrl(did);

      logger.debug('Resolving did:web', { did, url });

      // Fetch DID document
      const response = await fetch(url, {
        headers: {
          Accept: 'application/did+json',
        },
        timeout: 5000,
      });

      if (!response.ok) {
        return {
          didDocument: null,
          didResolutionMetadata: {
            error: 'notFound',
            message: `HTTP ${response.status}: ${response.statusText}`,
          },
          didDocumentMetadata: {},
        };
      }

      const didDocument = (await response.json()) as DIDDocument;

      // Validate that the document's ID matches the DID
      if (didDocument.id !== did) {
        return {
          didDocument: null,
          didResolutionMetadata: {
            error: 'invalidDid',
            message: 'DID document ID does not match requested DID',
          },
          didDocumentMetadata: {},
        };
      }

      return {
        didDocument,
        didResolutionMetadata: {
          contentType: 'application/did+json',
        },
        didDocumentMetadata: {},
      };
    } catch (error) {
      logger.error('Failed to resolve did:web', { error, did });
      return {
        didDocument: null,
        didResolutionMetadata: {
          error: 'internalError',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        didDocumentMetadata: {},
      };
    }
  }

  /**
   * Convert did:web to HTTPS URL
   * did:web:example.com -> https://example.com/.well-known/did.json
   * did:web:example.com:path -> https://example.com/path/did.json
   */
  private didWebToUrl(did: string): string {
  const methodId = did.replace('did:web:', '');
  const parts = methodId.split(':');

    // Decode domain (handle %3A for ports)
  const domain = parts[0]!.replace(/%3A/g, ':');

    if (parts.length === 1) {
      // No path - use .well-known
      return `https://${domain}/.well-known/did.json`;
    } else {
      // Has path
      const path = parts.slice(1).join('/');
      return `https://${domain}/${path}/did.json`;
    }
  }
}

/**
 * did:peer Resolver
 * Resolves did:peer from the DID itself (self-contained)
 */
class DIDPeerResolver implements MethodResolver {
  method = 'peer';

  async resolve(did: string, _options?: ResolverOptions): Promise<DIDResolutionResult> {
    try {
      logger.debug('Resolving did:peer', { did });

      // Parse did:peer numalgo
      const numalgo = this.extractNumAlgo(did);

      if (numalgo !== 2) {
        return {
          didDocument: null,
          didResolutionMetadata: {
            error: 'notSupported',
            message: `DID Peer numalgo ${numalgo} not supported`,
          },
          didDocumentMetadata: {},
        };
      }

      // Decode did:peer:2 document
      const didDocument = this.decodeDIDPeer2(did);

      return {
        didDocument,
        didResolutionMetadata: {
          contentType: 'application/did+json',
        },
        didDocumentMetadata: {},
      };
    } catch (error) {
      logger.error('Failed to resolve did:peer', { error, did });
      return {
        didDocument: null,
        didResolutionMetadata: {
          error: 'invalidDid',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        didDocumentMetadata: {},
      };
    }
  }

  /**
   * Extract numalgo from did:peer
   */
  private extractNumAlgo(did: string): number {
    const match = did.match(/^did:peer:(\d)/);
    if (!match) {
      throw new Error('Invalid did:peer format');
    }
    return parseInt(match[1]!, 10);
  }

  /**
   * Decode did:peer:2 to DID document
   */
  private decodeDIDPeer2(did: string): DIDDocument {
    // Format: did:peer:2.Ez...Vm
    const elements = did.replace('did:peer:2.', '').split('.');

    const verificationMethods: any[] = [];
    const keyAgreement: string[] = [];
    const authentication: string[] = [];
    const services: any[] = [];

    for (const element of elements) {
      const type = element[0];
      const value = element.slice(1);

      if (type === 'E') {
        // Encryption key (X25519)
        const keyId = `${did}#key-agreement-${keyAgreement.length + 1}`;
        verificationMethods.push({
          id: keyId,
          type: 'X25519KeyAgreementKey2020',
          controller: did,
          publicKeyMultibase: value,
        });
        keyAgreement.push(keyId);
      } else if (type === 'V') {
        // Verification key (Ed25519)
        const keyId = `${did}#key-${authentication.length + 1}`;
        verificationMethods.push({
          id: keyId,
          type: 'Ed25519VerificationKey2020',
          controller: did,
          publicKeyMultibase: value,
        });
        authentication.push(keyId);
      } else if (type === 'S') {
        // Service endpoint
        const serviceJson = Buffer.from(value, 'base64url').toString('utf-8');
        const service = JSON.parse(serviceJson);
        services.push({
          id: `${did}#service-${services.length + 1}`,
          type: service.t,
          serviceEndpoint: service.s,
        });
      }
    }

    return {
      '@context': [
        'https://www.w3.org/ns/did/v1',
        'https://w3id.org/security/suites/ed25519-2020/v1',
        'https://w3id.org/security/suites/x25519-2020/v1',
      ],
      id: did,
      verificationMethod: verificationMethods,
      authentication,
      keyAgreement,
      ...(services.length > 0 && { service: services }),
    };
  }
}

// Singleton instance
let didResolverInstance: DIDResolver | null = null;

/**
 * Get DID Resolver singleton instance
 */
export function getDIDResolver(): DIDResolver {
  if (!didResolverInstance) {
    didResolverInstance = new DIDResolver();
  }
  return didResolverInstance;
}

/**
 * Create a new DID Resolver instance
 */
export function createDIDResolver(): DIDResolver {
  return new DIDResolver();
}
