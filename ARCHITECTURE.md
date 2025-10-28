# DBN Platform - Architecture Overview

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Applications                       │
│  (Web App, Mobile App, External Systems, Business Partners)     │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            │ HTTPS/REST/DIDComm
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│                     API Gateway / Load Balancer                  │
│                    (Rate Limiting, CORS, Helmet)                 │
└───────────────────────────┬─────────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│                        Express.js Application                    │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              API Layer (src/api/)                        │   │
│  │  ┌──────────┐  ┌───────────┐  ┌─────────────┐          │   │
│  │  │ Routes   │→ │Controllers│→ │ Validators  │          │   │
│  │  └──────────┘  └───────────┘  └─────────────┘          │   │
│  └────────────────────┬────────────────────────────────────┘   │
│                       │                                          │
│  ┌────────────────────▼────────────────────────────────────┐   │
│  │           Service Layer (src/services/)                  │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │   │
│  │  │  Identity   │  │   Messaging  │  │ Credential   │   │   │
│  │  │  Services   │  │   Services   │  │  Services    │   │   │
│  │  └─────────────┘  └──────────────┘  └──────────────┘   │   │
│  │  ┌─────────────┐  ┌──────────────┐                      │   │
│  │  │  Workflow   │  │   Document   │                      │   │
│  │  │  Services   │  │   Services   │                      │   │
│  │  └─────────────┘  └──────────────┘                      │   │
│  └────────────────────┬────────────────────────────────────┘   │
│                       │                                          │
│  ┌────────────────────▼────────────────────────────────────┐   │
│  │            Core Domain Logic (src/core/)                 │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │   │
│  │  │     DID     │  │   DIDComm    │  │ Credentials  │   │   │
│  │  │  (did:web,  │  │  (Messaging, │  │ (DIDComm &   │   │   │
│  │  │  did:peer)  │  │   Protocol)  │  │ OpenID4VC)   │   │   │
│  │  └─────────────┘  └──────────────┘  └──────────────┘   │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐   │   │
│  │  │ Connections │  │     Trust    │  │   Process    │   │   │
│  │  │   (P2P)     │  │   Registry   │  │ (BPMN Eng.)  │   │   │
│  │  └─────────────┘  └──────────────┘  └──────────────┘   │   │
│  └────────────────────┬────────────────────────────────────┘   │
│                       │                                          │
│  ┌────────────────────▼────────────────────────────────────┐   │
│  │        Repository Layer (src/repositories/)              │   │
│  │           (Data Access & Persistence)                    │   │
│  └────────────────────┬────────────────────────────────────┘   │
│                       │                                          │
└───────────────────────┼──────────────────────────────────────────┘
                        │
        ┌───────────────┼───────────────┐
        │               │               │
┌───────▼──────┐ ┌──────▼─────┐ ┌──────▼──────┐
│  PostgreSQL  │ │    Redis   │ │File Storage │
│  (Primary DB)│ │  (Caching) │ │ (Documents, │
│              │ │            │ │    Keys)    │
└──────────────┘ └────────────┘ └─────────────┘
```

## Layer Responsibilities

### 1. API Layer (`src/api/`)
**Purpose:** HTTP request handling and validation

- **Routes:** Define API endpoints and map to controllers
- **Controllers:** Handle HTTP requests/responses, call services
- **Middleware:** Request processing (auth, validation, logging)
- **Validators:** Input validation using Zod schemas

### 2. Service Layer (`src/services/`)
**Purpose:** Business logic orchestration

- Coordinate multiple domain operations
- Transaction management
- Business rule enforcement
- External service integration

### 3. Core Domain Layer (`src/core/`)
**Purpose:** Core business domain logic

- **Identity:** DID creation, resolution, management
- **DIDComm:** Peer-to-peer messaging protocol
- **Credentials:** VC issuance, verification (DIDComm + OpenID4VC)
- **Connections:** P2P connection establishment
- **Trust:** Trust registry and verification
- **Process:** BPMN workflow execution
- **Documents:** Document exchange and UBL handling

### 4. Repository Layer (`src/repositories/`)
**Purpose:** Data access abstraction

- Database queries and persistence
- Data mapping and transformation
- Query optimization
- Connection pooling

## Component Interaction Flow

### Example: Create and Issue Credential

```
Client Request
    │
    │ POST /api/v1/credentials/issue
    │
    ▼
┌─────────────────────────────┐
│  API Layer                  │
│  - Route Handler            │
│  - Validate Request         │
│  - Extract Parameters       │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│  Service Layer              │
│  - CredentialService        │
│  - Orchestrate workflow     │
│  - Handle business logic    │
└────────────┬────────────────┘
             │
             ├─────────────────┐
             │                 │
             ▼                 ▼
┌──────────────────┐  ┌──────────────────┐
│  Core Domain     │  │  Core Domain     │
│  - Credential    │  │  - DID           │
│    Creation      │  │    Resolution    │
│  - Sign with key │  │  - Verify issuer │
└────────┬─────────┘  └──────────────────┘
         │
         ▼
┌─────────────────────────────┐
│  Repository Layer           │
│  - Save credential          │
│  - Update status            │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│  PostgreSQL                 │
│  - Persist data             │
└─────────────────────────────┘
```

## Data Flow Patterns

### 1. Request/Response Pattern
```
Client → Routes → Controllers → Services → Core → Repositories → Database
       ← JSON  ← Format     ← Return   ← Process ← Query      ← Data
