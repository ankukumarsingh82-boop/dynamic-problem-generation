# Vedora Worksheet Generator

KB-grounded dynamic question generation for NCERT / Ganita Prakash teachers.

## Setup

1. Copy environment file:

```bash
cp .env.example .env
```

2. Set required variables in `.env`:

- `KB_API_BASE_URL` — e.g. `https://kb-phase1-api-4378.azurewebsites.net`
- `KB_API_KEY` — your Curriculum KB API key
- `AZURE_OPENAI_*` or `OPENAI_API_KEY` — for generation and validation

3. Install and initialize database:

```bash
npm install
npm run db:push
```

4. Run dev server (port 3010):

```bash
npm run dev
```

Open [http://localhost:3010/teacher/generate](http://localhost:3010/teacher/generate)

## Features

- Teacher UI: book → chapter → difficulty → question type → count → **Generate**
- KB BFF routes (`/api/kb/*`) keep API key server-side
- Generation pipeline: retrieval → exemplar analysis → LLM generate → self-play → multi-agent → refine
- Draft review at `/teacher/review`
- Vedora slot API at `POST /api/generation/slot`

## Deploy on Vercel

### GitHub + CI/CD

- **CI** (`.github/workflows/ci.yml`): lint, test, and build on every push/PR to `main`.
- **Deploy** (`.github/workflows/deploy.yml`): production deploy to Vercel on push to `main`.

Repository: [dynamic-problem-generation](https://github.com/ankukumarsingh82-boop/dynamic-problem-generation) (private)

### One-time Vercel + GitHub setup

1. Create a Vercel project linked to this repo (or run `npx vercel link` locally).
2. Add GitHub repository secrets:
   - `VERCEL_TOKEN` — from [Vercel Account Tokens](https://vercel.com/account/tokens)
   - `VERCEL_ORG_ID` — from `.vercel/project.json` after linking
   - `VERCEL_PROJECT_ID` — from `.vercel/project.json` after linking
3. Add Vercel **Environment Variables** (Production + Preview): `KB_API_*`, `AZURE_OPENAI_*`, etc.

### Local deploy (optional)

```bash
npx vercel login
./scripts/deploy-vercel.sh
npx vercel deploy --prod --yes
```

**Database on Vercel:** SQLite does not persist on serverless. Generation works; session save may fail until you attach Vercel Postgres/Neon.

## Tests

```bash
npm test
```

## Documentation

See [docs/KB_DYNAMIC_GENERATION_PLAN.md](docs/KB_DYNAMIC_GENERATION_PLAN.md) for full architecture.
