#!/usr/bin/env bash
# bash tools/turn.sh tools/look.mjs ... | tools/path_map.mjs ...: waits for its turn in the shared queue as long as needed
cd "$(dirname "$0")/.."; for i in 1 2 3 4 5 6 7 8; do python ../wt-v110/products/tools/heavy.py -- node "$@"; x=$?; [ $x = 4 ] || [ $x = 5 ] || break; done; echo "exit $x"
