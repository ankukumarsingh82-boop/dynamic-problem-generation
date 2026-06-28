#!/usr/bin/env bash
# One-time setup: link Vercel project + push secrets to GitHub for CI/CD deploy workflow.
# Prerequisites: npx vercel login, gh auth login
#
# VERCEL_TOKEN (no interactive paste needed — Cursor terminal often blocks hidden prompts):
#   export VERCEL_TOKEN=... && ./scripts/setup-vercel-cicd.sh
#   echo "..." > .vercel-token && ./scripts/setup-vercel-cicd.sh
#   ./scripts/setup-vercel-cicd.sh --skip-github-secrets   # skip token; deploy via CLI login only
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

REPO="${GITHUB_REPO:-ankukumarsingh82-boop/dynamic-problem-generation}"
SKIP_GITHUB_SECRETS=false
SKIP_DEPLOY=false

for arg in "$@"; do
  case "$arg" in
    --skip-github-secrets) SKIP_GITHUB_SECRETS=true ;;
    --skip-deploy) SKIP_DEPLOY=true ;;
    -h|--help)
      echo "Usage: ./scripts/setup-vercel-cicd.sh [--skip-github-secrets] [--skip-deploy]"
      echo ""
      echo "Set VERCEL_TOKEN via environment or .vercel-token file (gitignored)."
      exit 0
      ;;
  esac
done

resolve_vercel_token() {
  if [[ -n "${VERCEL_TOKEN:-}" ]]; then
    return 0
  fi
  if [[ -f "$ROOT/.vercel-token" ]]; then
    VERCEL_TOKEN="$(tr -d '[:space:]' < "$ROOT/.vercel-token")"
    export VERCEL_TOKEN
    return 0
  fi
  return 1
}

echo "→ Linking Vercel project (creates .vercel/project.json)..."
npx vercel link --yes --project dynamic-problem-generation

if [[ ! -f .vercel/project.json ]]; then
  echo "Error: .vercel/project.json not found after link."
  exit 1
fi

ORG_ID=$(node -e "console.log(require('./.vercel/project.json').orgId)")
PROJECT_ID=$(node -e "console.log(require('./.vercel/project.json').projectId)")

echo "→ Vercel orgId:     $ORG_ID"
echo "→ Vercel projectId: $PROJECT_ID"

if [[ "$SKIP_GITHUB_SECRETS" == false ]]; then
  if ! resolve_vercel_token; then
    echo ""
    echo "Could not find VERCEL_TOKEN. Use one of these (paste works in Cursor):"
    echo ""
    echo "  1) Create token: https://vercel.com/account/tokens"
    echo "  2) Save to file:  echo 'YOUR_TOKEN' > .vercel-token"
    echo "  3) Or export:     export VERCEL_TOKEN='YOUR_TOKEN'"
    echo "  4) Then re-run:   ./scripts/setup-vercel-cicd.sh"
    echo ""
    echo "  To skip GitHub secrets and deploy with 'vercel login' only:"
    echo "     ./scripts/setup-vercel-cicd.sh --skip-github-secrets"
    exit 1
  fi

  echo "→ Setting GitHub secrets on $REPO ..."
  printf '%s' "$VERCEL_TOKEN" | gh secret set VERCEL_TOKEN --repo "$REPO"
  printf '%s' "$ORG_ID" | gh secret set VERCEL_ORG_ID --repo "$REPO"
  printf '%s' "$PROJECT_ID" | gh secret set VERCEL_PROJECT_ID --repo "$REPO"
  echo "  ✓ VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID"
fi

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

if [[ "$SKIP_GITHUB_SECRETS" == false ]]; then
  echo ""
  echo "→ Triggering production deploy via GitHub Actions..."
  gh workflow run "Deploy to Vercel" --repo "$REPO" --ref main
  echo "  Check: https://github.com/$REPO/actions"
fi

if [[ "$SKIP_DEPLOY" == false ]]; then
  echo ""
  echo "→ Deploying to Vercel production (CLI)..."
  npx vercel deploy --prod --yes
fi

echo ""
echo "Done. App: /teacher/generate"
