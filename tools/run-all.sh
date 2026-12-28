node tools/path_map.mjs shots
node tools/look.mjs shots 360x640@2,412x780@2,1440x900,1280x720 "front40=/enciende/?api=fake&n=40" "leon=/enciende/provincia/leon/?api=fake&n=700" "type=/enciende/?api=fake&n=1500::type=cud"
node tools/look.mjs shots 360x640@2 "full=/enciende/?api=fake&n=40::full" "leontap=/enciende/provincia/leon/?api=fake&n=700::tap=200,430" "down=/enciende/?api=http://localhost:9::wait=9500"
