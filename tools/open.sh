#!/usr/bin/env bash
# bash tools/open.sh: only when the lead says so. Google may list the front page and the 50 provinces of cesio.es/enciende, with their sitemap. The villages keep their noindex.
# bash tools/open.sh try: the same on this PC, then everything back as it was; nothing is published
set -e
cd "$(dirname "$0")/.."
touch OPEN
python -X utf8 make_provinces.py
n=$(cat site/index.html site/provincia/*/index.html site/gl/index.html site/ca/index.html site/va/index.html | grep -c 'noindex' || true)
u=$(grep -c '<loc>' site/sitemap.xml)
echo "pages with noindex: $n (0 expected) · addresses in the sitemap: $u (66 expected)"
[ "$n" = 0 ] && [ "$u" = 66 ]
if [ "$1" = try ]; then
  mv OPEN shots/OPEN.try
  mv site/sitemap.xml shots/sitemap.try.xml
  python -X utf8 make_provinces.py
  echo "tried; back as it was"
  exit 0
fi
export GIT_AUTHOR_NAME=Ces107 GIT_COMMITTER_NAME=Ces107
export GIT_AUTHOR_EMAIL=145301084+Ces107@users.noreply.github.com GIT_COMMITTER_EMAIL=145301084+Ces107@users.noreply.github.com
git add OPEN
git commit -q -m "Open: Google may list the front page and the provinces" -- OPEN
git push -q origin HEAD:workshop
cd site
git add sitemap.xml
git commit -q -m "Open: the front page and the 50 provinces for Google, with their sitemap" -- index.html provincia sitemap.xml
git push -q origin HEAD:main
echo "pushed $(git log -1 --format=%h); waiting for the page"
for i in $(seq 1 40); do
  if [ "$(curl -s "https://cesio.es/enciende/sitemap.xml?$i" | grep -c '<loc>')" = 66 ] && ! curl -s "https://cesio.es/enciende/provincia/leon/?$i" | grep -q noindex && ! curl -s "https://cesio.es/enciende/?$i" | grep -q noindex; then
    echo "online: front page, provinces and sitemap are open"
    exit 0
  fi
  sleep 10
done
echo "pushed, but not seen online after 7 minutes: look at the Actions of Ces107/enciende"
exit 1
