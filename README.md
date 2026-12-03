# Kagora

> **Kagora** is an AI-powered movie discovery and exploration platform. It combines rich cinematic metadata from TMDb with personalized user experiences and an intelligent conversational AI agent powered by LangChain and OpenRouter.

---

## Features Implemented So Far

### 1. Authentication & User Management
- **JWT-Based Authentication**: Secure access and refresh token lifecycle.
- **Password Hashing**: Secure password hashing using `bcrypt`.
- **User Profile**: Protected `/me` endpoint to retrieve user profile details.
- **Session Management**: Token refresh and secure logout endpoints.
- **Email Verification**: Email verification flow with expiring verification tokens.
- **Password Reset**: Secure password reset flow using expiring, single-use tokens delivered by email.

### 2. Movie Discovery & Details (TMDb Integration)
- **Search**: Search movies by title with pagination support.
- **Trending & Popular**: Fetch trending movies of the day and popular releases.
- **Comprehensive Movie Details**: Detailed movie metadata, including cast, crew, runtime, genres, budget, revenue, and ratings.
- **Recommendations**: TMDb-backed recommendations for similar movies.
- **Local Persistence & Caching**: Automatic synchronization and storage of movie records in MongoDB.

### 3. People & Filmography
- **Search People**: Search actors, directors, and crew members.
- **Person Details**: Biographies, birth details, and career information.
- **Credits & Filmography**: Combined cast and crew credits for any person.
- **Local Caching**: Person metadata persistence in MongoDB.

### 4. Favorites
- **Toggle Favorites**: Add or remove movies from a user's personal favorites.
- **Favorites List**: Paginated view of a user's favorited movies with populated details.
- **Favorite Status**: Endpoint to check whether a movie is favorited.

### 5. Watchlists
- **Toggle Watchlist**: Save movies to watch later or remove them from the watchlist.
- **Watchlist Retrieval**: Paginated list of watchlisted movies.
- **Watchlist Status Check**: Endpoint to verify whether a movie is in a user's watchlist.

### 6. Reviews & Ratings
- **Movie Reviews**: Post reviews with ratings on a 1–10 scale and comments.
- **Movie Review Feed**: View community reviews for a given movie.
- **Manage Reviews**: Update and delete existing reviews with user ownership verification.

### 7. AI Agent & Conversational Assistant
- **LangChain & OpenRouter Integration**: Conversational AI assistant for natural-language movie discovery and exploration.
- **Tool-Based AI Architecture**: The agent interacts with Kagora's movie, people, favorites, watchlist, and review data through specialized tools.
- **Context-Aware Tool Calling**: Specialized AI tools for movie discovery, filmography exploration, and user-specific data retrieval:
  - `searchMoviesAITool`
  - `getMovieDetailsAITool`
  - `getTrendingMoviesAITool`
  - `getPopularMoviesAITool`
  - `getMovieRecommendationsAITool`
  - `searchPeopleAITool`
  - `getPersonDetailsAITool`
  - `getPersonCreditsAITool`
  - `getFavoritesAITool`
  - `getFavoriteStatusAITool`
  - `getWatchlistAITool`
  - `getWatchlistStatusAITool`
  - `getMovieReviewsAITool`
  - `getMyReviewsAITool`
- **Authenticated AI Context**: User-specific AI tools resolve data using the authenticated user's identity rather than relying on user-provided identifiers.
- **Persistent Conversations**: Conversations are stored in MongoDB, allowing users to maintain multiple independent chat sessions.
- **Conversation Management**: Supports retrieving, listing, and deleting user conversations, with new conversations created through the AI request flow.
- **Token-Aware Context Management**: Conversation history is analyzed using token counting to determine when context compaction is needed.
- **Turn-Aware Context Selection**: Recent conversational turns are preserved when context becomes large, with handling for consecutive user messages and incomplete or orphaned messages.
- **Conversation Summarization**: Older conversation history is compressed into a persistent summary while recent messages remain available verbatim.
- **Asynchronous Summarization**: BullMQ and Redis process conversation summarization in a background job, allowing the main AI response to return without waiting for summarization to finish.
- **Persistent Summary Boundaries**: MongoDB stores the generated summary and the message ID up to which the conversation has been summarized, supporting incremental summarization.
- **Dual-Model AI Architecture**:
  - **Main Agent**: NVIDIA Nemotron 3 Ultra 550B A55B (`nvidia/nemotron-3-ultra-550b-a55b:free`) for tool usage, reasoning, and conversational interaction.
  - **Summarizer**: NVIDIA Nemotron 3 Ultra 550B A55B (`nvidia/nemotron-3-ultra-550b-a55b:free`) for compressing older conversation history.
