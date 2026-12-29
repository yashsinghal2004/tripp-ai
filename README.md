# Tripp.AI

[![CI](https://github.com/yashsinghal2004/tripp-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/yashsinghal2004/tripp-ai/actions/workflows/ci.yml)

AI trip planner for India. Give it an origin, destination, dates, budget and interests, and it returns a day-wise itinerary with cost estimates, photos and a map.

## Demo

![Tripp.AI walkthrough: planning a trip from Delhi to Himachal Pradesh](docs/demo/preview.gif)

[Watch the full walkthrough (83 s, MP4)](docs/demo/tripp-ai-demo.mp4): sign in, plan a trip, then itinerary, budget and map. Waiting time is sped up.

## Screenshots

A generated 5-day trip from Delhi to Himachal Pradesh, shown with a demo account.

| Itinerary | Map |
|---|---|
| ![Day-wise itinerary](docs/screenshots/itinerary.png) | ![Trip map](docs/screenshots/map.png) |

![Trip overview](docs/screenshots/overview.png)

| Plan a trip | Budget breakdown |
|---|---|
| ![Trip form](docs/screenshots/plan-trip.png) | ![Budget analytics](docs/screenshots/budget.png) |

![Home page](docs/screenshots/home.png)

<sub>Photos in the screenshots are from Wikimedia Commons. Map data © OpenStreetMap contributors.</sub>

## Features

- Day-wise itinerary for trips of up to 10 days
- Cost estimate broken down by transport, stay, food, activities, shopping and other
- Recognised places pinned on a map, with photos from Wikipedia
- Google sign-in, saved trips, and a coin balance with Razorpay top-ups
- Admin dashboard for users, payments and travel packages matched to trips

## Architecture

```mermaid
flowchart TB
    U([Browser<br/>React 19 SPA]) -- HTTPS + HttpOnly cookie --> MW[Express 5 API<br/>Helmet · CORS · rate limit · CSRF]

    MW --> AUTH[Auth<br/>Firebase]
    MW --> PAY[Payments<br/>Razorpay + HMAC]
    MW --> ADM[Admin<br/>Cloudinary]
    MW --> TRIP[Trips<br/>session required]

    TRIP -- generate --> C{Reserve<br/>50 coins}
    C -- not enough --> X[402 response]

    subgraph GEN[LangGraph pipeline]
        R[1. Research<br/>Tavily + Gemini] --> I[2. Itinerary<br/>Gemini]
        I --> B[3. Budget<br/>Gemini + code]
        B --> IM[4. Images<br/>Wikipedia]
        IM --> M[5. Map<br/>Geoapify + Wikipedia]
    end

    C -- reserved --> R
    GEN -. any failure .-> F[Refund coins]
    M --> S[Save trip + coin debit<br/>one transaction]

    S --> PG[(PostgreSQL)]
    AUTH --> PG
    PAY --> PG
    ADM --> PG
    R <-. cache .-> RD[(Redis)]
    IM <-. cache .-> RD
    M <-. cache .-> RD
```

A failure in the pipeline or while saving refunds the reserved coins. The Razorpay webhook skips the rate limit and CSRF check and is verified by its signature.

## How a trip is generated

A [LangGraph](https://langchain-ai.github.io/langgraphjs/) pipeline runs five steps over shared, typed state:

```mermaid
flowchart LR
    A[Research<br/>Tavily + Gemini] --> B[Itinerary<br/>Gemini]
    B --> C[Budget<br/>Gemini + code]
    C --> D[Images<br/>Wikipedia]
    D --> E[Map<br/>Geoapify + Wikipedia]
    A <--> R[(Redis cache)]
    E --> P[(PostgreSQL)]
```

## Engineering decisions

| Concern | Approach |
|---|---|
| Model arithmetic | The model suggests a nightly room rate; rooms, nights and totals are computed in code |
| Unreliable model output | Structured output validated with Zod; AI steps retry once |
| AI cost | Destination research cached for 24 hours; trip length and free-text inputs capped; rate limits |
| Double spending | Coins are reserved in one atomic update before generation and refunded on failure |
| Payments | Signed checkout response and webhook, amount checks; coins credited once per order |
| Sessions | Firebase session cookies (HttpOnly), origin check on writes, Helmet |
| Third-party limits | Map and photo lookups batched; Wikimedia photos cached for 30 days and credited |
| Page load | Routes are code-split |

## Tech stack

**Client:** React 19, TypeScript, Vite, Redux Toolkit, Tailwind CSS, Leaflet, Recharts  
**Server:** Node.js, Express 5, TypeScript, LangGraph, Gemini, Prisma 7, PostgreSQL, Redis  
**Tooling:** Docker, GitHub Actions (tests, lint, builds, image build)

## Run locally

You need Node.js 22.12+, Docker, a Firebase project with Google sign-in enabled, and API keys for Gemini, Tavily and Geoapify.

```bash
git clone https://github.com/yashsinghal2004/tripp-ai.git
cd tripp-ai

# 1. Settings
cp server/.env.example server/.env   # fill in the values
cp client/.env.example client/.env
# put your Firebase web config in client/src/lib/firebase.ts

# 2. Postgres and Redis
docker compose -f server/docker-compose.yml up -d
docker run -d --name tripp-redis -p 127.0.0.1:6379:6379 redis:7

# 3. Server (http://localhost:5000)
cd server
npm install
npx prisma migrate deploy
npx prisma generate
npm run dev

# 4. Client (http://localhost:5173), in a second terminal
cd client
npm install
npm run dev
```

To open the admin dashboard, sign in once and then give your account the admin role:

```bash
docker compose -f server/docker-compose.yml exec db \
  psql -U tripp -d tripp -c "UPDATE \"User\" SET role = 'ADMIN' WHERE email = 'you@example.com';"
```

Coin purchases need Razorpay test keys, and package cover uploads need Cloudinary keys.

## Tests

```bash
cd server
npm test
```

The tests cover trip limits, CSRF checks, room costs, payment signatures, parallel coin spending and one-time payment crediting. The last two need `TEST_DATABASE_URL` to point to a disposable database with the migrations applied; CI always runs them.

## Project structure

```
client/src/        pages, components, Redux store
server/src/
  agents/          one file per pipeline step
  graph/           LangGraph state and workflow
  controllers/     request handling
  services/        trips, coins and payments
  middleware/      auth, CSRF, rate limits, uploads
server/test/       tests
server/prisma/     schema and migrations
```

## Known limitations

- Prices are AI estimates, not live quotes.
- Some smaller places have no reliable match and are left off the map; others are pinned at their town.
- Generation is a single long request; a background job queue would be the next step.
- If the server stops mid-generation, the reserved coins are not refunded automatically.
- Activities without a matching Wikipedia photo show the trip's cover image.
