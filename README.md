# Kagora | Where Shadows Meet

**Kagora** is a cinematic movie discovery and personal cinema-library platform. It combines TMDB movie and cast information, personal collections, community reviews through the **Kagora Dial**, and **Sensei**, an AI-powered guide to cinema with real-time streaming responses.

Built around a dark, editorial aesthetic, Kagora brings together film discovery, personal watch history, and community opinions in one place.

## Features

### Movie Discovery
- Featured movie spotlight, trending films, popular movies, and paginated search.
- Detailed movie pages with cast, crew, release dates, runtime, and recommendations.
- Actor and director search, biographies, and filmographies.

### Personal Collections
- Save movies to **Favourites** and **Watchlist**.
- Browse collections through dedicated views and layered poster decks.
- Manage paginated collection lists.

### Community Reviews: Kagora Dial

A categorical review system built around four community verdicts:

| Verdict | Meaning |
|---|---|
| **Bro, Never Again** | A film the community would not recommend |
| **Lowkey Good** | A film worth considering |
| **Certified Banger** | A film the community strongly recommends |
| **Absolute Cinema** | The highest community verdict |

The Kagora Dial aggregates community verdicts into weighted distribution percentages.

- **UNRATED:** No reviews.
- **PROVISIONAL:** 1 to 4 reviews.
- **OFFICIAL:** 5 or more reviews.

TMDB audience ratings remain separate from Kagora's community verdicts. Review submissions are also checked against qualifying public release dates.

### Sensei: Your Personal Guide to Cinema
- Conversational AI experience with real-time Server-Sent Events (SSE) streaming.
- Persistent multi-turn conversation history.
- 14 tool-calling capabilities for movie discovery, TMDB information, and authenticated user data.
- Token-budgeted conversation context and background summarization using BullMQ.
- Per-user rate limits:
  - 5 requests per minute
  - 20 requests per 10 minutes
  - 60 requests per hour
- Rate-limit handling in the chat interface.

### Authentication
- User registration and email verification.
- Login with short-lived access tokens and rotating refresh tokens.
- HTTP-only refresh cookies.
- Forgot-password and password-reset flows.
- Refresh-session revocation on logout and password reset.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4, Motion |
| Routing and State | React Router, TanStack Query, Zustand |
| HTTP Client | Axios |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Caching | Upstash Redis |
| Background Jobs | BullMQ, ioredis |
| AI | LangChain, OpenRouter |
| Movie Data | TMDB API v3 |
| Email | Resend |
| Validation | Zod |
| Authentication | JWT, bcrypt |
| Testing | Node.js test runner |

### Hosting Stack

The intended production stack is:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
- **Redis:** Upstash

Production deployment is currently pending.

## Architecture

Kagora follows a decoupled client-server architecture. External API credentials, authentication, database operations, and AI orchestration are handled by the backend.

```mermaid
flowchart TD
    Browser["React + Vite Frontend"]
    API["Express 5 Backend"]
    Auth["Authentication, Validation and Rate Limiting"]
    Mongo["MongoDB Atlas"]
    Redis["Upstash Redis REST"]
    Queue["BullMQ and ioredis"]
    TMDB["TMDB API"]
    Images["TMDB Image CDN"]
    AI["OpenRouter and LangChain"]
    Email["Resend"]

    Browser -->|"REST and SSE"| API
    Browser -->|"Movie Images"| Images
    API --> Auth
    Auth --> Mongo
    Auth --> Redis
    Auth --> TMDB
    Auth --> AI
    Auth --> Email
    API --> Queue
    Queue --> AI
    Queue --> Mongo
```

### Key Design Decisions

- **Backend-managed integrations:** TMDB, OpenRouter, Resend, and database credentials remain server-side.
- **Caching with fallback:** TMDB responses are cached using Upstash Redis. If the cache is unavailable, requests can fall back to TMDB.
- **Persistent conversations:** Sensei conversations and messages are stored in MongoDB.
- **Background summarization:** BullMQ processes older conversation context asynchronously.
- **Streaming responses:** Sensei uses SSE to deliver responses incrementally and supports stopping generation when the client disconnects.

