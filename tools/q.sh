#!/usr/bin/env bash
# bash tools/q.sh <command>: a browser job in the shared queue, waiting for its turn as long as needed
cd ~/IdeaProjects/enciende; export PWLOCK_NAME=D2-enciende; for i in 1 2 3 4 5 6 7 8 9; do python ../wt-v110/products/tools/heavy.py -- python ../wt-v110/products/tools/pwlock.py run --kind functional -- "$@"; x=$?; [ $x = 4 ] || break; done; echo "exit $x"
