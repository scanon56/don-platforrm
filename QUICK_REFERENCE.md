# DBN Platform - Quick Reference

## 🚀 Quick Start

```bash
# 1. Setup (First time)
./scripts/setup-dev.sh

# 2. Start Development
npm run docker:up        # Start databases
npm run dev              # Start API server

# 3. Verify
curl http://localhost:3000/health
```

## 📦 Essential Commands

### Development
```bash
npm run dev              # Start with hot reload
npm run build            # Compile TypeScript
npm start                # Run production build
npm run typecheck        # Type checking only
```

### Testing
```bash
npm test                 # Run all tests
npm run test:watch       # Watch mode
npm run test:coverage    # With coverage report
npm run test:unit        # Unit tests only
npm run test:integration # Integration tests
```

### Code Quality
```bash
npm run lint             # Check linting
npm run lint:fix         # Auto-fix issues
npm run format           # Format all code
npm run format:check     # Check formatting
```

### Docker
```bash
npm run docker:up        # Start services
npm run docker:down      # Stop services
npm run docker:logs      # View logs
docker ps                # List containers
docker stats             # Resource usage
```

### Database
```bash
npm run db:migrate       # Run migrations
npm run db:seed          # Seed test data
npm run db:reset         # Reset database (⚠️)

# Direct PostgreSQL access
docker exec -it dbn-postgres psql -U dbn_user -d dbn_platform
```

## 🔗 Access Points

| Service | URL | Credentials |
|---------|-----|-------------|
| **API** | http://localhost:3000 | - |
| **Health** | http://localhost:3000/health | - |
| **Version** | http://localhost:3000/api/version | - |
| **pgAdmin** | http://localhost:5050 | admin@dbn.local / admin |
| **PostgreSQL** | localhost:5432 | dbn_user / dbn_password |
| **PostgreSQL Test** | localhost:5433 | dbn_user / dbn_password |
| **Redis** | localhost:6379 | dbn_redis_password |

## 📁 Project Structure

```
dbn-platform/
├── src/
│   ├── api/          # REST endpoints
│   ├── core/         # Domain logic (DID, DIDComm, etc.)
│   ├── services/     # Business services
│   ├── repositories/ # Data access
│   ├── database/     # DB config & migrations
│   ├── types/        # TypeScript types
│   ├── utils/        # Utilities (logger, errors)
│   ├── config/       # Configuration
│   ├── app.ts        # Express app
│   └── server.ts     # Entry point
├── tests/
│   ├── unit/         # Unit tests
│   ├── integration/  # Integration tests
│   └── helpers/      # Test utilities
└── docs/             # Documentation
```

## 🔧 Configuration Files

| File | Purpose |
|------|---------|
| `package.json` | Dependencies & scripts |
| `tsconfig.json` | TypeScript config |
| `jest.config.js` | Test config |
| `.eslintrc.js` | Linting rules |
| `.prettierrc` | Code formatting |
| `docker-compose.yml` | Docker services |
| `.env` | Environment variables |

## 🎯 Path Aliases

```typescript
import config from '@/config/app.config';
import logger from '@/utils/logger/logger';
import { SomeService } from '@/services/some.service';
import { SomeRepo } from '@/repositories/some.repository';
import { ApiResponse } from '@/types/api.types';
```

## 🐛 Troubleshooting

### Port in Use
```bash
# Find process
lsof -i :3000
# Kill it
kill -9 <PID>
```

### Docker Issues
```bash
# Reset Docker
npm run docker:down
docker system prune -a
npm run docker:up
```

### Database Connection
```bash
# Check container
docker ps | grep dbn-postgres

# Check logs
docker logs dbn-postgres

# Test connection
docker exec dbn-postgres pg_isready -U dbn_user
```

### Node Modules Issues
```bash
# Clean reinstall
rm -rf node_modules package-lock.json
npm install
```

### TypeScript Errors
```bash
# Clear build
rm -rf dist

# Rebuild
npm run build
```

## 🧪 Testing Patterns

### Unit Test
```typescript
describe('ServiceName', () => {
  it('should do something', () => {
    // Arrange
    const input = 'test';
    
    // Act
    const result = service.method(input);
    
    // Assert
    expect(result).toBe('expected');
  });
});
```

