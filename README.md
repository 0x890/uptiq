<p align="center">
  <img src="12.png" alt="Uptiq Logo" width="72" />
</p>

<h1 align="center">Uptiq</h1>
<p align="center"><strong>Open-source status page and incident intelligence platform with autonomous anomaly detection.</strong></p>

<p align="center">
  <a href="#-quick-start">Quick Start</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-screenshots">Screenshots</a> ·
  <a href="#-why-uptiq">Why Uptiq</a> ·
  <a href="#-architecture">Architecture</a> ·
  <a href="#-api-reference">API Reference</a> ·
  <a href="#-configuration">Configuration</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" />
  <img src="https://img.shields.io/badge/docker-compose-ready-2496ED?logo=docker" />
  <img src="https://img.shields.io/badge/Next.js-14-black?logo=next.js" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-316192?logo=postgresql" />
</p>

---

## What is Uptiq?

Uptiq is a **self-hosted status page and incident management platform** that detects anomalies in your infrastructure metrics and automatically creates, manages, and resolves incidents — without any manual intervention.

Unlike traditional status pages where you manually flip statuses, Uptiq has a **processor engine** that continuously evaluates your alert rules, creates incidents when thresholds are breached, and resolves them automatically when systems recover. All changes propagate to the public status page in **real-time via Server-Sent Events**.

---

## ✨ Features

### 🤖 Autonomous Incident Detection
- Metrics ingested via a lightweight shell-based **agent** or direct API calls
- **Processor engine** evaluates alert rules every 30 seconds
- Auto-creates incidents on threshold breach, auto-resolves on recovery
- Deduplication — will never create duplicate open incidents for the same rule

### 📊 Real-time Status Page
- **90-day uptime bars** per component with variable-height pulse visualization
- Consecutive uptime **streak counter** on each service bar
- **Live system metrics charts** for publicly-configured alert rules
- Real-time updates via **Server-Sent Events** (no polling, no refresh needed)
- Light / dark mode toggle built-in

### 🔔 Multi-channel Alerting
- **Discord** rich embeds with color-coded severity and incident timeline
- **Slack** Block Kit messages with structured incident details
- **Email** notifications to subscribers via SMTP (with double opt-in confirmation)
- Webhooks support any HTTP endpoint

### 🎛️ Admin Dashboard
- **Incidents** — full CRUD, batch delete, visibility controls (public/private)
- **Components** — create/edit services, add **hardware specifications**, copy UUID with one click
- **Alert Rules** — threshold rules per metric type with visibility controls (show on status page or admin-only)
- **Health Checks** — URL monitoring attached to specific components
- **Agent Setup** — guided installation, live connection status, 15-second polling
- **Subscriptions** — manage email subscriber list

### 🔒 Incident Visibility
- **Public** incidents appear on the status page for all visitors
- **Private** incidents are admin-only — logged for internal awareness without alarming users

### 🖥️ Agent Telemetry
- Drop-in bash installer (`install.sh`) for Linux/macOS
- Collects **CPU**, **memory** (macOS `vm_stat` compatible), **disk**, and **HTTP response time**
- Pushes metrics via bulk API with service key authentication
- Live "Connected / Disconnected" heartbeat on the Agent Setup page

---

## 📸 Screenshots

### Public Status Page
> Clean, real-time view of all your services with uptime history and live metric charts.

![Public Status Page](docs/screenshots/status_page.png)



### Component Management
> Manage monitored services, add hardware specs, and copy component IDs for agent configuration.

![Component Management](docs/screenshots/admin_components.png)

### Agent Setup
> Guided installation flow with live connection health monitoring.

![Agent Setup](docs/screenshots/admin_agent_setup.png)

### Alert Rules
> Define metric thresholds with severity, time windows, and public/private visibility.

![Alert Rules](docs/screenshots/admin_rules.png)

---

## 🆚 Why Uptiq?

| Feature | Uptiq | Uptime Kuma | Atlassian Statuspage | Cachet |
|---|:---:|:---:|:---:|:---:|
| Self-hosted | ✅ | ✅ | ❌ (SaaS) | ✅ |
| Free & open source | ✅ | ✅ | ❌ ($299+/mo) | ✅ |
| **Auto incident detection** | ✅ | ❌ | ❌ | ❌ |
| **Auto incident resolution** | ✅ | ❌ | ❌ | ❌ |
| **Metric ingestion API** | ✅ | ❌ | ✅ | ✅ |
| **Drop-in agent** | ✅ | ❌ | ❌ | ❌ |
| **Discord rich embeds** | ✅ | ✅ | ❌ | ❌ |
| **Slack Block Kit** | ✅ | ❌ | ✅ | ❌ |
| **Incident visibility (public/private)** | ✅ | ❌ | ✅ | ❌ |
| **Alert rule visibility** | ✅ | ❌ | ❌ | ❌ |
| **Hardware details on components** | ✅ | ❌ | ❌ | ❌ |
| Real-time via SSE | ✅ | ✅ | ✅ | ❌ |
| Email subscriptions (double opt-in) | ✅ | ❌ | ✅ | ✅ |
| Docker Compose setup | ✅ | ✅ | ❌ | ✅ |

