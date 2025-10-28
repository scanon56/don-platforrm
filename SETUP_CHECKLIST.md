# Phase 0 Setup Checklist

Use this checklist to verify your Phase 0 setup is complete and working correctly.

## ✅ Prerequisites Verification

### Node.js and npm
- [ ] Node.js 20+ installed: `node --version`
- [ ] npm 9+ installed: `npm --version`

### Docker
- [ ] Docker installed: `docker --version`
- [ ] Docker Compose installed: `docker-compose --version`
- [ ] Docker daemon running: `docker ps`

## ✅ Project Setup

### Initial Configuration
- [ ] Repository cloned/created
- [ ] Dependencies installed: `npm install` completed successfully
- [ ] `.env` file created from `.env.example`
- [ ] `.env.test` file exists

### Directory Structure
- [ ] All source directories exist: `src/api`, `src/core`, `src/services`, etc.
- [ ] Test directories exist: `tests/unit`, `tests/integration`, `tests/e2e`
- [ ] Storage directories created: `storage/keys`, `storage/documents`
- [ ] Logs directory exists: `logs/`

## ✅ Docker Services

### PostgreSQL (Main Database)
- [ ] Container running: `docker ps | grep dbn-postgres`
- [ ] Health check passing: `docker exec dbn-postgres pg_isready -U dbn_user -d dbn_platform`
- [ ] Can connect: `docker exec -it dbn-postgres psql -U dbn_user -d dbn_platform -c "SELECT 1;"`
- [ ] Port 5432 accessible from host

### PostgreSQL (Test Database)
- [ ] Container running: `docker ps | grep dbn-postgres-test`
- [ ] Port 5433 accessible from host

### Redis
- [ ] Container running: `docker ps | grep dbn-redis`
- [ ] Health check passing: `docker exec dbn-redis redis-cli ping`
- [ ] Port 6379 accessible from host

### pgAdmin (Optional)
- [ ] Container running: `docker ps | grep dbn-pgadmin`
- [ ] Web interface accessible: http://localhost:5050
- [ ] Can login with admin@dbn.local / admin

## ✅ TypeScript Configuration

### Compilation
- [ ] TypeScript compiles without errors: `npm run build`
- [ ] Type checking passes: `npm run typecheck`
- [ ] No compilation errors in `dist/` folder

### Module Resolution
- [ ] Path aliases work: `@/config`, `@/utils`, etc.
- [ ] Imports resolve correctly in IDE

## ✅ Code Quality Tools

### ESLint
- [ ] ESLint runs: `npm run lint`
- [ ] No critical errors (warnings OK for now)
- [ ] Auto-fix works: `npm run lint:fix`

### Prettier
- [ ] Prettier runs: `npm run format:check`
- [ ] Auto-format works: `npm run format`
- [ ] All files formatted consistently

## ✅ Application Startup

### Development Server
- [ ] Server starts: `npm run dev`
- [ ] No startup errors in console
- [ ] Server listens on port 3000
- [ ] Hot reload works when editing files

### Database Connection
- [ ] Application connects to PostgreSQL
- [ ] Connection pool initialized
- [ ] No database connection errors in logs

### Basic Endpoints
- [ ] Health check responds: `curl http://localhost:3000/health`
- [ ] Returns JSON with "healthy" status
- [ ] API version endpoint works: `curl http://localhost:3000/api/version`

## ✅ Testing Infrastructure

### Jest Configuration
- [ ] Jest config valid: `npm test -- --listTests`
- [ ] Test setup file loads correctly

### Unit Tests
- [ ] Unit tests run: `npm run test:unit`
- [ ] Example AppError tests pass
- [ ] Test coverage generated

### Integration Tests
- [ ] Integration tests run: `npm run test:integration`
- [ ] Example API tests pass (health, version, 404)
- [ ] Supertest working correctly

### Test Coverage
- [ ] Coverage report generates: `npm run test:coverage`
- [ ] Coverage directory created: `coverage/`
- [ ] HTML report accessible: `coverage/lcov-report/index.html`

## ✅ Configuration Validation

### Environment Variables
- [ ] `.env` file has all required variables
- [ ] Config file loads without errors: Check `src/config/app.config.ts`
- [ ] Zod validation passes for all configs
- [ ] Database credentials match docker-compose.yml