### Integration Test
```typescript
import request from 'supertest';
import app from '@/app';

describe('GET /api/endpoint', () => {
  it('should return data', async () => {
    const response = await request(app)
      .get('/api/v1/endpoint')
      .expect(200);
      
    expect(response.body.success).toBe(true);
  });
});
```

## 📝 Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| **Files** | kebab-case | `user-service.ts` |
| **Classes** | PascalCase | `UserService` |
| **Functions** | camelCase | `getUserById()` |
| **Constants** | UPPER_SNAKE | `MAX_RETRIES` |
| **Interfaces** | PascalCase | `User` (no `I` prefix) |
| **Types** | PascalCase | `UserId` |

## 🔐 Security Checklist

- [ ] Change default database passwords
- [ ] Generate strong JWT secrets
- [ ] Generate encryption keys
- [ ] Update CORS origins
- [ ] Enable database SSL (production)
- [ ] Review rate limiting settings
- [ ] Configure proper logging
- [ ] Set up monitoring/alerts
- [ ] Review error messages

## 📊 Useful SQL Queries

```sql
-- List all tables
\dt

-- Describe table
\d table_name

-- Count rows
SELECT COUNT(*) FROM table_name;

-- Show running queries
SELECT * FROM pg_stat_activity;

-- Kill query
SELECT pg_terminate_backend(pid);
```

## 🎨 Code Style

```typescript
// ✅ Good
export class UserService {
  async getUser(id: string): Promise<User> {
    const user = await this.repository.findById(id);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return user;
  }
}

// ❌ Bad
export class userservice {
  async getUser(id: any) {
    let user = await this.repository.findById(id);
    return user;
  }
}
```

## 📈 Performance Tips

1. **Database**
   - Use indexes on frequently queried columns
   - Limit query results with pagination
   - Use connection pooling (configured)

2. **Caching**
   - Cache frequently accessed data in Redis
   - Set appropriate TTLs
   - Invalidate cache on updates

3. **API**
   - Use compression (configured)
   - Implement pagination
   - Rate limit expensive operations

## 🔄 Git Workflow

```bash
# Before commit
npm run lint:fix
npm run format
npm run typecheck
npm test

# Commit
git add .
git commit -m "feat: add feature"
git push

# Conventional commits
# feat: New feature
# fix: Bug fix
# docs: Documentation
# test: Tests
# refactor: Code refactor
# chore: Maintenance
```

## 📚 Environment Variables

```bash
# Core
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=dbn_platform
DB_USER=dbn_user
DB_PASSWORD=***

# Security
JWT_SECRET=***
ENCRYPTION_KEY=***

# DID
DID_WEB_DOMAIN=localhost:3000
DIDCOMM_SERVICE_ENDPOINT=http://localhost:3000/didcomm
```

## 🚨 Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": { }
  }
}
```

## ✅ Success Response Format

```json
{
  "success": true,
  "data": { },
  "meta": {
    "timestamp": "2025-10-28T...",
    "pagination": { }
  }
}
```

## 🎯 Phase Checklist

- [x] **Phase 0**: Project Setup
- [ ] **Phase 1**: Core Identity (DID)
- [ ] **Phase 2**: DIDComm & Connections
- [ ] **Phase 3**: Credentials (VC)
- [ ] **Phase 4**: REST API
- [ ] **Phase 5**: BPMN Engine
- [ ] **Phase 6**: Document Exchange
- [ ] **Phase 7**: Advanced Features

## 📞 Key Contacts

| Role | Contact |
|------|---------|
| **Docs** | `/docs` folder |
| **Issues** | GitHub Issues |
| **Support** | Team chat |

## 🔗 Important Links

- **README**: Project overview
- **DEVELOPMENT.md**: Development guide
- **ARCHITECTURE.md**: System architecture
- **SETUP_CHECKLIST.md**: Verification checklist
- **PHASE_0_COMPLETE.md**: Phase 0 summary

## 💡 Tips

- Use `npm run dev` for development (hot reload)
- Check logs in `./logs/` directory
- Use pgAdmin for database GUI
- Keep `.env` updated but never commit it
- Run tests before committing
- Use path aliases (`@/`) for imports
- Follow TypeScript strict mode
- Write tests for new features

---

**Quick Help**: `cat docs/DEVELOPMENT.md` for detailed guide
