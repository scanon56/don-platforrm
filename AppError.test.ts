import {
  AppError,
  BadRequestError,
  UnauthorizedError,
  NotFoundError,
  ValidationError,
  DIDError,
  DIDCommError,
  CredentialError,
  ProcessError,
  isOperationalError,
} from '@/utils/errors/AppError';

describe('AppError', () => {
  describe('Base AppError', () => {
    it('should create an error with default values', () => {
      const error = new AppError('Test error');

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(500);
      expect(error.isOperational).toBe(true);
      expect(error.code).toBeUndefined();
    });

    it('should create an error with custom values', () => {
      const error = new AppError('Custom error', 400, false, 'CUSTOM_CODE');

      expect(error.message).toBe('Custom error');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(false);
      expect(error.code).toBe('CUSTOM_CODE');
    });

    it('should capture stack trace', () => {
      const error = new AppError('Test error');

      expect(error.stack).toBeDefined();
      expect(error.stack).toContain('AppError');
    });
  });

  describe('BadRequestError', () => {
    it('should create a 400 error', () => {
      const error = new BadRequestError('Invalid input');

      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Invalid input');
      expect(error.statusCode).toBe(400);
      expect(error.isOperational).toBe(true);
    });

    it('should use default message', () => {
      const error = new BadRequestError();

      expect(error.message).toBe('Bad Request');
    });

    it('should accept custom code', () => {
      const error = new BadRequestError('Invalid input', 'INVALID_INPUT');

      expect(error.code).toBe('INVALID_INPUT');
    });
  });

  describe('UnauthorizedError', () => {
    it('should create a 401 error', () => {
      const error = new UnauthorizedError('Not authenticated');

      expect(error.statusCode).toBe(401);
      expect(error.message).toBe('Not authenticated');
    });
  });

  describe('NotFoundError', () => {
    it('should create a 404 error', () => {
      const error = new NotFoundError('User not found');

      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('User not found');
    });
  });

  describe('ValidationError', () => {
    it('should create a 422 error without validation errors', () => {
      const error = new ValidationError('Validation failed');

      expect(error.statusCode).toBe(422);
      expect(error.message).toBe('Validation failed');
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.errors).toBeUndefined();
    });

    it('should create a 422 error with validation errors', () => {
      const validationErrors = {
        email: ['Email is required', 'Email must be valid'],
        password: ['Password is too short'],
      };
      const error = new ValidationError('Validation failed', validationErrors);

      expect(error.errors).toEqual(validationErrors);
    });
  });

  describe('Domain-specific errors', () => {
    it('should create DIDError', () => {
      const error = new DIDError('Invalid DID format');

      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('DID_ERROR');
    });

    it('should create DIDCommError', () => {
      const error = new DIDCommError('Message encryption failed');

      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('DIDCOMM_ERROR');
    });

    it('should create CredentialError', () => {
      const error = new CredentialError('Invalid credential');

      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('CREDENTIAL_ERROR');
    });

    it('should create ProcessError', () => {
      const error = new ProcessError('Process execution failed');

      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('PROCESS_ERROR');
    });
  });

  describe('isOperationalError', () => {
    it('should return true for operational errors', () => {
      const error = new AppError('Test error', 500, true);

      expect(isOperationalError(error)).toBe(true);
    });

    it('should return false for non-operational errors', () => {
      const error = new AppError('Test error', 500, false);

      expect(isOperationalError(error)).toBe(false);
    });

    it('should return false for standard Error', () => {
      const error = new Error('Standard error');

      expect(isOperationalError(error)).toBe(false);
    });
  });
});
