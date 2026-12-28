#!/data/data/com.termux/files/usr/bin/bash
set -e
REPO_NAME="${1:-manoj-online-center}"
echo "=================================================="
echo " MANOJ ONLINE CENTER — GitHub Auto Repo & Build"
echo " Design by Rudra: @asur9399"
echo "=================================================="
pkg update -y
pkg install -y git gh
if ! gh auth status >/dev/null 2>&1; then
  gh auth login
fi
GH_USER=$(gh api user -q .login)
git config --global user.name "$GH_USER"
git config --global user.email "${GH_USER}@users.noreply.github.com"
if [ ! -d ".git" ]; then
  git init
  git branch -M main
fi
git add .
git commit -m "Deploy Manoj Online Center v26 (Instant Bell & Popup Alerts + Colourful QR + CSC Auto-Fill)" || true
if gh repo view "$GH_USER/$REPO_NAME" >/dev/null 2>&1; then
  git remote remove origin 2>/dev/null || true
  git remote add origin "https://github.com/$GH_USER/$REPO_NAME.git"
  git push -u origin main --force
else
  gh repo create "$REPO_NAME" --public --source=. --remote=origin --push
fi
gh api -X POST "repos/$GH_USER/$REPO_NAME/pages" -f build_type="workflow" 2>/dev/null || true
echo ""
echo "=================================================="
echo " DONE! GitHub Pages + APK + EXE Build Started!"
echo " Live Website : https://$GH_USER.github.io/$REPO_NAME/"
echo " Owner Panel  : https://$GH_USER.github.io/$REPO_NAME/owner.html"
echo " Staff Panel  : https://$GH_USER.github.io/$REPO_NAME/staff.html"
echo " APK & EXE    : https://github.com/$GH_USER/$REPO_NAME/actions"
echo "=================================================="
