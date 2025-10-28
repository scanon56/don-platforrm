# Decentralized Business Network Platform - Project Structure

## Overview
This document describes the folder structure and organization of the DBN Platform.

## Directory Structure

```
dbn-platform/
├── src/
│   ├── api/                      # REST API layer
│   │   ├── controllers/          # Request handlers
│   │   ├── middleware/           # Express middleware
│   │   ├── routes/               # API route definitions
│   │   └── validators/           # Request validation schemas
│   │
│   ├── core/                     # Core business logic
│   │   ├── identity/             # DID management (did:web, did:peer)
│   │   ├── didcomm/              # DIDComm protocol implementation
│   │   ├── credentials/          # Verifiable Credentials (DIDComm + OpenID4VC)
│   │   ├── connections/          # P2P connection management
│   │   ├── trust/                # Trust registry and verification
│   │   ├── processes/            # BPMN process engine integration
│   │   └── documents/            # Document exchange (UBL, etc.)
│   │
│   ├── services/                 # Business logic services
│   │   ├── identity/             # Identity services
│   │   ├── messaging/            # DIDComm messaging services
│   │   ├── credential/           # Credential issuance/verification
│   │   ├── workflow/             # BPMN workflow services
│   │   └── document/             # Document processing services
│   │
│   ├── repositories/             # Data access layer
│   │   ├── identity/             # DID and key repositories
│   │   ├── connection/           # Connection repositories
│   │   ├── credential/           # Credential repositories
│   │   └── process/              # Process instance repositories
│   │
│   ├── database/                 # Database configuration
│   │   ├── migrations/           # Database migrations
│   │   ├── seeders/              # Seed data
│   │   └── connection.ts         # DB connection setup
│   │
│   ├── types/                    # TypeScript type definitions
│   │   ├── did.types.ts          # DID-related types
│   │   ├── didcomm.types.ts      # DIDComm message types
│   │   ├── credential.types.ts   # VC types
│   │   └── api.types.ts          # API types
│   │
│   ├── utils/                    # Utility functions
│   │   ├── crypto/               # Cryptographic utilities
│   │   ├── validation/           # Validation helpers
│   │   ├── logger/               # Logging utilities
│   │   └── errors/               # Custom error classes
│   │
│   ├── config/                   # Configuration
│   │   ├── app.config.ts         # Application config
│   │   ├── database.config.ts    # Database config
│   │   └── security.config.ts    # Security settings
│   │
│   ├── app.ts                    # Express app setup
│   └── server.ts                 # Server entry point
│
├── tests/
│   ├── unit/                     # Unit tests
│   ├── integration/              # Integration tests
│   ├── e2e/                      # End-to-end tests
│   ├── fixtures/                 # Test data
│   └── helpers/                  # Test utilities
│
├── docs/                         # Documentation
│   ├── api/                      # API documentation
│   ├── architecture/             # Architecture diagrams
│   └── guides/                   # Implementation guides
│
├── scripts/                      # Build and utility scripts
│   ├── setup-dev.sh              # Development setup
│   └── db-reset.sh               # Database reset script
│
├── docker/                       # Docker configuration
│   ├── postgres/                 # PostgreSQL setup
│   └── redis/                    # Redis setup
│
└── .github/                      # GitHub workflows (optional)
    └── workflows/                # CI/CD pipelines
```

## Key Design Principles

1. **Separation of Concerns**: Clear boundaries between API, business logic, and data layers
2. **Domain-Driven Design**: Core domain logic isolated from infrastructure
3. **Testability**: Structure supports unit, integration, and e2e testing
4. **Scalability**: Modular design allows independent scaling of components
5. **Type Safety**: Comprehensive TypeScript types throughout
