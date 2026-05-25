# High-Scale Notification Gateway Engine

A production-grade, distributed background notification system built to ingest requests at high speeds and process email deliveries asynchronously.

## 🏗️ Architecture Overview
The system utilizes a decoupled **Producer-Consumer** model to maximize API throughput and insulate the database from traffic spikes.

- **Express API Gateway (Producer):** Receives incoming traffic, validates data parameters against PostgreSQL templates, and immediately hands off payloads to the message broker with a fast `202 Accepted` response.
- **Docker Redis & BullMQ (Message Broker):** Acts as a resilient buffering layer holding asynchronous job streams in memory.
- **Background Worker (Consumer):** An isolated task engine running concurrently to pull queued jobs, execute real SMTP handshakes via Nodemailer, and update log registries.

## 🛠️ Tech Stack & Key Implementations
- **Runtime:** Node.js (Express)
- **Database:** PostgreSQL (Relational logs and notification templates)
- **Caching/Queueing:** Redis (Docker Container) & BullMQ
- **Mail Utility:** Nodemailer (SMTP configuration with Ethereal testing architecture)
- **Resiliency:** Engineered **Exponential Backoff Retries** (3 execution attempts with progressive time scaling) to successfully navigate downstream provider blackouts.
- **Memory Optimization:** Configured automatic data purging on job finalization to prevent Redis memory bloat.
