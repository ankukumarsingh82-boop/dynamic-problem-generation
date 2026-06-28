#!/usr/bin/env bash
# Set VERCEL_TOKEN GitHub secret from .vercel-token file (one-time).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="${GITHUB_REPO:-ankukumarsingh82-boop/dynamic-problem-generation}"

if [[ ! -f "$ROOT/.vercel-token" ]]; then
  echo "Create a token at https://vercel.com/account/tokens"
  echo "Then run: echo 'YOUR_TOKEN' > .vercel-token"
  exit 1
fi

TOKEN="$(tr -d '[:space:]' < "$ROOT/.vercel-token")"
printf '%s' "$TOKEN" | gh secret set VERCEL_TOKEN --repo "$REPO"
echo "✓ VERCEL_TOKEN set on $REPO"
echo "Re-run deploy: gh workflow run 'Deploy to Vercel' --repo $REPO --ref main"
