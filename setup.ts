import dotenv from 'dotenv';

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Set test environment
process.env.NODE_ENV = 'test';

// Mock logger to prevent console output during tests
// This needs to be set up BEFORE any modules import the logger
jest.mock('@/utils/logger/logger', () => ({
  __esModule: true,
  default: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  },
  logError: jest.fn(),
  logInfo: jest.fn(),
  logWarn: jest.fn(),
  logDebug: jest.fn(),
  loggerStream: {
    write: jest.fn(),
  },
}));

// Global test timeout
jest.setTimeout(10000);

// Setup and teardown hooks
beforeAll(async () => {
  // Global setup code here
});

afterAll(async () => {
  // Global teardown code here
});

beforeEach(() => {
  // Don't clear mocks - let them accumulate for assertions
});

afterEach(() => {
  // Cleanup after each test
});
