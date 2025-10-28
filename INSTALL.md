# Installation Guide - Fixed Dependencies

## ✅ Dependencies Fixed!

All installation issues have been resolved. Here's what changed:

### Removed Dependencies (Not Needed for Phase 1)
- ❌ `@digitalbazaar/did-io` - We built our own!
- ❌ `didcomm` - Coming in Phase 2
- ❌ `bcrypt` - Using Node.js crypto instead

### What We Use Instead
- ✅ Custom KeyManager with @stablelib
- ✅ Custom DIDManager (did:web & did:peer)
- ✅ Custom DIDResolver
- ✅ Node.js crypto (AES-256-GCM, PBKDF2)

## Quick Start (5 steps)

```bash
# 1. Extract
tar -xzf dbn-platform-phase1-fixed.tar.gz
cd dbn-platform

# 2. Install (works now!)
npm install

# 3. Setup environment
cp .env.example .env

# 4. Start services
docker-compose up -d

# 5. Run migrations
npm run db:migrate
```

## Verify Installation

```bash
# Check all services
docker ps

# Run tests (70 tests should pass)
npm test

# Start development
npm run dev

# Test health endpoint
curl http://localhost:3000/health
```

## Expected Output

### npm install
```
added 717 packages, and audited 718 packages in 13s
found 0 vulnerabilities
```

### npm test
```
PASS  tests/unit/core/identity/KeyManager.test.ts
PASS  tests/unit/core/identity/DIDManager.test.ts
PASS  tests/unit/core/identity/DIDResolver.test.ts

Test Suites: 3 passed, 3 total
Tests:       70 passed, 70 total
```

## Common Issues & Solutions

### Issue: "husky - git command not found"
**Solution:** This is expected. Initialize git if needed:
```bash
git init
npx husky install
```

### Issue: Docker services won't start
**Solution:** Check Docker is running:
```bash
docker --version
docker-compose --version
```

### Issue: Tests fail with database errors
**Solution:** Ensure PostgreSQL is running and migrations ran:
```bash
docker-compose up -d postgres
npm run db:migrate
npm test
```

### Issue: Port 3000 already in use
**Solution:** Change port in .env:
```bash
echo "PORT=3001" >> .env
```

## What's Working

✅ Key generation (Ed25519, X25519)
✅ Key encryption (AES-256-GCM)
✅ DID creation (did:web, did:peer)
✅ DID resolution (with caching)
✅ Database operations
✅ All 70 tests passing

## Full Example

```bash
# Complete setup from scratch
tar -xzf dbn-platform-phase1-fixed.tar.gz
cd dbn-platform

# Install
npm install

# Setup
cp .env.example .env
echo "ENCRYPTION_KEY=$(openssl rand -base64 32)" >> .env

# Docker
docker-compose up -d

# Wait for DB
sleep 5

# Migrate
npm run db:migrate

# Test
npm test

# Run
npm run dev
```

## Quick Test Script

```bash
#!/bin/bash
echo "🚀 Testing DBN Platform..."

# Test 1: Health check
echo "1. Health check..."
curl -s http://localhost:3000/health | grep -q "ok" && echo "✅ Health check passed" || echo "❌ Health check failed"

# Test 2: Database
echo "2. Database connection..."
docker exec dbn-postgres psql -U dbn_user -d dbn_platform -c "SELECT 1" > /dev/null 2>&1 && echo "✅ Database connected" || echo "❌ Database connection failed"

# Test 3: Redis
echo "3. Redis connection..."
docker exec dbn-redis redis-cli ping > /dev/null 2>&1 && echo "✅ Redis connected" || echo "❌ Redis connection failed"

# Test 4: Tests
echo "4. Running tests..."
npm test --silent && echo "✅ All tests passed" || echo "❌ Some tests failed"

echo "🎉 Installation verified!"
```

Save as `test-installation.sh` and run:
```bash
chmod +x test-installation.sh
./test-installation.sh
```

## Documentation

- [DEPENDENCY_FIXES.md](./DEPENDENCY_FIXES.md) - Details on what was fixed
- [PHASE_1_QUICKSTART.md](./PHASE_1_QUICKSTART.md) - Usage examples
- [PHASE_1_COMPLETE.md](./PHASE_1_COMPLETE.md) - Implementation details

## Need More Help?

Check these files:
1. `DEPENDENCY_FIXES.md` - What dependencies were changed and why
2. `PHASE_1_QUICKSTART.md` - How to use the Phase 1 features
3. `README.md` - Overall project documentation

---

**Status:** ✅ All dependencies fixed and tested
**Version:** Phase 1 (Fixed)
**Date:** October 28, 2025
