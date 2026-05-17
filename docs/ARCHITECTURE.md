# Production Architecture

## Frontend

- React or Next.js PWA with authenticated app shell.
- Local optimistic state for diary interactions, synced through API.
- Installable PWA with offline shell, cached static content, and background sync for diary events.
- UI modules: onboarding, dashboard, diary, labs, coach, ideas, products, plan, profile, reminders.

## Backend

- API gateway with auth, rate limiting, request validation, audit metadata, and feature flags.
- Domain services:
  - User Profile Service
  - Daily Summary Service
  - Food and Water Log Service
  - Lab Upload and OCR Service
  - Product Catalog Service
  - Recommendation Service
  - AI Agent Service
  - Notification Service
  - Analytics Service
  - Admin Panel API

## Database

- Relational database for users, profiles, logs, products, plans, purchases, consents, and audit events.
- Object storage for uploaded lab files with encrypted buckets and retention policies.
- Vector database for RAG indexes.
- Event stream or queue for analytics, ingestion, OCR, recommendation refresh, and notification scheduling.

## AI Agent Service

- Receives redacted user context, not raw sensitive data by default.
- Builds a context packet from profile, diary, labs, recommendation history, catalog, and RAG retrieval.
- Applies safety policy before and after LLM generation.
- Returns structured answer:
  - short conclusion
  - explanation
  - concrete actions
  - optional products
  - medical disclaimer
  - citations when RAG content was used

## Recommendation Service

- Combines rules, product eligibility, contraindication checks, behavioral signals, and ranking.
- Requires explainability for every product recommendation.
- Enforces placement rules:
  - dashboard: maximum 1-2 products
  - chat: only if question context is relevant
  - labs: only as “можно изучить”
  - ideas: as optional support

## Analytics

- Tracks activation, diary usage, water actions, lab upload, chat intents, recommendation impressions, product detail views, add-to-plan, purchases, and opt-outs.
- Separates product analytics from health data where possible.
- Uses privacy-aware aggregation for reports.

## Admin Panel

- Product catalog management.
- Article and knowledge base ingestion.
- Recommendation rule configuration.
- Safety policy management.
- Analytics dashboards.
- Content review and stale-source monitoring.

## Security And Compliance

- Explicit consent before processing health or wellness data.
- Separate sensitive health data storage with encryption at rest and in transit.
- RBAC for admin and support access.
- Audit logs for sensitive reads and writes.
- Data deletion and export flows.
- Data minimization and retention policies.
- Redaction and anonymization before sending context to AI.
- Guardrails for pregnancy, chronic conditions, medications, severe symptoms, and lab interpretation.

## Observability

- Request tracing across API, recommendation service, AI service, RAG retrieval, and catalog.
- Metrics for latency, error rate, LLM cost, retrieval quality, recommendation CTR, and safety-block rate.
- Alerting for OCR failures, unsafe output attempts, stale knowledge sources, and abnormal API usage.
