# Decentralized Business Network (DBN) Platform

Enterprise-grade platform for decentralized identity, verifiable credentials, and business process orchestration using DID, DIDComm, OpenID4VC, and BPMN.

## 🚀 Features

- **Decentralized Identity (DID)**: Support for `did:web` and `did:peer` methods
- **DIDComm Messaging**: Peer-to-peer encrypted communication
- **Verifiable Credentials**: DIDComm and OpenID4VC credential issuance/verification
- **BPMN Process Engine**: Business workflow orchestration
- **Document Exchange**: UBL invoice handling and document management
- **Trust Registry**: Manage trusted entities and relationships
- **Enterprise Security**: JWT authentication, rate limiting, and encryption

## 📋 Prerequisites

- Node.js 20+ and npm 9+
- Docker and Docker Compose
- PostgreSQL 16+ (via Docker)
- Redis 7+ (via Docker)

## 🛠️ Quick Start

### 1. Clone and Install

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Update .env with your configuration
```

### 2. Start Development Environment

```bash
# Start PostgreSQL and Redis using Docker
npm run docker:up

# Wait for services to be healthy (check with docker ps)
```

### 3. Run the Application

```bash
# Development mode with hot reload
npm run dev

# Or build and run production mode
npm run build
npm start
```

The server will start on `http://localhost:3000`

### 4. Verify Installation

```bash
# Check health endpoint
curl http://localhost:3000/health

# Check API version
curl http://localhost:3000/api/version
```

## 📁 Project Structure

```
dbn-platform/
├── src/
│   ├── api/              # REST API endpoints
│   ├── core/             # Core business logic (DID, DIDComm, etc.)
│   ├── services/         # Business services
│   ├── repositories/     # Data access layer
│   ├── database/         # Database migrations and connection
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utilities (logger, errors, crypto)
│   ├── config/           # Configuration files
│   ├── app.ts            # Express app setup
│   └── server.ts         # Server entry point
├── tests/
│   ├── unit/             # Unit tests
│   ├── integration/      # Integration tests
│   ├── e2e/              # End-to-end tests
│   └── helpers/          # Test utilities
├── docker/               # Docker configuration
└── docs/                 # Documentation
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test suites
npm run test:unit
npm run test:integration
npm run test:e2e
```

## 🔧 Development Commands

```bash
# Development
npm run dev              # Start dev server with hot reload
npm run build            # Build TypeScript to JavaScript
npm start                # Start production server

# Code Quality
npm run lint             # Run ESLint
npm run lint:fix         # Fix linting issues
npm run format           # Format code with Prettier
npm run format:check     # Check formatting
npm run typecheck        # Run TypeScript type checking

# Database
npm run db:migrate       # Run database migrations
npm run db:seed          # Seed database with test data
npm run db:reset         # Reset database

# Docker
npm run docker:up        # Start Docker services
npm run docker:down      # Stop Docker services
npm run docker:logs      # View Docker logs
```

## 🗄️ Database Management

### Using Docker

Services are defined in `docker-compose.yml`:
- **PostgreSQL**: localhost:5432 (main database)
- **PostgreSQL Test**: localhost:5433 (test database)
- **Redis**: localhost:6379
- **pgAdmin**: http://localhost:5050 (web interface)

### pgAdmin Access

- URL: http://localhost:5050
- Email: admin@dbn.local
- Password: admin

### Database Credentials

See `.env.example` for default credentials. **Change these in production!**

## 🔐 Security Considerations

### Development vs Production

The `.env.example` file contains **insecure defaults** for development. Before deploying to production:

1. Generate strong secrets:
   ```bash
   # Generate JWT secret (64 characters)
   openssl rand -base64 64
   
   # Generate encryption key (32 bytes)
   openssl rand -base64 32
   ```

2. Update all passwords and secrets in `.env`
3. Enable SSL for database connections
4. Use proper CORS origins
5. Configure rate limiting appropriately
6. Review and update security headers

## 📚 Implementation Phases

The platform is being built in phases:

- [x] **Phase 0**: Project Setup (current)
- [ ] **Phase 1**: Core Identity (did:web, did:peer)
- [ ] **Phase 2**: DIDComm Connections & Trust
- [ ] **Phase 3**: Credentials (DIDComm + OpenID4VC)
- [ ] **Phase 4**: REST API
- [ ] **Phase 5**: BPMN Process Engine
- [ ] **Phase 6**: Document Exchange
- [ ] **Phase 7**: Advanced Features

## 🔍 Code Quality Standards

This project enforces strict TypeScript and code quality standards:

- **Strict TypeScript**: All strict mode options enabled
- **ESLint**: Enforced code style and best practices
- **Prettier**: Consistent code formatting
- **Test Coverage**: Minimum 70% coverage required
- **Type Safety**: No `any` types allowed

## 📖 API Documentation

API documentation will be available at `/api/docs` once implemented using OpenAPI/Swagger specifications.

## 🤝 Contributing

1. Follow the established folder structure
2. Write tests for all new features
3. Ensure all tests pass: `npm test`
4. Run linting: `npm run lint:fix`
5. Format code: `npm run format`
6. Check types: `npm run typecheck`

## 📝 Environment Variables

Key environment variables (see `.env.example` for complete list):

- `NODE_ENV`: Environment (development/production/test)
- `PORT`: Server port (default: 3000)
- `DB_*`: PostgreSQL configuration
- `REDIS_*`: Redis configuration
- `JWT_SECRET`: JWT signing secret
- `DID_WEB_DOMAIN`: Domain for did:web identifiers
- `DIDCOMM_SERVICE_ENDPOINT`: DIDComm message endpoint
- `BPMN_ENGINE_ENABLED`: Enable/disable BPMN engine

## 🐛 Troubleshooting

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>
```

### Docker Services Not Starting

```bash
# Check Docker logs
npm run docker:logs

# Reset Docker environment
npm run docker:down
docker system prune -a
npm run docker:up
```

### Database Connection Issues

1. Ensure Docker containers are running: `docker ps`
2. Check database logs: `docker logs dbn-postgres`
3. Verify credentials in `.env` match `docker-compose.yml`

## 📄 License

MIT

## 🙏 Acknowledgments

Built with:
- Express.js - Web framework
- TypeScript - Type safety
- PostgreSQL - Database
- Redis - Caching
- DIDComm - Decentralized messaging
- BPMN - Process orchestration

---

**Status**: Phase 0 Complete ✅ | Ready for Phase 1 Development

For questions or issues, please create an issue in the repository.