**The key differentiator:** Uptiq's processor closes the loop. Every other open-source status page requires you to manually update statuses. Uptiq detects, creates, and resolves incidents on its own — you just configure the rules.

---

## 🚀 Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/0x890/uptiq.git
cd uptiq

# 2. Configure environment
cp .env.example .env
# Edit .env — set strong secrets for JWT_SECRET, REFRESH_SECRET, SERVICE_API_KEY

# 3. Start everything
docker compose up --build
```

Then open:
- **Status Page**: http://localhost:3000
- **Admin Dashboard**: http://localhost:3000/admin
- **Email Preview** (dev): http://localhost:8025

**Default admin credentials**: `admin@example.com` / `Admin1234!`  
*(Change these in `.env` before deploying to production)*

### Run the Agent

```bash
# Install agent on the server you want to monitor
curl -sL https://raw.githubusercontent.com/0x890/uptiq/main/packages/agent/install.sh -o install.sh
chmod +x install.sh
./install.sh
```

The installer will prompt for:
- Uptiq API URL (e.g. `https://status.yourdomain.com/api`)
- Service API Key (from your `.env`)
- Component ID (copy from Admin → Components)

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                       Docker Compose                          │
│                                                              │
│  ┌──────────────┐   ┌──────────────┐   ┌─────────────────┐  │
│  │   Frontend   │──▶│     API      │◀──│   Processor     │  │
│  │  Next.js 14  │   │  Express.js  │   │ Anomaly Engine  │  │
│  │   :3000      │   │   :4000      │   │  (30s polling)  │  │
│  └──────────────┘   └──────┬───────┘   └─────────────────┘  │
│                            │                                  │
│                   ┌────────▼────────┐   ┌──────────────┐    │
│                   │   PostgreSQL 16  │   │   Mailhog    │    │
│                   │    :5432         │   │    :8025     │    │
│                   └─────────────────┘   └──────────────┘    │
│                                                              │
│  External: ┌────────────────────────────────┐               │
│            │  Uptiq Agent (your servers)     │               │
│            │  Pushes metrics → /metrics/bulk │               │
│            └────────────────────────────────┘               │
└──────────────────────────────────────────────────────────────┘
```

### Services

| Service | Tech | Description |
|---------|------|-------------|
| `web` | Next.js 14 (App Router) | Public status page + admin dashboard |
| `api` | Express.js + TypeScript | REST API, SSE, auth, webhooks |
| `processor` | Node.js + TypeScript | Anomaly detection loop, auto-incidents |
| `postgres` | PostgreSQL 16 | All persistent data |
| `mailhog` | Mailhog | Dev SMTP catch-all (replaceable with SendGrid etc.) |

### End-to-End Incident Flow

```
Agent pushes metric  →  /metrics/bulk
         ↓
Processor evaluates alert rules (every 30s)
         ↓
Threshold breached? → Create incident → Set component status
         ↓
SSE broadcast → Status page updates in real-time
         ↓
Email sent to subscribers + Discord/Slack webhook dispatched
         ↓
System recovers → Processor auto-resolves incident
```

---

## 📡 API Reference

### Public Endpoints (no auth)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/status` | System overview (components + active incidents) |
| `GET` | `/components` | List all components |
| `GET` | `/incidents` | List public incidents |
| `GET` | `/incidents/:id` | Incident detail with timeline |
| `POST` | `/subscriptions` | Subscribe to email alerts |
| `GET` | `/subscriptions/confirm` | Confirm email subscription |
| `GET` | `/sse` | Server-Sent Events stream |
| `GET` | `/metrics/public` | Public metric charts data |

### Admin Endpoints (`Authorization: Bearer <token>`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/auth/login` | Login, returns JWT |
| `POST` | `/auth/refresh` | Refresh access token |
| `POST` | `/components` | Create component |
| `PATCH` | `/components/:id` | Update component (name, description, hardware_details, status) |
| `DELETE` | `/components/:id` | Delete component |
| `GET` | `/incidents` | List **all** incidents (including private) |
| `POST` | `/incidents` | Create incident manually |
| `PATCH` | `/incidents/:id` | Update incident |
| `DELETE` | `/incidents/:id` | Delete incident |
| `POST` | `/incidents/batch-delete` | Batch delete incidents |
| `POST` | `/incidents/:id/updates` | Add timeline update |
| `GET` | `/metrics` | Query metrics |
| `GET` | `/metrics/rules` | List alert rules |
| `POST` | `/metrics/rules` | Create alert rule |
| `PATCH` | `/metrics/rules/:id` | Update / toggle rule |
| `DELETE` | `/metrics/rules/:id` | Delete rule |
| `GET` | `/metrics/agent-status` | Agent connection health |
| `GET` | `/webhooks` | List webhooks |
| `POST` | `/webhooks` | Create webhook |
| `DELETE` | `/webhooks/:id` | Delete webhook |

