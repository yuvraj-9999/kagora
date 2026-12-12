# Kagora | Where Shadows Meet

**A cinematic movie discovery and personal cinema-library platform.**

Kagora brings movie discovery, personal collections, community reviews, and AI-powered cinema exploration together in one place.

Explore films, build your own cinema library, share your perspective through the **Kagora Dial**, and discover more with **Sensei**, your personal guide to cinema.

**[Explore Kagora](https://kagora.goslings.online/)** · **[GitHub Repository](https://github.com/yuvraj-9999/kagora)**

---

## Features

### Movie Discovery

A dedicated space to explore cinema, discover new films, and learn more about the people behind them.

- Explore trending and popular movies.
- Search and discover films through paginated results.
- View detailed movie information, including cast, crew, release dates, runtime, and recommendations.
- Explore actors and directors through biographies and filmographies.

### Personal Cinema Library

A personal space to organize and keep track of the films that matter to you.

- Save movies to Favourites and Watchlist.
- Create and manage personal collections.
- Browse saved movies through dedicated collection views.
- Organize your film library with an interface designed around cinematic artwork.

### Community Reviews | Kagora Dial

Kagora introduces its own categorical review system, designed to capture how people actually feel about a film rather than relying entirely on conventional star ratings.

The Kagora Dial features four distinctive community verdicts:

| Verdict | Meaning |
|---|---|
| **Bro, Never Again** | A film the community would not recommend |
| **Lowkey Good** | A film worth considering |
| **Certified Banger** | A film the community strongly recommends |
| **Absolute Cinema** | The highest community verdict |

Community verdicts are aggregated into weighted distribution percentages, providing a collective perspective on each film.

Verdict eligibility evolves with community participation:

- **UNRATED:** No reviews.
- **PROVISIONAL:** 1 to 4 reviews.
- **OFFICIAL:** 5 or more reviews.

TMDB audience ratings remain separate from Kagora's own community verdicts. Review submissions are also checked against qualifying public release dates.

### Sensei | Your Personal Guide to Cinema

Sensei is Kagora's AI-powered cinema companion, designed to make film discovery and exploration more conversational.

- Conversational AI experience powered by LangChain and OpenRouter.
- Real-time response streaming using Server-Sent Events (SSE).
- Tool calling to interact with movie information and authenticated Kagora features.
- Persistent multi-turn conversations.
- Context management and background conversation summarization using BullMQ.
- Per-user request rate limiting to manage AI usage.

### Authentication & Security

Kagora includes a dedicated authentication system for managing user accounts and protecting application resources.

- User registration and email verification.
- Secure login and token-based sessions.
- Short-lived access tokens and rotating refresh tokens.
- HTTP-only refresh-token cookies.
- Forgot-password and password-reset flows.
- Session revocation on logout and password reset.
- Request validation and endpoint-specific rate limiting.

---

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling & Animation | Tailwind CSS v4, Motion |
| Routing | React Router |
| State Management | Zustand, TanStack Query |
| HTTP Client | Axios |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Caching | Upstash Redis |
| Background Processing | BullMQ, ioredis |
| AI Integration | LangChain, OpenRouter |
| Movie Data | TMDB API v3 |
| Authentication | JWT, bcrypt |
| Email | Resend |
| Validation | Zod |
| Testing | Node.js Test Runner |

---

## Architecture

Kagora follows a decoupled client-server architecture, keeping the frontend, backend, database, and external integrations separate.

The React frontend communicates with the Express backend through REST APIs. The backend manages authentication, business logic, database operations, and integrations with external services.

Sensei uses a streaming communication flow to deliver AI responses incrementally. Redis supports caching and background processing, while BullMQ manages asynchronous conversation summarization.

### High-Level Architecture

```mermaid
flowchart TD
    User["User"]
    Frontend["React + Vite Frontend"]
    Backend["Node.js + Express Backend"]

    MongoDB[("MongoDB Atlas")]
    Redis[("Upstash Redis")]
    Queue["BullMQ Workers"]

    TMDB["TMDB API"]
    AI["OpenRouter + LangChain"]
    Email["Resend"]

    User --> Frontend
    Frontend <-->|"REST APIs / SSE"| Backend

    Backend <--> MongoDB
    Backend <--> Redis
    Backend <--> TMDB
    Backend <--> AI
    Backend <--> Email

    Backend --> Queue
    Queue <--> Redis
    Queue --> MongoDB
```

### Key Design Decisions

- **Separation of concerns:** Frontend presentation, backend business logic, and external integrations are handled independently.
- **Backend-managed integrations:** External API credentials and sensitive application operations remain server-side.
- **Caching:** TMDB responses are cached through Redis to reduce repeated external API requests.
- **Persistent conversations:** Sensei conversations and messages are stored in MongoDB.
- **Background processing:** BullMQ handles conversation summarization outside the user-facing request flow.
- **Streaming:** Server-Sent Events allow Sensei to deliver responses incrementally.

---

## Project Structure

Kagora is organized into separate frontend and backend applications, with feature-oriented modules and dedicated integration layers.

```text
kagora/
│
├── backend/
│   ├── src/
│   │   ├── ai/
│   │   │   ├── agents/          # AI agent and model configuration
│   │   │   ├── context/         # Conversation context and summarization
│   │   │   ├── jobs/            # Background queues and workers
│   │   │   ├── tools/           # Sensei tool integrations
│   │   │   ├── ai.controller.js
│   │   │   ├── ai.rateLimit.js
│   │   │   ├── ai.routes.js
│   │   │   └── ai.service.js
│   │   │
│   │   ├── api/                 # API routing and health endpoint
│   │   ├── config/              # Environment and proxy configuration
│   │   ├── integrations/        # MongoDB, Redis, TMDB, Resend
│   │   ├── middlewares/         # Express middleware
│   │   ├── modules/             # Application feature modules
│   │   ├── shared/              # Shared utilities and validation
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── tests/
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/                 # Application setup and routing
│   │   ├── components/          # Shared UI components
│   │   ├── features/             # Feature-specific modules
│   │   ├── lib/                  # Shared utilities and clients
│   │   └── styles/               # Global styles
│   │
│   ├── tests/
│   ├── index.html
│   ├── vercel.json
│   ├── vite.config.ts
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## Getting Started

Follow these steps to run Kagora locally.

### Prerequisites

Make sure you have the following:

- Node.js 22.x or later.
- npm.
- MongoDB local instance or MongoDB Atlas cluster.
- Upstash Redis account.
- TMDB API Read Access Token.
- OpenRouter API key.
- Resend API key.

Upstash Redis requires both REST credentials for caching and a TCP/TLS connection URL for BullMQ.

### 1. Clone the Repository

```bash
git clone https://github.com/yuvraj-9999/kagora.git
cd kagora
```

### 2. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory and configure the required environment variables.

Start the backend development server:

```bash
npm run dev
```

The backend runs on port `5000` by default.

Health check:

```text
http://localhost:5000/api/v1/health
```

### 3. Configure the Frontend

Open another terminal from the repository root:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory.

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Start the frontend development server:

```bash
npm run dev
```

Vite runs the frontend locally and uses the configured development proxy for API requests.

---

## Environment Variables

Kagora uses environment variables to configure database connections, authentication, external services, and application URLs.

### Backend | `backend/.env`

| Variable | Description |
|---|---|
| `PORT` | Backend server port. Defaults to `5000`. |
| `NODE_ENV` | Application environment. |
| `TRUST_PROXY` | Express proxy trust configuration. |
| `CLIENT_URL` | Frontend origin used for CORS and email links. |
| `MONGODB_URI` | MongoDB connection string. |
| `JWT_ACCESS_SECRET` | Access token signing secret. |
| `JWT_REFRESH_SECRET` | Refresh token signing secret. |
| `ACCESS_TOKEN_EXPIRY` | Access token lifetime. |
| `REFRESH_TOKEN_EXPIRY` | Refresh token lifetime. |
| `TMDB_ACCESS_TOKEN` | TMDB API access token. |
| `OPENROUTER_API_KEY` | OpenRouter API key for Sensei. |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST endpoint. |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis authentication token. |
| `REDIS_URL` | Redis TCP/TLS connection URL for BullMQ. |
| `RESEND_API_KEY` | Resend API key for transactional emails. |

### Frontend | `frontend/.env`

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend API base URL, including `/api/v1`. |

**Important:** Vite exposes variables prefixed with `VITE_` in the browser bundle. Never store API keys, database credentials, or JWT secrets in frontend environment variables.

---

## Testing

Kagora includes tests for important backend and application logic.

Run the backend test suite:

```bash
cd backend
npm test
```

Frontend linting and production build:

```bash
cd frontend

npm run lint
npm run build
```

Selected frontend tests can be executed using Node's test runner:

```bash
node --test tests/senseiRateLimit.test.mjs tests/reviewEligibility.test.mjs tests/catalogueVerdicts.test.mjs
```

---

## Deployment

Kagora uses a separate deployment setup for its frontend, backend, database, and Redis infrastructure.

| Component | Platform | Production URL |
|---|---|---|
| Frontend | Vercel | [kagora.goslings.online](https://kagora.goslings.online/) |
| Backend | Render | [api.goslings.online](https://api.goslings.online/) |
| Database | MongoDB Atlas | Managed database |
| Redis | Upstash | Managed Redis |

The frontend and backend use separate custom domains under the same root domain.

The backend exposes a health endpoint at:

```text
https://api.goslings.online/api/v1/health
```

---

## Acknowledgements

Kagora uses the following services and platforms:

- [The Movie Database (TMDB)](https://www.themoviedb.org/) for movie and people metadata.
- [OpenRouter](https://openrouter.ai/) for AI model access.
- [LangChain](https://www.langchain.com/) for AI application orchestration.
- [Resend](https://resend.com/) for transactional email infrastructure.

Movie metadata and images are provided by TMDB. Kagora is an independent project and is not endorsed or certified by TMDB.