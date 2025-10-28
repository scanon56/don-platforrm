/**
 * Base application error class
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    code?: string
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);

    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.code = code;

    Error.captureStackTrace(this);
  }
}

/**
 * 400 - Bad Request
 */
export class BadRequestError extends AppError {
  constructor(message: string = 'Bad Request', code?: string) {
    super(message, 400, true, code);
  }
}

/**
 * 401 - Unauthorized
 */
export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized', code?: string) {
    super(message, 401, true, code);
  }
}

/**
 * 403 - Forbidden
 */
export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden', code?: string) {
    super(message, 403, true, code);
  }
}

/**
 * 404 - Not Found
 */
export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found', code?: string) {
    super(message, 404, true, code);
  }
}

/**
 * 409 - Conflict
 */
export class ConflictError extends AppError {
  constructor(message: string = 'Resource conflict', code?: string) {
    super(message, 409, true, code);
  }
}

/**
 * 422 - Unprocessable Entity
 */
export class ValidationError extends AppError {
  public readonly errors?: Record<string, string[]>;

  constructor(message: string = 'Validation failed', errors?: Record<string, string[]>) {
    super(message, 422, true, 'VALIDATION_ERROR');
    this.errors = errors;
  }
}

/**
 * 500 - Internal Server Error
 */
export class InternalServerError extends AppError {
  constructor(message: string = 'Internal server error', code?: string) {
    super(message, 500, true, code);
  }
}

/**
 * 503 - Service Unavailable
 */
export class ServiceUnavailableError extends AppError {
  constructor(message: string = 'Service temporarily unavailable', code?: string) {
    super(message, 503, true, code);
  }
}

/**
 * DID-specific errors
 */
export class DIDError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 400, true, code || 'DID_ERROR');
  }
}

export class DIDResolutionError extends DIDError {
  constructor(message: string = 'Failed to resolve DID') {
    super(message, 'DID_RESOLUTION_ERROR');
  }
}

export class DIDCreationError extends DIDError {
  constructor(message: string = 'Failed to create DID') {
    super(message, 'DID_CREATION_ERROR');
  }
}

/**
 * DIDComm-specific errors
 */
export class DIDCommError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 400, true, code || 'DIDCOMM_ERROR');
  }
}

export class MessageEncryptionError extends DIDCommError {
  constructor(message: string = 'Failed to encrypt message') {
    super(message, 'MESSAGE_ENCRYPTION_ERROR');
  }
}

export class MessageDecryptionError extends DIDCommError {
  constructor(message: string = 'Failed to decrypt message') {
    super(message, 'MESSAGE_DECRYPTION_ERROR');
  }
}

/**
 * Credential-specific errors
 */
export class CredentialError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 400, true, code || 'CREDENTIAL_ERROR');
  }
}

export class CredentialIssuanceError extends CredentialError {
  constructor(message: string = 'Failed to issue credential') {
    super(message, 'CREDENTIAL_ISSUANCE_ERROR');
  }
}

export class CredentialVerificationError extends CredentialError {
  constructor(message: string = 'Failed to verify credential') {
    super(message, 'CREDENTIAL_VERIFICATION_ERROR');
  }
}

/**
 * Process/BPMN-specific errors
 */
export class ProcessError extends AppError {
  constructor(message: string, code?: string) {
    super(message, 400, true, code || 'PROCESS_ERROR');
  }
}

export class ProcessExecutionError extends ProcessError {
  constructor(message: string = 'Failed to execute process') {
    super(message, 'PROCESS_EXECUTION_ERROR');
  }
}

export class ProcessDefinitionError extends ProcessError {
  constructor(message: string = 'Invalid process definition') {
    super(message, 'PROCESS_DEFINITION_ERROR');
  }
}

/**
 * Database-specific errors
 */
export class DatabaseError extends AppError {
  constructor(message: string = 'Database operation failed', code?: string) {
    super(message, 500, true, code || 'DATABASE_ERROR');
  }
}

/**
 * Type guard to check if error is operational
 */
export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
}
