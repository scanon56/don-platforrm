import { generateKeyPair as generateEd25519, sign, verify } from '@stablelib/ed25519';
import {
  generateKeyPair as generateX25519,
  sharedKey,
  scalarMultBase,
} from '@stablelib/x25519';
import { encode as encodeBase58, decode as decodeBase58 } from 'bs58';
import { KeyPair, KeyType } from '@/types/did.types';
import type { JsonWebKey } from '@/types/did.types';
import { generateRandomString } from './encryption';

/**
 * Multibase encoding utilities
 */

const MULTIBASE_BASE58BTC_PREFIX = 'z';

/**
 * Encode bytes to multibase (base58btc)
 */
export function encodeMultibase(bytes: Uint8Array): string {
  return MULTIBASE_BASE58BTC_PREFIX + encodeBase58(Buffer.from(bytes));
}

/**
 * Decode multibase string to bytes
 */
export function decodeMultibase(encoded: string): Uint8Array {
  if (!encoded.startsWith(MULTIBASE_BASE58BTC_PREFIX)) {
    throw new Error('Only base58btc multibase encoding is supported');
  }
  return new Uint8Array(decodeBase58(encoded.slice(1)));
}

/**
 * Generate Ed25519 key pair for signing/verification
 */
export async function generateEd25519KeyPair(
  controller: string,
  keyId?: string
): Promise<KeyPair> {
  const keyPair = generateEd25519();
  
  const id = keyId || `key-${await generateRandomString(16)}`;
  
  return {
    id,
    type: 'Ed25519VerificationKey2020',
    controller,
    publicKey: keyPair.publicKey,
    privateKey: keyPair.secretKey,
    publicKeyMultibase: encodeMultibase(keyPair.publicKey),
    privateKeyMultibase: encodeMultibase(keyPair.secretKey),
  };
}

/**
 * Generate X25519 key pair for key agreement/encryption
 */
export async function generateX25519KeyPair(
  controller: string,
  keyId?: string
): Promise<KeyPair> {
  const keyPair = generateX25519();
  
  const id = keyId || `key-${await generateRandomString(16)}`;
  
  return {
    id,
    type: 'X25519KeyAgreementKey2020',
    controller,
    publicKey: keyPair.publicKey,
    privateKey: keyPair.secretKey,
    publicKeyMultibase: encodeMultibase(keyPair.publicKey),
    privateKeyMultibase: encodeMultibase(keyPair.secretKey),
  };
}

/**
 * Derive X25519 key pair from Ed25519 key pair
 * Useful for having both signing and encryption capabilities from one seed
 */
export function deriveX25519FromEd25519(ed25519PrivateKey: Uint8Array): {
  publicKey: Uint8Array;
  privateKey: Uint8Array;
} {
  // Ed25519 private key is 64 bytes (32 bytes seed + 32 bytes public key)
  // X25519 private key is 32 bytes
  // We use the first 32 bytes as the X25519 private key
  const x25519PrivateKey = ed25519PrivateKey.slice(0, 32);
  const x25519PublicKey = scalarMultBase(x25519PrivateKey);
  
  return {
    publicKey: x25519PublicKey,
    privateKey: x25519PrivateKey,
  };
}

/**
 * Convert Ed25519 key pair to JWK format
 */
export function ed25519ToJWK(
  keyPair: KeyPair,
  includePrivate: boolean = false
): JsonWebKey {
  const jwk: JsonWebKey = {
    kty: 'OKP',
    crv: 'Ed25519',
    x: Buffer.from(keyPair.publicKey).toString('base64url'),
  };
  
  if (includePrivate && keyPair.privateKey) {
    jwk.d = Buffer.from(keyPair.privateKey).toString('base64url');
  }
  
  return jwk;
}

/**
 * Convert X25519 key pair to JWK format
 */
export function x25519ToJWK(
  keyPair: KeyPair,
  includePrivate: boolean = false
): JsonWebKey {
  const jwk: JsonWebKey = {
    kty: 'OKP',
    crv: 'X25519',
    x: Buffer.from(keyPair.publicKey).toString('base64url'),
  };
  
  if (includePrivate && keyPair.privateKey) {
    jwk.d = Buffer.from(keyPair.privateKey).toString('base64url');
  }
  
  return jwk;
}

/**
 * Convert JWK to key pair
 */
export function jwkToKeyPair(jwk: JsonWebKey, controller: string, id: string): KeyPair {
  if (jwk.kty !== 'OKP') {
    throw new Error('Only OKP key type is supported');
  }
  
  if (!jwk.x) {
    throw new Error('JWK missing x parameter');
  }
  
  const publicKey = Buffer.from(jwk.x, 'base64url');
  let privateKey: Uint8Array | undefined;
  
  if (jwk.d) {
    privateKey = Buffer.from(jwk.d, 'base64url');
  }
  
  let type: KeyType;
  if (jwk.crv === 'Ed25519') {
    type = 'Ed25519VerificationKey2020';
  } else if (jwk.crv === 'X25519') {
    type = 'X25519KeyAgreementKey2020';
  } else {
    throw new Error(`Unsupported curve: ${jwk.crv}`);
  }
  
  return {
    id,
    type,
    controller,
    publicKey,
    privateKey,
    publicKeyMultibase: encodeMultibase(publicKey),
    privateKeyMultibase: privateKey ? encodeMultibase(privateKey) : undefined,
  };
}

/**
 * Sign data with Ed25519 private key
 */
export function signData(data: Uint8Array, privateKey: Uint8Array): Uint8Array {
  return sign(privateKey, data);
}

/**
 * Verify Ed25519 signature
 */
export function verifySignature(
  data: Uint8Array,
  signature: Uint8Array,
  publicKey: Uint8Array
): boolean {
  return verify(publicKey, data, signature);
}

/**
 * Generate shared secret using X25519 key agreement
 */
export function generateSharedSecret(
  privateKey: Uint8Array,
  publicKey: Uint8Array
): Uint8Array {
  return sharedKey(privateKey, publicKey);
}

/**
 * Validate key pair (ensure private and public keys match)
 */
export function validateKeyPair(keyPair: KeyPair): boolean {
  if (!keyPair.privateKey) {
    return false;
  }
  
  if (keyPair.type === 'Ed25519VerificationKey2020') {
    // Test sign/verify
    const testData = new Uint8Array([1, 2, 3, 4, 5]);
    const signature = signData(testData, keyPair.privateKey);
    return verifySignature(testData, signature, keyPair.publicKey);
  } else if (keyPair.type === 'X25519KeyAgreementKey2020') {
    // Test key derivation
    const derived = scalarMultBase(keyPair.privateKey);
    return Buffer.from(derived).equals(Buffer.from(keyPair.publicKey));
  }
  
  return false;
}

/**
 * Export key pair to PEM format (for interoperability)
 */
export function keyPairToPEM(keyPair: KeyPair): {
  publicKeyPEM: string;
  privateKeyPEM?: string;
} {
  // This is a simplified version - in production, use proper PEM encoding libraries
  const publicKeyPEM = `-----BEGIN PUBLIC KEY-----\n${Buffer.from(
    keyPair.publicKey
  ).toString('base64')}\n-----END PUBLIC KEY-----`;
  
  let privateKeyPEM: string | undefined;
  if (keyPair.privateKey) {
    privateKeyPEM = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(
      keyPair.privateKey
    ).toString('base64')}\n-----END PRIVATE KEY-----`;
  }
  
  return { publicKeyPEM, privateKeyPEM };
}
