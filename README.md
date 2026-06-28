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
npm run db:setup
```

Use `DATABASE_URL="file:./dev.db"` in `.env` (path is relative to `prisma/schema.prisma`).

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
- **Worksheet builder:** select questions on Generate or KB Picker → **Open Worksheet** → manual edit + per-question AI edit

## Worksheet flow (manual test)

1. Open [http://localhost:3010/teacher/generate](http://localhost:3010/teacher/generate) or [KB Picker](http://localhost:3010/teacher/kb-picker)
2. Check **Add to worksheet** on one or more questions (generated output and/or KB list)
3. Use the floating bar: **Open Worksheet →**
4. On the worksheet page: **Edit** for manual changes; **AI Edit** on any question for AI suggestion (Accept/Reject)
5. Toggle **Answer Key** to verify answers; **Print** for browser print

Cart selections persist in `sessionStorage` when switching between Generate and KB Picker.

## Deploy on Vercel

### GitHub + CI/CD

- **CI** (`.github/workflows/ci.yml`): lint, test, and build on every push/PR to `main`.
- **Deploy** (`.github/workflows/deploy.yml`): production deploy to Vercel on push to `main`.

Repository: **dynamic-problem-generation** (private)  
https://github.com/ankukumarsingh82-boop/dynamic-problem-generation

### One-time Vercel setup (after repo is on GitHub)

```bash
npx vercel login

# Option A — token in a file (easiest in Cursor; file is gitignored)
echo 'YOUR_VERCEL_TOKEN' > .vercel-token
./scripts/setup-vercel-cicd.sh

# Option B — export in the same terminal session
export VERCEL_TOKEN='YOUR_VERCEL_TOKEN'
./scripts/setup-vercel-cicd.sh

# Option C — skip GitHub secrets; deploy using vercel login only
./scripts/setup-vercel-cicd.sh --skip-github-secrets
```

Create `VERCEL_TOKEN` at [vercel.com/account/tokens](https://vercel.com/account/tokens).

This links the Vercel project, syncs env vars from `.env`, and stores GitHub secrets for the deploy workflow (options A/B).

**Alternative:** Import the repo at [vercel.com/new](https://vercel.com/new) and add env vars in the Vercel dashboard (Vercel will auto-deploy on every push to `main`).

### Local deploy (optional)

```bash
npx vercel login
./scripts/deploy-vercel.sh
npx vercel deploy --prod --yes
```

**Database on Vercel:** SQLite does not persist on serverless. Worksheets use **Vercel Blob** when `BLOB_READ_WRITE_TOKEN` is set (create a Blob store in the Vercel project → Storage). Generation session save may fail until you attach hosted Postgres.

To enable worksheet persistence on Vercel:
1. Vercel dashboard → your project → **Storage** → **Create Blob store**
2. Redeploy — `BLOB_READ_WRITE_TOKEN` is injected automatically

## Tests

```bash
npm test
```

## Documentation

See [docs/KB_DYNAMIC_GENERATION_PLAN.md](docs/KB_DYNAMIC_GENERATION_PLAN.md) for full architecture.