- **Free AI Inference**: AI inference uses free OpenRouter model endpoints without paid model usage.

---

## Tech Stack

- **Runtime & Framework**: Node.js, Express.js (ES Modules)
- **Database & ODM**: MongoDB, Mongoose
- **External Data**: TMDb (The Movie Database) API via Axios
- **AI & LLM Orchestration**: LangChain (`@langchain/core`, `@langchain/openrouter`), OpenRouter API
- **AI Models**: NVIDIA Nemotron 3 Ultra 550B A55B (main agent), NVIDIA Nemotron 3 Ultra 550B A55B (conversation summarization)
- **Validation**: Zod (request body, query parameters, route params)
- **Security & Utilities**: JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `dotenv`

---

## Project Structure

```

kagora/
├── backend/
│   ├── src/
│   │   ├── ai/
│   │   │   ├── agents/             # AI agent and main model definitions
│   │   │   ├── context/            # Context management and summarization
│   │   │   │   ├── context.config.js
│   │   │   │   ├── context.manager.js
│   │   │   │   ├── summarizer.js
│   │   │   │   └── summarizer.model.js
│   │   │   ├── jobs/               # BullMQ background jobs
│   │   │   │   ├── summarization.queue.js
│   │   │   │   └── summarization.worker.js
│   │   │   ├── tools/              # Modular AI tools for movies, people, lists, etc.
│   │   │   └── ai.service.js       # AI request orchestration
│   │   ├── api/                    # API router versioning (v1)
│   │   ├── config/                 # Environment variables configuration
│   │   ├── integrations/
│   │   │   ├── email/              # Resend email integration
│   │   │   ├── mongodb/            # MongoDB connection
│   │   │   ├── redis/              # Redis and BullMQ connection
│   │   │   └── tmdb/               # TMDb integration
│   │   ├── middlewares/            # Error handler, 404, auth middlewares
│   │   ├── modules/
│   │   │   ├── auth/               # Authentication, email verification & password reset
│   │   │   ├── conversations/      # Conversation schemas, persistence & summaries
│   │   │   ├── favorites/          # User favorites
│   │   │   ├── movies/             # Movie discovery & TMDb synchronization
│   │   │   ├── people/             # Cast & crew discovery
│   │   │   ├── reviews/            # Movie ratings and user reviews
│   │   │   ├── users/              # User profile
│   │   │   └── watchlists/         # Watchlist management
│   │   ├── shared/                 # Shared schemas, validators & utilities
│   │   ├── app.js                  # Express app configuration
│   │   └── server.js                # HTTP server and worker startup
│   └── package.json
├── frontend/                       # Client application
├── docs/                           # Documentation
└── README.md

```

---

## API Endpoints Summary (`/api/v1`)

### Health Check
- `GET /api/v1/health` — API status check

### Authentication (`/api/v1/auth`)
- `POST /api/v1/auth/register` — Register a new account *(Rate-limited)*
- `POST /api/v1/auth/login` — Log in and receive access/refresh tokens *(Rate-limited)*
- `POST /api/v1/auth/refresh` — Refresh access token using HttpOnly refresh cookie
- `POST /api/v1/auth/logout` — Invalidate refresh token *(Auth required)*
- `POST /api/v1/auth/verify-email` — Verify account email with verification token *(Rate-limited)*
- `POST /api/v1/auth/resend-verification` — Resend verification email to an unverified account *(Rate-limited)*
- `POST /api/v1/auth/forgot-password` — Request a password reset link *(Rate-limited)*
- `POST /api/v1/auth/reset-password` — Reset password and revoke stored refresh sessions *(Rate-limited)*

### Users (`/api/v1/users`)
- `GET /api/v1/users/me` — Current user profile *(Auth required)*

