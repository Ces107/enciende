cp -r over/. site/
python tools/walk.py shots/a --only open,near,two,send,card,guest1,guest2,guest3
python tools/walk.py shots/f --only photo,photonear,photolit,street,list,ask,found
python tools/walk.py shots/l --only lost
python tools/walk.py shots/m --slug madrid --only open,photonear,photo
python tools/walk.py shots/x --w 412 --h 915 --only photonear,ask
python tools/walk.py shots/s --slug salamanca --only ask,list --q2 toro.20 --q libreros.10