## Repository Structure

```text
kagora/
├── backend/
│   ├── src/
│   │   ├── ai/
│   │   │   ├── agents/          # AI agent and model setup
│   │   │   ├── context/         # Context management and summarization
│   │   │   ├── jobs/            # BullMQ queue and worker
│   │   │   ├── tools/           # Sensei tool integrations
│   │   │   ├── ai.controller.js
│   │   │   ├── ai.rateLimit.js
│   │   │   ├── ai.routes.js
│   │   │   └── ai.service.js
│   │   ├── api/                 # API routing and health endpoint
│   │   ├── config/              # Environment and proxy configuration
│   │   ├── integrations/        # MongoDB, Redis, TMDB, Resend
│   │   ├── middlewares/         # Express middleware
│   │   ├── modules/             # Application feature modules
│   │   ├── shared/              # Shared utilities and validation
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── lib/
│   │   └── styles/
│   ├── tests/
│   ├── index.html
│   ├── vercel.json
│   ├── vite.config.ts
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22.x recommended.
- MongoDB local instance or MongoDB Atlas cluster.
- Upstash Redis credentials:
  - REST URL and token for caching.
  - TCP/TLS connection URL for BullMQ.
- TMDB API Read Access Token.
- OpenRouter API key.
- Resend API key.

### 1. Clone the Repository

```bash
git clone https://github.com/yuvraj-9999/kagora.git
cd kagora
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `backend/.env` file using the environment variables listed below.

```bash
# Development
npm run dev

# Production
npm start

# Tests
npm test
```

The backend runs on port `5000` by default.

Health endpoint:

```text
http://localhost:5000/api/v1/health
```

MongoDB and the Redis TCP/TLS connection used by BullMQ must be reachable when starting the backend.

### 3. Frontend Setup

Open another terminal from the repository root.

```bash
cd frontend
npm install
```

The Vite development server proxies `/api` requests to the local backend by default. See [vite.config.ts](frontend/vite.config.ts) for the configuration.

```bash
# Development
npm run dev

# Production build
npm run build

# Lint
npm run lint

# Preview production build
npm run preview
```

Frontend tests can be run using Node's test runner:

```bash
node --test tests/senseiRateLimit.test.mjs tests/reviewEligibility.test.mjs tests/catalogueVerdicts.test.mjs
```

## Environment Variables

Create environment files locally. Never commit secrets or private credentials.

**Important:** Vite exposes variables prefixed with `VITE_` in the browser bundle. Never put API keys, database credentials, or JWT secrets in frontend environment variables.

### Backend: `backend/.env`

| Variable | Purpose |
|---|---|
| `PORT` | Server port. Defaults to `5000`. |
| `NODE_ENV` | Runtime environment, such as `development` or `production`. |
| `TRUST_PROXY` | Express proxy trust configuration. Production requires an explicit safe value. |
| `CLIENT_URL` | Canonical frontend origin used for CORS and email links. |
| `MONGODB_URI` | MongoDB connection string. |
| `JWT_ACCESS_SECRET` | Secret used to sign access tokens. |
| `JWT_REFRESH_SECRET` | Separate secret used to sign refresh tokens. |
| `ACCESS_TOKEN_EXPIRY` | Access token lifetime, such as `15m`. |
| `REFRESH_TOKEN_EXPIRY` | Refresh token lifetime, such as `7d`. |
| `TMDB_ACCESS_TOKEN` | TMDB API v4 Read Access Token. |
| `OPENROUTER_API_KEY` | OpenRouter API key for Sensei. |
| `UPSTASH_REDIS_REST_URL` | Upstash REST endpoint for caching. |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash REST authentication token. |
| `REDIS_URL` | Redis TCP/TLS connection URL for BullMQ. |
| `RESEND_API_KEY` | Resend API key for transactional emails. |

### Frontend: `frontend/.env`

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend API base URL, including `/api/v1`. |

Example:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

For production, this should point to the deployed backend API.

## API Overview

All API routes are mounted under `/api/v1`.