### Movies (`/api/v1/movies`)
- `GET /api/v1/movies/search?query=:q&page=:page` — Search movies
- `GET /api/v1/movies/trending?page=:page` — Get daily trending movies
- `GET /api/v1/movies/popular?page=:page` — Get popular movies
- `GET /api/v1/movies/:id` — Get detailed movie info & credits
- `GET /api/v1/movies/:id/recommendations?page=:page` — Get recommendations

### People (`/api/v1/people`)
- `GET /api/v1/people/search?query=:q&page=:page` — Search people
- `GET /api/v1/people/:id` — Get person details
- `GET /api/v1/people/:id/credits` — Get person credits

### Favorites (`/api/v1/favorites`) *(Auth required)*
- `POST /api/v1/favorites/:tmdbId` — Toggle favorite
- `GET /api/v1/favorites?page=:page` — List user's favorites
- `GET /api/v1/favorites/:tmdbId` — Check favorite status

### Watchlists (`/api/v1/watchlists`) *(Auth required)*
- `POST /api/v1/watchlists/:tmdbId` — Toggle watchlist
- `GET /api/v1/watchlists?page=:page` — List user's watchlist
- `GET /api/v1/watchlists/:tmdbId` — Check watchlist status

### Reviews (`/api/v1/reviews`)
- `POST /api/v1/reviews/:tmdbId` — Add a review & rating *(Auth required)*
- `GET /api/v1/reviews/movie/:tmdbId` — Get reviews for a movie
- `PATCH /api/v1/reviews/:reviewId` — Update a review *(Auth required)*
- `DELETE /api/v1/reviews/:reviewId` — Delete a review *(Auth required)*

### AI Assistant (`/api/v1/ai`) *(Auth required)*
- `POST /api/v1/ai` — Chat with the Kagora AI movie assistant

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB instance (local or MongoDB Atlas)
- TMDb API Read Access Token
- OpenRouter API Key

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in `backend/` with the following variables:
   ```env
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   TMDB_ACCESS_TOKEN=your_tmdb_read_access_token
   OPENROUTER_API_KEY=your_openrouter_api_key
   JWT_ACCESS_SECRET=your_jwt_access_secret
   JWT_REFRESH_SECRET=your_jwt_refresh_secret
   ACCESS_TOKEN_EXPIRY=15m
   REFRESH_TOKEN_EXPIRY=7d
   UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url
   UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token
   REDIS_URL=your_redis_connection_url
   RESEND_API_KEY=your_resend_api_key
   CLIENT_URL=http://localhost:5173
   TRUST_PROXY=false
   ```
4. Start the server in development mode:
   ```bash
   npm run dev
   ```

> **Authentication, Proxy & Expiry Notes:**
> - `TRUST_PROXY` configures Express `trust proxy` explicitly and rejects permissive values like `true`. It defaults to `false` in local development (ignoring client-supplied `X-Forwarded-For` headers), and **must be explicitly set when `NODE_ENV=production`** (e.g. `TRUST_PROXY=1` or `TRUST_PROXY=2` on Render depending on whether Render's Cloudflare edge + internal proxy present 1 or 2 hops in `X-Forwarded-For` — verify the live `req.ip` / `X-Forwarded-For` hop count on Render after deployment).
> - `REFRESH_TOKEN_EXPIRY` is the single source of truth for both the refresh JWT `exp` claim and the `refreshToken` HttpOnly cookie `maxAge` (e.g. `7d`, `30d`, `12h`, `30m`). Invalid or missing values fail fast on startup.
> - Resetting a password atomically clears stored refresh tokens in MongoDB and clears the `refreshToken` cookie; any previously issued short-lived stateless access token remains valid until `ACCESS_TOKEN_EXPIRY` expires.
> - Auth endpoints (`register`, `login`, `verify-email`, `resend-verification`, `forgot-password`, `reset-password`) enforce per-IP rate limiting via `express-rate-limit` using a process-local `MemoryStore` (for multi-instance production deployments, switch to a shared Redis store).

---

## In Progress

- AI context performance and inference optimization
- Frontend application
- AI interaction and UX improvements
- End-to-end testing and production stabilization

---

## More Coming Soon

Kagora is actively evolving into a complete AI-powered movie discovery platform.

New features, improvements, and optimizations are coming very soon, stay tuned for more updates on Kagora.
