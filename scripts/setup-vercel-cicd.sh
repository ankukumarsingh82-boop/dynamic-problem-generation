#!/usr/bin/env bash
# One-time setup: link Vercel project + push secrets to GitHub for CI/CD deploy workflow.
# Prerequisites: npx vercel login, gh auth login
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

REPO="${GITHUB_REPO:-ankukumarsingh82-boop/dynamic-problem-generation}"

echo "→ Linking Vercel project (creates .vercel/project.json)..."
npx vercel link --yes --project dynamic-problem-generation

if [[ ! -f .vercel/project.json ]]; then
  echo "Error: .vercel/project.json not found after link."
  exit 1
fi

ORG_ID=$(node -e "console.log(require('./.vercel/project.json').orgId)")
PROJECT_ID=$(node -e "console.log(require('./.vercel/project.json').projectId)")

echo "→ Vercel orgId:    $ORG_ID"
echo "→ Vercel projectId: $PROJECT_ID"

if [[ -z "${VERCEL_TOKEN:-}" ]]; then
  echo ""
  echo "Create a token at https://vercel.com/account/tokens"
  read -rsp "Paste VERCEL_TOKEN: " VERCEL_TOKEN
  echo ""
fi

echo "→ Setting GitHub secrets on $REPO ..."
printf '%s' "$VERCEL_TOKEN" | gh secret set VERCEL_TOKEN --repo "$REPO"
printf '%s' "$ORG_ID" | gh secret set VERCEL_ORG_ID --repo "$REPO"
printf '%s' "$PROJECT_ID" | gh secret set VERCEL_PROJECT_ID --repo "$REPO"

if [[ -f .env ]]; then
  echo "→ Syncing app env vars to Vercel..."
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ -z "$line" || "$line" =~ ^# ]] && continue
    key="${line%%=*}"
    val="${line#*=}"
    val="${val%\"}"; val="${val#\"}"
    [[ "$key" == "DATABASE_URL" && "$val" == file:* ]] && continue
    printf '%s' "$val" | npx vercel env add "$key" production preview development --force 2>/dev/null \
      && echo "  ✓ $key" || echo "  · $key"
  done < .env
fi

echo ""
echo "→ Triggering production deploy via GitHub Actions..."
gh workflow run "Deploy to Vercel" --repo "$REPO" --ref main

echo ""
echo "Done. Check Actions: https://github.com/$REPO/actions"
echo "Or deploy immediately: npx vercel deploy --prod --yes"
