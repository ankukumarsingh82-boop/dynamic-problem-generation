#!/usr/bin/env bash
# Deploy worksheet-generator to Vercel (preview). Run from project root after `npx vercel login`.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "→ Linking project (skip if already linked)..."
npx vercel link --yes --project dynamic-problem-generation 2>/dev/null || npx vercel link --project dynamic-problem-generation

if [[ -f .env ]]; then
  echo "→ Syncing env vars from .env to Vercel (production, preview, development)..."
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "$line" || "$line" =~ ^# ]] && continue
    key="${line%%=*}"
    val="${line#*=}"
    val="${val%\"}"; val="${val#\"}"
    # Skip local SQLite — not usable on Vercel serverless
    if [[ "$key" == "DATABASE_URL" && "$val" == file:* ]]; then
      echo "  skip $key (local SQLite)"
      continue
    fi
    # Skip local KB API — Vercel cannot call localhost
    if [[ "$key" == "KB_API_BASE_URL" && "$val" =~ localhost|127\.0\.0\.1 ]]; then
      echo "  skip $key (localhost — set hosted KB URL in Vercel dashboard)"
      continue
    fi
    npx vercel env add "$key" production --value "$val" --yes --force --sensitive 2>/dev/null \
      && echo "  ✓ $key" || echo "  · $key (already set or skipped)"
  done < .env
else
  echo "⚠ No .env file — add env vars in Vercel dashboard before generating questions."
fi

echo "→ Deploying to Vercel (preview)..."
npx vercel deploy --yes

echo ""
echo "Done. For production: npx vercel deploy --prod --yes"
echo "App entry: /teacher/generate"