### Service-to-Service (`x-service-key: <key>`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/metrics` | Ingest a single metric |
| `POST` | `/metrics/bulk` | Ingest array of metrics |

---

## ⚙️ Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Description | Default |
|----------|-------------|---------|
| `POSTGRES_PASSWORD` | Database password | *(required)* |
| `JWT_SECRET` | JWT signing secret (min 32 chars) | *(required)* |
| `REFRESH_SECRET` | Refresh token secret | *(required)* |
| `SERVICE_API_KEY` | Key for agent/processor → API auth | *(required)* |
| `ADMIN_EMAIL` | Initial admin email | `admin@example.com` |
| `ADMIN_PASSWORD` | Initial admin password | `Admin1234!` |
| `SMTP_HOST` | SMTP server host | `mailhog` |
| `SMTP_PORT` | SMTP port | `1025` |
| `SMTP_USER` | SMTP username | — |
| `SMTP_PASS` | SMTP password | — |
| `SMTP_FROM` | Sender address | `noreply@uptiq.local` |
| `APP_URL` | Public URL for email links | `http://localhost:3000` |
| `NEXT_PUBLIC_API_URL` | API URL for browser requests | `http://localhost:4000` |
| `POLL_INTERVAL_MS` | Processor evaluation interval | `30000` |

### Production Deployment

1. Set `APP_URL` and `NEXT_PUBLIC_API_URL` to your actual domain
2. Use a real SMTP provider (SendGrid, Postmark, SES) — replace Mailhog env vars
3. Generate strong secrets: `openssl rand -hex 32`
4. Put the API behind a reverse proxy (Nginx/Caddy) with TLS
5. Run the database migration after first deploy:
   ```bash
   docker compose exec api npm run migrate
   ```

---

## 🗄️ Database Schema

| Table | Purpose |
|-------|---------|
| `components` | Monitored services (name, description, hardware_details, status) |
| `incidents` | Incident records — auto-generated and manual, with visibility |
| `incident_components` | Many-to-many: incidents ↔ components |
| `incident_updates` | Timeline updates per incident |
| `metrics` | Time-series metric data (indexed on component + time) |
| `alert_rules` | Threshold rules with severity, window, and visibility |
| `health_checks` | URL health check configs per component |
| `subscriptions` | Email subscribers with double opt-in |
| `webhooks` | Discord/Slack/custom webhook endpoints |
| `users` | Admin user accounts |
| `refresh_tokens` | JWT refresh token store |

---

## 🛠️ Development

```bash
# Install all workspace dependencies
npm install

# Run full stack via Docker (recommended)
docker compose up --build

# Or run services individually (needs local Postgres)
npm run dev:api        # Express API on :4000
npm run dev:web        # Next.js on :3000
npm run dev:processor  # Anomaly detection loop
npm run dev:agent      # Local agent (needs .env in packages/agent/)

# Apply DB schema (run once, or after schema changes)
npm run migrate --workspace=packages/api
```

### Agent Local Dev

Create `packages/agent/.env`:
```env
UPTIQ_API_URL=http://localhost:4000
UPTIQ_SERVICE_KEY=dev_service_api_key_12345
UPTIQ_COMPONENT_ID=<your-component-uuid>
UPTIQ_METRICS=cpu,memory,disk
UPTIQ_INTERVAL=30
```

Then:
```bash
npm run dev:agent
```

---

## 🔬 Testing the Full Flow

```bash
# 1. Get your component ID
curl http://localhost:4000/components | jq '.[0].id'

# 2. Push a high CPU metric
curl -X POST http://localhost:4000/metrics \
  -H "Content-Type: application/json" \
  -H "x-service-key: dev_service_api_key_12345" \
  -d '{"component_id":"<COMPONENT_ID>","metric_type":"cpu","value":92,"unit":"%"}'

# 3. Wait 30 seconds for processor to evaluate

# 4. Check incidents appeared
curl http://localhost:4000/incidents | jq

# 5. Preview the notification email
open http://localhost:8025

# 6. View the live status page
open http://localhost:3000
```

---

## 📄 License

MIT — see [LICENSE](LICENSE) for details.

---

<p align="center">Built with ❤️ — Deploy it, fork it, make it yours.</p>
