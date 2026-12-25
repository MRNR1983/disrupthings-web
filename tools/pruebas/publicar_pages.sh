#!/bin/sh
set -e
cd "$(dirname "$0")/../.."
D=$(mktemp -d)
git fetch -q origin +gh-pages:refs/remotes/origin/gh-pages
if git cat-file -e origin/gh-pages:pao 2>/dev/null; then git archive origin/gh-pages pao | tar xf - -C "$D"; fi
git ls-files | grep -vE '^(content|tools|docs)/|^\.|^sitemap.xml|^robots.txt' | tar cf - -T - | tar xf - -C "$D"
touch "$D/.nojekyll"
printf 'User-agent: *\nDisallow: /\n' > "$D/robots.txt"
grep -rL 'name="robots"' --include=*.html "$D" | xargs -r sed -i 's/<head>/<head>\n<meta name="robots" content="noindex">/'
I=$(mktemp -u)
T=$(GIT_INDEX_FILE=$I git --work-tree="$D" add -A . && GIT_INDEX_FILE=$I git write-tree)
N=$(git ls-tree -r --name-only "$T" | wc -l)
[ "$N" -gt 50 ]
C=$(git commit-tree "$T" -p origin/gh-pages -m "Vista del sitio DS")
git push origin "$C:refs/heads/gh-pages"
