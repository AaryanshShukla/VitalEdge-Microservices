# VitalEdge Patient Management System

A production-grade microservices architecture demonstrating modern Java/Spring Boot patterns for healthcare clinic management.

---

## Project Overview

**VitalEdge** is a microservices-based patient management system designed to handle clinic operations including patient registration, appointment scheduling, billing, and analytics.

### Why Microservices?

| Concern | Monolith Approach | Microservices Approach |
|---------|-------------------|------------------------|
| Scaling | Scale entire app | Scale individual services (e.g., patient-service during peak hours) |
| Team ownership | Shared codebase conflicts | Independent deployment per team |
| Technology choice | Single stack | Right tool per service (REST, gRPC, Kafka) |
| Failure isolation | Single point of failure | Circuit breakers, graceful degradation |

### Problem Domain

Healthcare clinics need to:
- Register and manage patient records securely
- Schedule and track appointments
- Generate billing records
- Analyze operational patterns asynchronously

This system demonstrates how microservices address these requirements with clear service boundaries, event-driven communication, and independent data stores.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENTS                                        │
│                     (Web App / Mobile / CLI)                                │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │ HTTPS
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY (:4004)                               │
│                    Spring Cloud Gateway + JWT Filter                        │
│              ┌──────────────────────────────────────────┐                   │
│              │  Routes:                                 │                   │
│              │    /auth/**    → auth-service            │                   │
│              │    /api/patients/** → patient-service    │                   │
│              │    /api/appointments/** → patient-service│                   │
│              └──────────────────────────────────────────┘                   │
└────────────────────────┬────────────────────────┬───────────────────────────┘
                         │                        │
          ┌──────────────┴──────────┐    ┌───────┴────────────────┐
          ▼                         ▼    ▼                        │
┌─────────────────┐     ┌─────────────────────────┐               │
│  AUTH-SERVICE   │     │    PATIENT-SERVICE      │               │
│    (:4005)      │     │       (:4000)           │               │
│                 │     │                         │               │
│ • User login    │     │ • Patient CRUD          │               │
│ • JWT issuance  │     │ • Appointment CRUD      │     ┌─────────┴─────────┐
│ • Role claims   │     │ • RBAC enforcement      │     │ BILLING-SERVICE   │
│                 │     │ • Kafka producer        │     │    (:4001/9001)   │
└────────┬────────┘     └───────────┬─────────────┘     │                   │
         │                          │                    │ • gRPC server     │
         ▼                          │                    │ • Billing records │
┌─────────────────┐                 │                    └───────────────────┘
│   PostgreSQL    │                 │
│   (auth-db)     │                 ▼
│    :5433        │     ┌───────────────────────┐
└─────────────────┘     │       KAFKA           │
                        │   (broker :9094)      │
┌─────────────────┐     │                       │
│   PostgreSQL    │     │  Topics:              │
│  (patient-db)   │◄────┤   • patient           │
│    :5434        │     │   • appointment       │
└─────────────────┘     └───────────┬───────────┘
                                    │
                                    ▼
                        ┌───────────────────────┐
                        │  ANALYTICS-SERVICE    │
                        │      (:4002)          │
                        │                       │
                        │ • Kafka consumer      │
                        │ • Event processing    │
                        │ • Metrics aggregation │
                        └───────────────────────┘
```

### Service Responsibilities

| Service | Port | Responsibility | Communication |
|---------|------|----------------|---------------|
| **api-gateway** | 4004 | Route requests, JWT validation, header injection | REST (inbound), HTTP (outbound) |
| **auth-service** | 4005 | User authentication, JWT token generation | REST, PostgreSQL |
| **patient-service** | 4000 | Patient/Appointment CRUD, event publishing | REST, Kafka, gRPC (to billing), PostgreSQL |
| **billing-service** | 4001 (REST), 9001 (gRPC) | Billing record management | gRPC, REST |
| **analytics-service** | 4002 | Consume events, derive metrics | Kafka consumer |

---

## Security Model

### Authentication Flow

```
1. Client → POST /auth/login (email, password)
2. auth-service → Validate credentials against PostgreSQL
3. auth-service → Generate JWT with claims: { sub: email, role: "ADMIN" }
4. Client → Receives token
5. Client → GET /api/patients (Authorization: Bearer <token>)
6. api-gateway → Validate JWT signature
7. api-gateway → Extract role, inject X-User-Role header
8. patient-service → RoleHeaderAuthFilter reads header
9. patient-service → @PreAuthorize enforces access
```

### Role-Based Access Control (RBAC)

| Endpoint | ADMIN | DOCTOR | RECEPTIONIST |
|----------|-------|--------|--------------|
| GET /patients | ✅ | ✅ | ✅ |
| POST /patients | ✅ | ✅ | ❌ |
| PUT /appointments/{id}/status | ✅ | ✅ | ❌ |
| GET /appointments/patient/{id} | ✅ | ✅ | ✅ |

### Trust Boundaries

- **Gateway ↔ Services**: Internal network, X-User-Role header trusted
- **Services ↔ Databases**: Connection pooling with credentials
- **JWT Secret**: Shared between auth-service and api-gateway

---

## Event-Driven Components

### Kafka Topics

| Topic | Producer | Consumer | Event Types |
|-------|----------|----------|-------------|
| `patient` | patient-service | analytics-service | PATIENT_CREATED |
| `appointment` | patient-service | analytics-service | APPOINTMENT_CREATED, APPOINTMENT_STATUS_UPDATED |

### Why Async for Analytics?

1. **Decoupling**: Patient operations complete without waiting for analytics
2. **Resilience**: Analytics downtime doesn't affect core operations
3. **Scalability**: Analytics can replay events, process at own pace
4. **Audit trail**: Kafka retention provides event sourcing capability

### Event Schema (Protobuf)

```protobuf
message AppointmentEvent {
  string appointmentId = 1;
  string patientId = 2;
  string doctorName = 3;
  string appointmentTime = 4;
  string status = 5;
  string eventType = 6;
}
```

---

## Infrastructure as Code (AWS)

### CDK Stack Resources

The `infrastructure/` module contains AWS CDK (Java) that synthesizes CloudFormation:

| Resource Type | Purpose |
|---------------|---------|
| `AWS::EC2::VPC` | Isolated network with public/private subnets |
| `AWS::RDS::DBInstance` (x2) | PostgreSQL for auth-service and patient-service |
| `AWS::MSK::Cluster` | Managed Kafka for event streaming |
| `AWS::ECS::Cluster` | Fargate container orchestration |
| `AWS::ECS::Service` (x5) | One per microservice |
| `AWS::ElasticLoadBalancingV2::LoadBalancer` | ALB for API Gateway ingress |

### Template Location

```
infrastructure/cdk.out/localstack.template.json
```

### LocalStack Limitations

| Feature | LocalStack Support | Production AWS |
|---------|-------------------|----------------|
| VPC/Subnets | ✅ Full | ✅ |
| RDS | ⚠️ Simulated (no real Postgres) | ✅ |
| MSK (Kafka) | ⚠️ Limited API mocking | ✅ |
| ECS Fargate | ❌ No container execution | ✅ |
| ALB | ⚠️ Partial routing | ✅ |

> **Design Decision**: LocalStack validates CloudFormation syntax but does not run actual containers. Docker Compose is the recommended local runtime.

---

## Local Development

### Prerequisites

- Docker Desktop (v20+)
- No AWS CLI required for local demo

### Quick Start

```bash
# Start all services
cd d:\Projs\Java\java-spring-microservices-main
docker compose up -d

# Verify health
curl http://localhost:4005/actuator/health  # auth-service
curl http://localhost:4000/actuator/health  # patient-service
```

### Example API Flow

```bash
# 1. Login
TOKEN=$(curl -s -X POST http://localhost:4005/login \
  -H "Content-Type: application/json" \
  -d '{"email":"testuser@test.com","password":"password123"}' | jq -r .token)

# 2. Create Patient
curl -X POST http://localhost:4004/api/patients \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@clinic.com","address":"123 Main St","dateOfBirth":"1990-01-15","registeredDate":"2024-01-01"}'

# 3. List Patients
curl http://localhost:4004/api/patients -H "Authorization: Bearer $TOKEN"
```

### Seeded Users

| Email | Password | Role |
|-------|----------|------|
| testuser@test.com | password123 | ADMIN |
| doctor@test.com | password123 | DOCTOR |
| receptionist@test.com | password123 | RECEPTIONIST |

---

## Local Demo vs Production Deployment

| Aspect | Local (Docker Compose) | Production (AWS) |
|--------|------------------------|------------------|
| **Container orchestration** | Docker Compose | ECS Fargate |
| **Database** | PostgreSQL containers | RDS PostgreSQL |
| **Message broker** | Single Kafka container | MSK (managed) |
| **Load balancing** | Direct port mapping | Application Load Balancer |
| **Service discovery** | Docker DNS | ECS Service Discovery |
| **Secrets management** | Environment variables | AWS Secrets Manager |

### Why This Separation?

1. **Developer productivity**: Compose starts in seconds, no AWS costs
2. **Consistent APIs**: Same REST/Kafka contracts regardless of runtime
3. **IaC validation**: CDK template is always deployable to real AWS
4. **Interview clarity**: Demonstrates understanding of local vs cloud tradeoffs

---

## Design Decisions & Tradeoffs

### 1. Docker Compose for Local Demo

**Decision**: Use Docker Compose instead of LocalStack for local development.

**Rationale**:
- LocalStack excels at S3/Lambda/DynamoDB but has limited ECS/MSK support
- Compose runs real containers with real databases
- No AWS CLI dependency for developers

**Tradeoff**: Local environment differs from production orchestration (Compose vs ECS).

### 2. Synchronous REST + Asynchronous Kafka

**Decision**: Patient CRUD is REST; analytics processing is Kafka-based.

**Rationale**:
- CRUD requires immediate response (create patient → return ID)
- Analytics can tolerate latency (event processing, aggregation)

**Tradeoff**: Kafka adds operational complexity but enables decoupling.

### 3. Gateway-Level JWT Validation

**Decision**: Validate JWTs at the gateway, not in each service.

**Rationale**:
- Single point of authentication enforcement
- Services trust the X-User-Role header (internal network)

**Tradeoff**: Services cannot validate tokens independently (assumes trusted network).

### 4. Database per Service

**Decision**: Separate PostgreSQL instances for auth and patient data.

**Rationale**:
- Loose coupling between services
- Independent scaling and backup policies
- GDPR compliance (patient data isolation)

**Tradeoff**: No cross-service joins; requires API calls or event replication.

---

## Future Enhancements

- [ ] **Distributed tracing**: OpenTelemetry + Jaeger integration
- [ ] **Circuit breakers**: Resilience4j for gRPC/REST calls
- [ ] **CI/CD pipeline**: GitHub Actions → ECR → ECS deployment
- [ ] **API versioning**: `/v1/`, `/v2/` path prefixes
- [ ] **Rate limiting**: Gateway-level throttling
- [ ] **Audit logging**: Immutable event log for compliance

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Language | Java 21 |
| Framework | Spring Boot 3.x, Spring Cloud Gateway |
| Build | Maven |
| Containers | Docker, Docker Compose |
| Databases | PostgreSQL 17 |
| Messaging | Apache Kafka |
| Serialization | Protobuf (events), JSON (REST) |
| IaC | AWS CDK (Java) |
| Authentication | JWT (jjwt library) |

---

## Interview Talking Points

1. **Microservices boundaries**: Each service owns its data and has a single responsibility (auth, patients, billing, analytics).

2. **Event-driven architecture**: Kafka decouples patient operations from analytics, enabling independent scaling and failure isolation.

3. **Security layering**: JWT validation at gateway, RBAC at service level using Spring Security @PreAuthorize annotations.

4. **Infrastructure as Code**: AWS CDK generates CloudFormation for reproducible, version-controlled infrastructure.

5. **Local/Production parity**: Docker Compose mirrors production service topology; same APIs, different orchestration.

6. **Database per service**: Enforces loose coupling, enables independent evolution, supports data isolation requirements.

7. **Protocol diversity**: REST for synchronous client APIs, gRPC for efficient service-to-service (billing), Kafka for async events.

8. **Observability**: Structured logging with correlation IDs, Micrometer metrics, Actuator health endpoints.

---

## License

MIT License - see LICENSE file for details.