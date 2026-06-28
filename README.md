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

1. Push this repo to GitHub and import in [Vercel](https://vercel.com/new), or run `npx vercel` from the project root.

2. Set **Environment Variables** in the Vercel project (Production + Preview):

| Variable | Required |
|----------|----------|
| `KB_API_BASE_URL` | Yes |
| `KB_API_KEY` | Yes |
| `AZURE_OPENAI_ENDPOINT` | Yes |
| `AZURE_OPENAI_API_KEY` | Yes |
| `AZURE_OPENAI_API_VERSION` | Yes (e.g. `2024-12-01-preview`) |
| `AZURE_OPENAI_CHAT_DEPLOYMENT` | Yes |
| `AZURE_OPENAI_EMBEDDING_DEPLOYMENT` | Yes |
| `AZURE_OPENAI_VISION_DEPLOYMENT` | For PDF/image upload |
| `GENERATION_REASONING_EFFORT` | Optional (`low` for gpt-5.x) |
| `DATABASE_URL` | Optional locally; see note below |

3. **Database on Vercel:** SQLite (`file:./prisma/dev.db`) does not persist on serverless. Generation still works; session save to DB may fail until you attach [Vercel Postgres / Neon](https://vercel.com/marketplace) and point `DATABASE_URL` at it (requires switching Prisma to `postgresql`).

4. Math rendering (KaTeX) is bundled — no extra setup for end users.

## Tests

```bash
npm test
```

## Documentation

See [docs/KB_DYNAMIC_GENERATION_PLAN.md](docs/KB_DYNAMIC_GENERATION_PLAN.md) for full architecture.