```

### 2. Event-Driven Pattern (Future)
```
Event → Event Bus → Handlers → Services → Core → Repositories
```

### 3. Process Orchestration (BPMN)
```
Process Start → BPMN Engine → Service Tasks → Business Logic → Complete
```

## Technology Stack by Layer

| Layer | Technologies |
|-------|-------------|
| **API** | Express.js, Helmet, CORS, Rate Limiting |
| **Service** | TypeScript, Zod validation |
| **Core** | DIDComm, DID Resolvers, BPMN Engine, Crypto |
| **Repository** | PostgreSQL Client (pg), Query Builder |
| **Database** | PostgreSQL 16, Redis 7 |
| **Infrastructure** | Docker, Docker Compose |
| **Development** | TypeScript, Jest, ESLint, Prettier |

## Security Architecture

```
┌─────────────────────────────────────────┐
│         Security Layers                  │
├─────────────────────────────────────────┤
│  1. Network Level                        │
│     - HTTPS/TLS                          │
│     - Firewall rules                     │
│     - Rate limiting                      │
├─────────────────────────────────────────┤
│  2. Application Level                    │
│     - Helmet security headers            │
│     - CORS policies                      │
│     - Input validation (Zod)            │
│     - JWT authentication                 │
├─────────────────────────────────────────┤
│  3. Identity Level                       │
│     - DID-based authentication           │
│     - DIDComm encrypted messaging        │
│     - Verifiable credentials             │
├─────────────────────────────────────────┤
│  4. Data Level                           │
│     - Encrypted storage                  │
│     - Database SSL                       │
│     - Key management                     │
│     - Secure key storage                 │
└─────────────────────────────────────────┘
```

## Database Schema Overview

### Core Tables (Phase 1+)

```sql
-- Identity
dids
├── id (PK)
├── did (unique)
├── method
├── document (JSONB)
├── status
└── timestamps

keys
├── id (PK)
├── did_id (FK)
├── key_id
├── type
├── public_key
├── encrypted_private_key
└── timestamps

-- Connections
connections
├── id (PK)
├── from_did (FK)
├── to_did (FK)
├── state
├── invitation_data (JSONB)
└── timestamps

-- Credentials
credentials
├── id (PK)
├── credential_id
├── issuer_did (FK)
├── subject_did (FK)
├── credential (JSONB)
├── status
└── timestamps

-- Processes
process_instances
├── id (PK)
├── process_definition_id
├── variables (JSONB)
├── state
└── timestamps
```

## Deployment Architecture (Future)

```
┌─────────────────────────────────────────────────────────┐
│                    Load Balancer                         │
└──────────────┬──────────────┬──────────────┬────────────┘
               │              │              │
         ┌─────▼────┐   ┌─────▼────┐  ┌─────▼────┐
         │  App     │   │  App     │  │  App     │
         │Instance 1│   │Instance 2│  │Instance 3│
         └─────┬────┘   └─────┬────┘  └─────┬────┘
               │              │              │
         ┌─────┴──────────────┴──────────────┴─────┐
         │                                          │
    ┌────▼─────┐                            ┌──────▼────┐
    │PostgreSQL│                            │   Redis   │
    │ Primary  │◄──────Replication─────────►│ Cluster   │
    │          │                            │           │
    └──────────┘                            └───────────┘
         │
    ┌────▼─────┐
    │PostgreSQL│
    │ Replica  │
    └──────────┘
```

## Integration Points

### External Integrations
- **DID Networks:** did:web domains, did:peer networks
- **Credential Issuers:** External VC issuers (OpenID4VC)
- **Business Partners:** B2B integrations via DIDComm
- **Document Systems:** ERP, CRM, Document Management
- **Blockchain:** (Future) For anchoring/verification

### Internal Integrations
- **BPMN Engine:** Process orchestration
- **Trust Registry:** Trusted entity verification
- **Key Management:** Secure key storage
- **Logging:** Winston → Centralized logging
- **Monitoring:** (Future) Prometheus, Grafana

## Scalability Considerations

### Horizontal Scaling
- **Stateless API Servers:** Can run multiple instances
- **Load Balancing:** Distribute requests across instances
- **Session Storage:** Use Redis for shared sessions

### Vertical Scaling
- **Database:** Increase PostgreSQL resources
- **Caching:** Redis for frequently accessed data
- **Connection Pooling:** Optimize database connections

### Performance Optimization
- **Caching Strategy:** Redis for DID documents, credentials
- **Database Indexes:** On frequently queried columns
- **Query Optimization:** Analyze and optimize slow queries
- **Compression:** Gzip responses
- **Rate Limiting:** Prevent abuse

## Monitoring & Observability (Future)

```
Application
    │
    ├─→ Logs (Winston) → Log Aggregator → Kibana
    │
    ├─→ Metrics → Prometheus → Grafana
    │
    └─→ Traces → OpenTelemetry → Jaeger
```

## Key Design Principles

1. **Separation of Concerns:** Clear layer boundaries
2. **Dependency Injection:** Loose coupling between components
3. **Type Safety:** Strict TypeScript throughout
4. **Error Handling:** Consistent error responses
5. **Security First:** Multiple security layers
6. **Testability:** Easy to test at all layers
7. **Scalability:** Designed for growth
8. **Maintainability:** Clean code, good documentation

## Phase Implementation Roadmap

```
Phase 0: Project Setup ✅
    │
    ├─→ Phase 1: Core Identity (DID)
    │       │
    │       ├─→ Phase 2: DIDComm & Connections
    │       │       │
    │       │       ├─→ Phase 3: Credentials (VC)
    │       │       │       │
    │       │       │       ├─→ Phase 4: REST API
    │       │       │       │       │
    │       │       │       │       ├─→ Phase 5: BPMN Engine
    │       │       │       │       │       │
    │       │       │       │       │       ├─→ Phase 6: Documents
    │       │       │       │       │       │       │
    │       │       │       │       │       │       └─→ Phase 7: Advanced
```

Each phase builds on the previous, maintaining clean architecture throughout.
