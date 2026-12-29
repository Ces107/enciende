(node tools/full.mjs shots > shots/a.txt 2>&1 &) ; node tools/race.mjs shots; node tools/outage.mjs shots; for i in $(seq 1 90); do grep -qE '^[0-9]+ of |Error' shots/a.txt && break; sleep 3; done; cat shots/a.txt
node tools/first_look.mjs shots villacanas,cardena local
