import dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables
dotenv.config();

// Configuration schema for validation
const configSchema = z.object({
  app: z.object({
    nodeEnv: z.enum(['development', 'production', 'test']),
    port: z.number().int().positive(),
    apiVersion: z.string(),
    logLevel: z.enum(['error', 'warn', 'info', 'debug']),
  }),
  database: z.object({
    host: z.string(),
    port: z.number().int().positive(),
    name: z.string(),
    user: z.string(),
    password: z.string(),
    poolMin: z.number().int().nonnegative(),
    poolMax: z.number().int().positive(),
    ssl: z.boolean(),
  }),
  redis: z.object({
    host: z.string(),
    port: z.number().int().positive(),
    password: z.string(),
    db: z.number().int().nonnegative(),
  }),
  security: z.object({
    jwtSecret: z.string().min(32),
    jwtExpiresIn: z.string(),
    jwtRefreshSecret: z.string().min(32),
    jwtRefreshExpiresIn: z.string(),
    encryptionKey: z.string().min(32),
  }),
  did: z.object({
    webDomain: z.string(),
    webPath: z.string(),
    keyStoragePath: z.string(),
  }),
  didcomm: z.object({
    serviceEndpoint: z.string().url(),
    acceptUnknown: z.boolean(),
    protocolsEnabled: z.array(z.string()),
  }),
  vc: z.object({
    issuerDid: z.string().optional(),
    issuerKeyId: z.string().optional(),
    defaultContext: z.string().url(),
  }),
  openid4vc: z.object({
    issuerUrl: z.string().url(),
    authorizationServer: z.string().url(),
    tokenEndpoint: z.string(),
    credentialEndpoint: z.string(),
  }),
  bpmn: z.object({
    engineEnabled: z.boolean(),
    processDefinitionsPath: z.string(),
    maxParallelExecutions: z.number().int().positive(),
    defaultTimeout: z.number().int().positive(),
  }),
  documents: z.object({
    storagePath: z.string(),
    maxSizeMB: z.number().positive(),
    allowedTypes: z.array(z.string()),
    ublValidationEnabled: z.boolean(),
  }),
  rateLimit: z.object({
    windowMs: z.number().int().positive(),
    maxRequests: z.number().int().positive(),
  }),
  cors: z.object({
    origin: z.array(z.string()),
    credentials: z.boolean(),
  }),
});

// Parse and validate configuration
const config = configSchema.parse({
  app: {
    nodeEnv: process.env['NODE_ENV'] || 'development',
    port: parseInt(process.env['PORT'] || '3000', 10),
    apiVersion: process.env['API_VERSION'] || 'v1',
    logLevel: process.env['LOG_LEVEL'] || 'info',
  },
  database: {
    host: process.env['DB_HOST'] || 'localhost',
    port: parseInt(process.env['DB_PORT'] || '5432', 10),
    name: process.env['DB_NAME'] || 'dbn_platform',
    user: process.env['DB_USER'] || 'dbn_user',
    password: process.env['DB_PASSWORD'] || 'dbn_password',
    poolMin: parseInt(process.env['DB_POOL_MIN'] || '2', 10),
    poolMax: parseInt(process.env['DB_POOL_MAX'] || '10', 10),
    ssl: process.env['DB_SSL'] === 'true',
  },
  redis: {
    host: process.env['REDIS_HOST'] || 'localhost',
    port: parseInt(process.env['REDIS_PORT'] || '6379', 10),
    password: process.env['REDIS_PASSWORD'] || '',
    db: parseInt(process.env['REDIS_DB'] || '0', 10),
  },
  security: {
    jwtSecret: process.env['JWT_SECRET'] || 'your-super-secret-jwt-key-change-this-in-production',
    jwtExpiresIn: process.env['JWT_EXPIRES_IN'] || '24h',
    jwtRefreshSecret:
      process.env['JWT_REFRESH_SECRET'] || 'your-super-secret-refresh-key-change-this-in-production',
    jwtRefreshExpiresIn: process.env['JWT_REFRESH_EXPIRES_IN'] || '7d',
    encryptionKey: process.env['ENCRYPTION_KEY'] || 'your-32-byte-encryption-key-here-change-this',
  },
  did: {
    webDomain: process.env['DID_WEB_DOMAIN'] || 'localhost:3000',
    webPath: process.env['DID_WEB_PATH'] || '.well-known/did.json',
    keyStoragePath: process.env['DID_KEY_STORAGE_PATH'] || './storage/keys',
  },
  didcomm: {
    serviceEndpoint: process.env['DIDCOMM_SERVICE_ENDPOINT'] || 'http://localhost:3000/didcomm',
    acceptUnknown: process.env['DIDCOMM_ACCEPT_UNKNOWN'] === 'true',
    protocolsEnabled:
      process.env['DIDCOMM_PROTOCOLS_ENABLED']?.split(',') || [
        'trust-ping',
        'basic-message',
        'issue-credential',
        'present-proof',
      ],
  },
  vc: {
    issuerDid: process.env['VC_ISSUER_DID'],
    issuerKeyId: process.env['VC_ISSUER_KEY_ID'],
    defaultContext: process.env['VC_DEFAULT_CONTEXT'] || 'https://www.w3.org/2018/credentials/v1',
  },
  openid4vc: {
    issuerUrl: process.env['OPENID4VC_ISSUER_URL'] || 'http://localhost:3000/openid4vc',
    authorizationServer: process.env['OPENID4VC_AUTHORIZATION_SERVER'] || 'http://localhost:3000',
    tokenEndpoint: process.env['OPENID4VC_TOKEN_ENDPOINT'] || '/oauth/token',
    credentialEndpoint: process.env['OPENID4VC_CREDENTIAL_ENDPOINT'] || '/openid4vc/credential',
  },
  bpmn: {
    engineEnabled: process.env['BPMN_ENGINE_ENABLED'] !== 'false',
    processDefinitionsPath: process.env['BPMN_PROCESS_DEFINITIONS_PATH'] || './processes',
    maxParallelExecutions: parseInt(process.env['BPMN_MAX_PARALLEL_EXECUTIONS'] || '10', 10),
    defaultTimeout: parseInt(process.env['BPMN_DEFAULT_TIMEOUT'] || '30000', 10),
  },
  documents: {
    storagePath: process.env['DOCUMENT_STORAGE_PATH'] || './storage/documents',
    maxSizeMB: parseFloat(process.env['DOCUMENT_MAX_SIZE_MB'] || '10'),
    allowedTypes:
      process.env['DOCUMENT_ALLOWED_TYPES']?.split(',') || [
        'application/pdf',
        'application/xml',
        'text/xml',
      ],
    ublValidationEnabled: process.env['UBL_VALIDATION_ENABLED'] !== 'false',
  },
  rateLimit: {
    windowMs: parseInt(process.env['RATE_LIMIT_WINDOW_MS'] || '900000', 10),
    maxRequests: parseInt(process.env['RATE_LIMIT_MAX_REQUESTS'] || '100', 10),
  },
  cors: {
    origin: process.env['CORS_ORIGIN']?.split(',') || ['http://localhost:3000'],
    credentials: process.env['CORS_CREDENTIALS'] !== 'false',
  },
});

export type AppConfig = z.infer<typeof configSchema>;
export default config;
 