| Module | Base Path | Access | Capabilities |
|---|---|---|---|
| Health | `/health` | Public | API health check |
| Authentication | `/auth` | Mixed | Registration, login, refresh, logout, email verification, password recovery |
| Users | `/users` | Protected | Authenticated user profile |
| Movies | `/movies` | Public | Search, trending, popular, details, credits, recommendations |
| People | `/people` | Public | People search, details, filmography |
| Favourites | `/favorites` | Protected | Manage and retrieve favourites |
| Watchlists | `/watchlists` | Protected | Manage and retrieve watchlists |
| Reviews | `/reviews` | Mixed | Community reviews and Kagora Dial |
| Sensei | `/ai` | Protected | Streaming AI conversations and tool calling |
| Conversations | `/conversations` | Protected | Retrieve and manage saved conversations |

## Security

### Implemented Controls

- **Authentication:** Short-lived access JWTs and rotating refresh tokens.
- **Refresh-token protection:** Refresh tokens are stored as SHA-256 hashes in MongoDB and issued through HTTP-only cookies.
- **Password security:** Passwords are hashed using bcrypt. Verification and password-reset tokens are stored as hashes with expiry checks.
- **Authentication rate limiting:** Dedicated per-IP limits protect registration, login, email verification, and password recovery endpoints.
- **Sensei rate limiting:** Three independent per-user limits protect AI requests: 5 per minute, 20 per 10 minutes, and 60 per hour.
- **Proxy validation:** Production proxy configuration rejects permissive trust settings that could allow spoofed forwarded IP addresses.
- **CORS:** Credentialed requests are restricted to the configured frontend origin.
- **Input validation:** Request parameters, query strings, and bodies are validated using Zod.
- **Safe error logging:** Sensitive credentials, tokens, cookies, and authorization data are redacted from logs.

### Planned Security Improvements

- Add Helmet for additional HTTP security headers.
- Introduce a shared Redis rate-limit store before scaling to multiple backend instances.
- Add comprehensive startup environment validation.
- Implement graceful shutdown and connection draining.

## Deployment

### Planned Production Architecture

| Component | Platform | Configuration |
|---|---|---|
| Frontend | Vercel | Root: `frontend`, Build: `npm run build`, Output: `dist` |
| Backend | Render | Root: `backend`, Start: `npm start` |
| Database | MongoDB Atlas | Production MongoDB connection |
| Redis | Upstash | REST caching and TLS TCP connection for BullMQ |

The frontend includes a [Vercel SPA rewrite configuration](frontend/vercel.json) to support React Router routes.

### Production Configuration Checklist

Before launching:

1. Configure all backend environment variables in Render.
2. Set `NODE_ENV=production`.
3. Configure `TRUST_PROXY` according to the deployed proxy setup.
4. Configure `CLIENT_URL` and `VITE_API_BASE_URL` with the canonical production origins.
5. Configure MongoDB Atlas network access and a dedicated database user.
6. Verify the Resend sending domain and its SPF/DKIM DNS records.
7. Confirm that the backend health endpoint is accessible.
8. Test authentication, refresh-cookie behaviour, email flows, movie discovery, and Sensei streaming.
9. Verify that TMDB images load on the target networks.

The current Resend sender is `noreply@mail.goslings.online`, configured in the [Resend integration](backend/src/integrations/email/resend.js). Verify this sending domain before production use.

**Deployment status:** Production deployment and final smoke testing are pending.

## Roadmap

- Shared Redis-backed rate limiting for horizontal backend scaling.
- Helmet security headers and additional HTTP hardening.
- Graceful server shutdown and complete startup configuration validation.
- Conversation query indexing as stored conversation volume grows.
- Evaluate a higher-SLA OpenRouter model for production.
- Investigate an image CDN fallback if regional access to TMDB images becomes unreliable.

## Acknowledgements

- [The Movie Database (TMDB)](https://www.themoviedb.org/) for movie and people metadata.
- [OpenRouter](https://openrouter.ai/) for AI model access.
- [Resend](https://resend.com/) for transactional email infrastructure.

Movie metadata and images are provided by TMDB. Kagora is an independent project and is not endorsed or certified by TMDB.