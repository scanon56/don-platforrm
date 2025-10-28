import { PoolClient } from 'pg';

/**
 * Mock database client for testing
 */
export const createMockDbClient = (): Partial<PoolClient> => {
  return {
    query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
    release: jest.fn(),
  };
};

/**
 * Generate a random string for testing
 */
export const generateRandomString = (length: number = 10): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/**
 * Generate a mock DID
 */
export const generateMockDID = (method: 'web' | 'peer' = 'web'): string => {
  if (method === 'web') {
    return `did:web:example.com:${generateRandomString(8)}`;
  }
  return `did:peer:2.${generateRandomString(32)}`;
};

/**
 * Create a delay promise for testing async operations
 */
export const delay = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Mock request object for Express testing
 */
export const createMockRequest = (overrides: Record<string, unknown> = {}): any => {
  return {
    body: {},
    params: {},
    query: {},
    headers: {},
    method: 'GET',
    path: '/',
    ip: '127.0.0.1',
    get: jest.fn(),
    ...overrides,
  };
};

/**
 * Mock response object for Express testing
 */
export const createMockResponse = (): any => {
  const res: any = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    sendStatus: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    get: jest.fn(),
  };
  return res;
};

/**
 * Mock next function for Express middleware testing
 */
export const createMockNext = (): jest.Mock => {
  return jest.fn();
};

/**
 * Test data factories
 */
export const testDataFactory = {
  /**
   * Create a test user object
   */
  createUser: (overrides: Record<string, unknown> = {}) => ({
    id: generateRandomString(16),
    did: generateMockDID('web'),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  /**
   * Create a test DIDComm message
   */
  createDIDCommMessage: (overrides: Record<string, unknown> = {}) => ({
    id: generateRandomString(16),
    type: 'https://didcomm.org/basicmessage/2.0/message',
    from: generateMockDID('web'),
    to: [generateMockDID('web')],
    created_time: Date.now(),
    body: {
      content: 'Test message',
    },
    ...overrides,
  }),

  /**
   * Create a test credential
   */
  createCredential: (overrides: Record<string, unknown> = {}) => ({
    '@context': ['https://www.w3.org/2018/credentials/v1'],
    id: `urn:uuid:${generateRandomString(16)}`,
    type: ['VerifiableCredential'],
    issuer: generateMockDID('web'),
    issuanceDate: new Date().toISOString(),
    credentialSubject: {
      id: generateMockDID('web'),
    },
    ...overrides,
  }),
};

/**
 * Assert that an error is thrown with specific properties
 */
export const expectError = async (
  fn: () => Promise<unknown>,
  errorClass: new (...args: any[]) => Error,
  message?: string
): Promise<void> => {
  await expect(fn()).rejects.toThrow(errorClass);
  if (message) {
    await expect(fn()).rejects.toThrow(message);
  }
};

/**
 * Clean up test database (to be implemented with actual DB)
 */
export const cleanupTestDatabase = async (): Promise<void> => {
  // TODO: Implement database cleanup for integration tests
  // This will be used to reset test database between tests
};

/**
 * Setup test database (to be implemented with actual DB)
 */
export const setupTestDatabase = async (): Promise<void> => {
  // TODO: Implement database setup for integration tests
  // This will be used to initialize test database with required schema
};
