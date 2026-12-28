cp -r over/. site/
python tools/walk.py shots/f --only ask,found
python tools/walk.py shots/s --slug salamanca --only ask,list --q2 toro.20 --q libreros.10
python tools/walk.py shots/n --slug novetle --only ask --q virgen.del.rosario.5
python tools/walk.py shots/x --w 412 --h 915 --only open,photo,photonear,photolit,send
python tools/walk.py shots/m --slug madrid --only photo,photonear,photolit
