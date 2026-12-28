node tools/path_map.mjs shots
node tools/look.mjs shots 360x640@2,412x915@2,1366x700,1440x900 "who=/enciende/?api=fake&n=40" "whoprov=/enciende/provincia/leon/?api=fake&n=40"
node tools/look.mjs shots 360x640@2,1366x700 "whofoot=/enciende/::js=(scrollTo(0,1e6),1)::wait=600" "whoact=/enciende/provincia/leon/?api=fake&n=40::js=(document.querySelector('.acts').scrollIntoView(),1)::wait=600" "whodatos=/enciende/::js=(document.querySelector('.datos').click(),document.querySelector('#datos').scrollTo(0,1e5),1)::wait=500" "whooff=/enciende/?api=http://localhost:8788::wait=9500"
