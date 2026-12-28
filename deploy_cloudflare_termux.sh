#!/data/data/com.termux/files/usr/bin/bash
set -e
PROJECT="${1:-manoj-online-center}"
echo "=================================================="
echo " MANOJ ONLINE CENTER — Cloudflare Pages Auto Deploy"
echo " Design by Rudra: @asur9399"
echo "=================================================="
pkg update -y
pkg install -y nodejs-lts
if ! command -v wrangler >/dev/null 2>&1; then
  npm install -g wrangler
fi
echo "Cloudflare login check..."
wrangler whoami >/dev/null 2>&1 || wrangler login
echo "Deploying ./web to Cloudflare Pages ($PROJECT)..."
wrangler pages project create "$PROJECT" --production-branch=main 2>/dev/null || true
wrangler pages deploy ./web --project-name="$PROJECT" --branch=main
echo ""
echo "=================================================="
echo " LIVE ON CLOUDFLARE PAGES!"
echo " Customer Website : https://$PROJECT.pages.dev/"
echo " Owner Dashboard  : https://$PROJECT.pages.dev/owner.html"
echo " Shop Print QR    : https://$PROJECT.pages.dev/print.html"
echo "=================================================="
