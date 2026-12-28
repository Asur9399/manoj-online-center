#!/usr/bin/env bash
set -e
if [ -z "$1" ]; then
  echo "Usage: bash set_api_url.sh https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec"
  exit 1
fi
URL="$1"
for f in web/index.html web/owner.html web/staff.html web/pc-login.html web/counter-form.html; do
  if [ -f "$f" ]; then
    sed -i "s|webhookUrl: \"\"|webhookUrl: \"$URL\"|g" "$f"
    sed -i "s|const API_URL = \"\";|const API_URL = \"$URL\";|g" "$f"
    echo "Updated $f"
  fi
done
echo "Done! All 4 portals (Customer, Owner, Staff, PC Login) linked to Google Apps Script."
