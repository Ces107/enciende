#!/usr/bin/env bash
# bash tools/github.sh <file with the commands>: runs them on a machine of GitHub (branch «look-map» of Ces107/enciende, never the site itself) and brings the pictures to shots/gh-<hour>/. Only public files go: my pages and these tools. It deletes nothing
set -e
job="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
here="$(cd "$(dirname "$0")/.." && pwd)"
look="$here/../enciende-look"
out="$here/shots/gh-$(date +%H%M%S)"
mkdir -p "$look/site" "$look/tools"
cd "$here/site"
cp index.html map.js map.css spain.js icon.svg overpass.woff2 "$look/site/"
cp -r provincia compartir "$look/site/"; for d in gl ca va words libros; do if [ -d "$d" ]; then cp -r "$d" "$look/site/"; fi; done
cp town.js find.js pared.js night-plan.js page.css "$look/site/"; for v in a-bana l-escala el-campello riano muros cudillero leon ribadeo cadaques vic morella denia cambil albatera turrillas; do cp -r "$v" "$look/site/"; done   # some villages, for path_town.mjs
mkdir -p "$look/site/old"; for f in town find pared; do git show origin/main:$f.js > "$look/site/old/$f.js"; done   # what is online now, to compare
cp "$here/tools/path_town.mjs" "$here/tools/look4.mjs" "$here/tools/streets_get.mjs" "$here/tools/path_streets.mjs" "$here/tools/one_light.mjs" "$here/tools/first_touch.mjs" "$here/tools/retry.mjs" "$here/tools/streets_ids.txt" "$here/tools/ground.mjs" "$here/tools/look.mjs" "$here/tools/path_map.mjs" "$here/tools/serve_map.py" "$here/tools/lights_stub.mjs" "$here/tools/live.mjs" "$here/tools/serve.py" "$here/tools/full.mjs" "$here/tools/race.mjs" "$here/tools/outage.mjs" "$here/tools/first_look.mjs" "$look/tools/"; if [ -f "$here/tools/path_f8.mjs" ]; then cp "$here/tools/path_f8.mjs" "$look/tools/"; fi
cp "$job" "$look/run.sh"
cd "$look"
git add -A
git -c user.name=Ces107 -c user.email=145301084+Ces107@users.noreply.github.com commit -q --allow-empty -m "Look"
git push -q origin look-map
sha=$(git rev-parse HEAD)
for i in $(seq 1 20); do
  id=$(gh run list -R Ces107/enciende -b look-map -c "$sha" --json databaseId --jq '.[0].databaseId')
  [ -n "$id" ] && break
  sleep 3
done
gh run watch "$id" -R Ces107/enciende --exit-status >/dev/null || true
gh run download "$id" -R Ces107/enciende -n shots -D "$out"
echo "pictures: $out"
cat "$out/log.txt"
