import crypto from 'crypto';
import { promisify } from 'util';

const randomBytes = promisify(crypto.randomBytes);
const pbkdf2 = promisify(crypto.pbkdf2);

/**
 * Cryptographic utilities for key management
 */

/**
 * Generate a secure random encryption key
 */
export async function generateEncryptionKey(): Promise<Buffer> {
  return await randomBytes(32); // 256 bits
}

/**
 * Derive an encryption key from a master key using PBKDF2
 */
export async function deriveKey(
  masterKey: string | Buffer,
  salt: Buffer,
  iterations: number = 100000
): Promise<Buffer> {
  const key = typeof masterKey === 'string' ? Buffer.from(masterKey, 'utf-8') : masterKey;
  return await pbkdf2(key, salt, iterations, 32, 'sha256');
}

/**
 * Encrypt data using AES-256-GCM
 */
export function encrypt(data: Buffer, key: Buffer): {
  encrypted: Buffer;
  iv: Buffer;
  authTag: Buffer;
} {
  // Generate random IV (12 bytes for GCM)
  const iv = crypto.randomBytes(12);
  
  // Create cipher
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  
  // Encrypt
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  
  // Get authentication tag
  const authTag = cipher.getAuthTag();
  
  return { encrypted, iv, authTag };
}

/**
 * Decrypt data using AES-256-GCM
 */
export function decrypt(
  encrypted: Buffer,
  key: Buffer,
  iv: Buffer,
  authTag: Buffer
): Buffer {
  // Create decipher
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  
  // Set authentication tag
  decipher.setAuthTag(authTag);
  
  // Decrypt
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

/**
 * Package encrypted data with metadata for storage
 */
export function packageEncryptedData(
  encrypted: Buffer,
  iv: Buffer,
  authTag: Buffer,
  salt?: Buffer
): Buffer {
  // Format: [version(1)][salt_length(1)][salt][iv_length(1)][iv][authTag_length(1)][authTag][encrypted_data]
  const version = Buffer.from([1]); // Version 1
  
  const parts: Buffer[] = [version];
  
  // Add salt if provided
  if (salt) {
    parts.push(Buffer.from([salt.length]));
    parts.push(salt);
  } else {
    parts.push(Buffer.from([0])); // No salt
  }
  
  // Add IV
  parts.push(Buffer.from([iv.length]));
  parts.push(iv);
  
  // Add auth tag
  parts.push(Buffer.from([authTag.length]));
  parts.push(authTag);
  
  // Add encrypted data
  parts.push(encrypted);
  
  return Buffer.concat(parts);
}

/**
 * Unpackage encrypted data from storage format
 */
export function unpackageEncryptedData(data: Buffer): {
  encrypted: Buffer;
  iv: Buffer;
  authTag: Buffer;
  salt?: Buffer;
} {
  let offset = 0;
  
  // Read version
  const version = data.readUInt8(offset);
  offset += 1;
  
  if (version !== 1) {
    throw new Error(`Unsupported encryption version: ${version}`);
  }
  
  // Read salt if present
  let salt: Buffer | undefined;
  const saltLength = data.readUInt8(offset);
  offset += 1;
  
  if (saltLength > 0) {
    salt = data.subarray(offset, offset + saltLength);
    offset += saltLength;
  }
  
  // Read IV
  const ivLength = data.readUInt8(offset);
  offset += 1;
  const iv = data.subarray(offset, offset + ivLength);
  offset += ivLength;
  
  // Read auth tag
  const authTagLength = data.readUInt8(offset);
  offset += 1;
  const authTag = data.subarray(offset, offset + authTagLength);
  offset += authTagLength;
  
  // Remaining data is encrypted content
  const encrypted = data.subarray(offset);
  
  return { encrypted, iv, authTag, salt };
}

/**
 * Hash data using SHA-256
 */
export function hash(data: Buffer | string): Buffer {
  const input = typeof data === 'string' ? Buffer.from(data, 'utf-8') : data;
  return crypto.createHash('sha256').update(input).digest();
}

/**
 * Generate a secure random string (for IDs, nonces, etc.)
 */
export async function generateRandomString(length: number): Promise<string> {
  const bytes = await randomBytes(Math.ceil(length / 2));
  return bytes.toString('hex').slice(0, length);
}

/**
 * Constant-time buffer comparison to prevent timing attacks
 */
export function constantTimeCompare(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Zeroize a buffer (clear sensitive data from memory)
 */
export function zeroize(buffer: Buffer): void {
  buffer.fill(0);
}