### Security Settings
- [ ] JWT secrets are set (not default in production!)
- [ ] Encryption key is set (not default in production!)
- [ ] CORS origins configured
- [ ] Rate limiting configured

## ✅ Development Tools

### Scripts
- [ ] All package.json scripts are defined
- [ ] Setup script is executable: `./scripts/setup-dev.sh`
- [ ] Database reset script exists

### Git
- [ ] `.gitignore` configured correctly
- [ ] No sensitive files tracked (`.env`, `keys/`, etc.)
- [ ] Node modules ignored

## ✅ Documentation

### Core Documentation
- [ ] README.md exists and is complete
- [ ] PROJECT_STRUCTURE.md describes folder layout
- [ ] DEVELOPMENT.md has development guide
- [ ] This checklist exists

### Code Documentation
- [ ] Types have JSDoc comments (where needed)
- [ ] Complex functions documented
- [ ] Configuration well commented

## ✅ Performance Checks

### Startup Time
- [ ] Server starts in < 5 seconds
- [ ] Database connection established quickly
- [ ] No unusual delays during startup

### Resource Usage
- [ ] Check Docker stats: `docker stats`
- [ ] PostgreSQL uses < 100MB RAM
- [ ] Redis uses < 50MB RAM
- [ ] Node process uses < 200MB RAM (dev mode)

## ✅ Error Handling

### Application Errors
- [ ] Custom error classes defined
- [ ] Global error handler working
- [ ] Operational vs non-operational errors distinguished
- [ ] Error responses have consistent format

### Test Error Endpoint
- [ ] 404 handler works for non-existent routes
- [ ] Error includes proper status code and message
- [ ] Stack traces only in development mode

## ✅ Logging

### Logger Configuration
- [ ] Winston logger initialized
- [ ] Log files created in `logs/` directory
- [ ] Console logging works with colors
- [ ] Different log levels work (debug, info, warn, error)

### Log Output
- [ ] Application logs startup information
- [ ] Request logging captures HTTP requests
- [ ] Error logging includes stack traces
- [ ] Log rotation configured

## ✅ Production Readiness (Warnings)

### Security Warnings
- [ ] ⚠️ Change default database passwords before production
- [ ] ⚠️ Change JWT secrets before production
- [ ] ⚠️ Change encryption keys before production
- [ ] ⚠️ Enable SSL for database in production
- [ ] ⚠️ Update CORS origins for production domains

### Configuration Warnings
- [ ] ⚠️ Review rate limiting settings for production
- [ ] ⚠️ Configure proper logging for production
- [ ] ⚠️ Set up monitoring/alerting
- [ ] ⚠️ Configure backup strategy
- [ ] ⚠️ Review and adjust pool sizes

## 🎯 Final Verification

### Complete Test Suite
```bash
# Run all checks in sequence
npm run typecheck && \
npm run lint && \
npm run format:check && \
npm test
```
- [ ] All checks pass

### Manual Verification
1. [ ] Start fresh: `npm run docker:down && npm run docker:up`
2. [ ] Start server: `npm run dev`
3. [ ] Visit: http://localhost:3000/health
4. [ ] Response looks good
5. [ ] Check logs: No errors
6. [ ] Stop gracefully: Ctrl+C
7. [ ] Services stop cleanly

### Clean State Test
```bash
# Start from scratch
npm run docker:down
rm -rf node_modules dist coverage
npm install
npm run docker:up
npm run dev
```
- [ ] Everything still works

## 📊 Phase 0 Completion Criteria

All of the following must be ✅ to consider Phase 0 complete:

- [x] Project structure established
- [x] All configuration files created
- [x] Docker environment working
- [x] TypeScript compiling
- [x] Tests passing
- [x] Linting configured
- [x] Development server running
- [x] Documentation complete

## 🚀 Ready for Phase 1?

Before moving to Phase 1 (Core Identity):

- [ ] All items in this checklist are ✅
- [ ] No blocking issues remain
- [ ] Team has reviewed setup
- [ ] Development environment documented
- [ ] CI/CD pipeline configured (if applicable)

## Notes

Use this section to track any issues or deviations:

```
Date: ___________
Issues Found:


Resolutions:


```

---

**Phase 0 Status**: ⬜ Not Started | ⏳ In Progress | ✅ Complete

**Completed By**: _______________ **Date**: ___________

**Reviewed By**: _______________ **Date**: ___________
