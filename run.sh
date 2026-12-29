sleep 0; node tools/first_look.mjs shots turrillas,villacanas,barcelona,albatera local
(node tools/full.mjs shots > shots/a.txt 2>&1 &) ; node tools/outage.mjs shots; for i in $(seq 1 90); do grep -qE '^[0-9]+ of |Error' shots/a.txt && break; sleep 3; done; cat shots/a.txt
