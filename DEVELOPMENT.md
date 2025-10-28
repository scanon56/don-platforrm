# DBN Platform - Development Guide

## Getting Started

### Initial Setup

1. **Prerequisites Check**
   ```bash
   node --version  # Should be 20+
   npm --version   # Should be 9+
   docker --version
   docker-compose --version
   ```

2. **Automated Setup**
   ```bash
   # Run the setup script (recommended)
   ./scripts/setup-dev.sh
   ```

   This script will:
   - Verify all prerequisites
   - Install dependencies
   - Create `.env` from template
   - Start Docker services
   - Create required directories
   - Run type checking and linting

3. **Manual Setup** (if automated fails)
   ```bash
   npm install
   cp .env.example .env
   # Edit .env with your settings
   npm run docker:up
   npm run dev
   ```

## Development Workflow

### Daily Development

1. **Start Development Environment**
   ```bash
   npm run docker:up    # Start databases
   npm run dev          # Start API server with hot reload
   ```

2. **Make Changes**
   - Edit code in `src/`
   - Server automatically reloads on changes
   - Check logs for errors

3. **Test Your Changes**
   ```bash
   npm run test:unit           # Run unit tests
   npm run test:integration    # Run integration tests
   npm run lint                # Check code style
   npm run typecheck           # Verify types
   ```

4. **Stop Environment**
   ```bash
   # Stop server: Ctrl+C
   npm run docker:down  # Stop databases (optional)
   ```

### Code Organization

#### Where to Add New Code

| Feature Type | Location | Example |
|--------------|----------|---------|
| API Endpoint | `src/api/routes/` | New REST routes |
| Business Logic | `src/services/` | Service layer |
| Core Domain | `src/core/` | DID, DIDComm, etc. |
| Data Access | `src/repositories/` | Database queries |
| Types | `src/types/` | TypeScript interfaces |
| Utilities | `src/utils/` | Helper functions |
| Configuration | `src/config/` | App settings |

#### Example: Adding a New Feature

Let's say you want to add a "Organizations" feature:

```
src/
├── api/
│   ├── routes/
│   │   └── organization.routes.ts     # 1. Define routes
│   ├── controllers/
│   │   └── organization.controller.ts  # 2. Handle requests
│   └── validators/
│       └── organization.validator.ts   # 3. Validate input
├── services/
│   └── organization/
│       └── organization.service.ts     # 4. Business logic
├── repositories/
│   └── organization/
│       └── organization.repository.ts  # 5. Database access
└── types/
    └── organization.types.ts           # 6. Type definitions
```

### Database Operations

#### Migrations

```bash
# Create a new migration
# (Manual for now - create file in src/database/migrations/)

# Run migrations
npm run db:migrate

# Reset database (WARNING: Destroys all data!)
npm run db:reset
```

#### Seeding

```bash
# Run seeders (create test data)
npm run db:seed
```

#### Direct Database Access

```bash
# Via psql command line
docker exec -it dbn-postgres psql -U dbn_user -d dbn_platform

# Via pgAdmin web interface
# Open http://localhost:5050
# Login: admin@dbn.local / admin
```

### Testing Strategy

#### Unit Tests

Test individual functions/classes in isolation:

```typescript
// tests/unit/services/example.test.ts
describe('ExampleService', () => {
  it('should do something', () => {
    // Test isolated logic
  });
});
```

Run: `npm run test:unit`

#### Integration Tests

Test multiple components together:

```typescript
// tests/integration/api/example.test.ts
import request from 'supertest';
import app from '@/app';

describe('Example API', () => {
  it('should handle request', async () => {
    const response = await request(app).get('/api/v1/example');
    expect(response.status).toBe(200);
  });
});
```

Run: `npm run test:integration`

#### End-to-End Tests

Test complete user flows:

```typescript
// tests/e2e/flows/example.test.ts
describe('Complete Flow', () => {
  it('should complete entire process', async () => {
    // Test full workflow
  });
});
```

Run: `npm run test:e2e`

### Code Quality

#### Pre-commit Checklist

Before committing code:

```bash
npm run lint:fix      # Fix linting issues
npm run format        # Format code
npm run typecheck     # Check TypeScript
npm test              # Run all tests
```

#### Style Guide

- **Naming Conventions:**
  - Files: `kebab-case.ts`
  - Classes: `PascalCase`
  - Functions: `camelCase`
  - Constants: `UPPER_SNAKE_CASE`
  - Interfaces: `PascalCase` (no `I` prefix)

- **File Structure:**
  ```typescript
  // 1. Imports (external, then internal)
  import express from 'express';
  import { SomeService } from '@/services/some.service';

  // 2. Types/Interfaces
  interface MyInterface { }

  // 3. Constants
  const MY_CONSTANT = 'value';

  // 4. Main code
  export class MyClass { }

  // 5. Exports
  export default MyClass;
  ```

