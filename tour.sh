cp -r over/. site/
python tools/big.py 
python tools/check.py shots/k
python tools/walk.py shots/m --slug madrid --only open
python tools/walk.py shots/a --only open,card
