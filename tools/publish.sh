#!/usr/bin/env bash
# Builds for GitHub Pages and replaces the gh-pages branch with the result.
set -euo pipefail
cd "$(dirname "$0")/.."
repo=nexus-fan-archive
npx tsc --noEmit
npx vite build --base="/$repo/" --outDir dist-pages --emptyOutDir --logLevel error
touch dist-pages/.nojekyll
url=$(git remote get-url origin)
name=$(git config user.name)
mail=$(git config user.email)
cd dist-pages
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$mail" commit -q -m "Publish site"
git push -q -f "$url" gh-pages
git rev-parse HEAD