- **Comments:**
  - Use JSDoc for public APIs
  - Explain "why", not "what"
  - Keep comments up-to-date

### Environment Variables

#### Development vs Test vs Production

```bash
# Development
.env          # Local development settings

# Test
.env.test     # Test environment settings

# Production
.env.prod     # Production settings (never commit!)
```

#### Adding New Variables

1. Add to `.env.example` with documentation
2. Add to `src/config/app.config.ts` with validation
3. Add to this guide's Variables section
4. Update README if user-facing

### Debugging

#### VS Code Debugging

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Server",
      "type": "node",
      "request": "launch",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "dev"],
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

#### Logging

```typescript
import logger from '@/utils/logger/logger';

// Use appropriate log levels
logger.debug('Detailed debug info');
logger.info('General information');
logger.warn('Warning message');
logger.error('Error occurred', { error });
```

#### Database Queries

Enable query logging in development:

```typescript
// In database/connection.ts
logger.debug('Executed query', { 
  text, 
  duration, 
  rows 
});
```

### Common Tasks

#### Add a New API Endpoint

1. **Define Route**
   ```typescript
   // src/api/routes/example.routes.ts
   router.get('/example', exampleController.getExample);
   ```

2. **Create Controller**
   ```typescript
   // src/api/controllers/example.controller.ts
   export const getExample = async (req, res, next) => {
     try {
       const result = await exampleService.get();
       res.json({ success: true, data: result });
     } catch (error) {
       next(error);
     }
   };
   ```

3. **Implement Service**
   ```typescript
   // src/services/example/example.service.ts
   export class ExampleService {
     async get() {
       return await exampleRepository.findAll();
     }
   }
   ```

4. **Write Tests**
   ```typescript
   // tests/unit/services/example.test.ts
   // tests/integration/api/example.test.ts
   ```

#### Add a Database Migration

1. Create migration file:
   ```typescript
   // src/database/migrations/001_create_example_table.ts
   export async function up(client) {
     await client.query(`
       CREATE TABLE example (
         id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
         name VARCHAR(255) NOT NULL,
         created_at TIMESTAMP DEFAULT NOW()
       );
     `);
   }

   export async function down(client) {
     await client.query(`DROP TABLE IF EXISTS example;`);
   }
   ```

2. Run migration:
   ```bash
   npm run db:migrate
   ```

### Troubleshooting

#### "Port 3000 already in use"

```bash
# Find process
lsof -i :3000

# Kill it
kill -9 <PID>
```

#### "Cannot connect to database"

```bash
# Check Docker containers
docker ps

# Check logs
docker logs dbn-postgres

# Restart containers
npm run docker:down
npm run docker:up
```

#### "Module not found" after adding dependency

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

#### TypeScript errors in IDE

```bash
# Reload VS Code TypeScript server
# CMD+Shift+P -> "TypeScript: Restart TS Server"

# Or restart VS Code
```

### Performance Tips

1. **Database Queries**
   - Use connection pooling (already configured)
   - Add indexes for frequently queried columns
   - Use `EXPLAIN ANALYZE` for slow queries

2. **Memory**
   - Monitor with: `docker stats`
   - Limit pool sizes in config
   - Clear test data after tests

3. **Hot Reload**
   - Exclude large directories from watch
   - Use `tsx` for faster TypeScript execution

### Security Reminders

- ⚠️ Never commit `.env` files
- ⚠️ Never commit private keys
- ⚠️ Use strong secrets in production
- ⚠️ Keep dependencies updated
- ⚠️ Review security headers in `app.ts`

### Next Steps

Once Phase 0 is complete, you'll move to:
- **Phase 1**: Core Identity (DID implementation)
- **Phase 2**: DIDComm Connections
- **Phase 3**: Credentials (VC)
- **Phase 4**: REST API expansion
- **Phase 5**: BPMN Engine
- **Phase 6**: Document Exchange

### Getting Help

- Check documentation in `docs/`
- Review similar code in the codebase
- Check test files for examples
- Create an issue for bugs
- Ask questions in team chat

## Useful Commands Reference

```bash
# Development
npm run dev              # Start with hot reload
npm run build            # Compile TypeScript
npm start                # Run compiled code

# Testing
npm test                 # All tests
npm run test:watch       # Watch mode
npm run test:coverage    # With coverage
npm run test:unit        # Unit only
npm run test:integration # Integration only

# Code Quality
npm run lint             # Check linting
npm run lint:fix         # Fix linting
npm run format           # Format code
npm run format:check     # Check formatting
npm run typecheck        # Type checking

# Database
npm run db:migrate       # Run migrations
npm run db:seed          # Seed data
npm run db:reset         # Reset DB

# Docker
npm run docker:up        # Start services
npm run docker:down      # Stop services
npm run docker:logs      # View logs
```

---

Happy coding! 🚀
