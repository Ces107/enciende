# which council each of the 48 places of the atlas is in: the line UNDER of site/town.js. python -X utf8 tools/drowned.py
import sys,json,re,pathlib,collections
I=pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0,str(I/'adivina-pueblos')); import data as adi
BOOK=I/'plusUltra/state/kdp-original-2026-12/book'; sys.path.insert(0,str(BOOK)); from places import P
N={r['id']:r for r in []}
idx=json.loads((I/'plusUltra/state/bigidea/round-2/town/pack/index.json').read_text(encoding='utf8'))['t']; name={r[0]:r[1] for r in idx}
polys=collections.defaultdict(list)
for f in sorted((I/'adivina-pueblos/tmp/topo').glob('*_70.json')):
    A,G=adi.load(f.name[:2],70)
    for i,ps in G.items():
        for poly in ps:
            for r in poly:
                pts=[]
                for a in r: pts+= A[a] if a>=0 else A[~a][::-1]
                polys[i].append(pts)
def inside(pts,x,y):
    c=False
    for (a,b),(d,e) in zip(pts,pts[1:]+pts[:1]):
        if (b>y)!=(e>y) and x<(d-a)*(y-b)/(e-b)+a: c=not c
    return c
out={}
for k,(lon,lat,km) in P.items():
    hit=[i for i,R in polys.items() if sum(inside(p,lon,lat) for p in R)%2]
    nm=json.load(open(BOOK/f'facts/{k}.json',encoding='utf8'))['name']; print(k,nm,'|',[(i,name.get(i[:5],'?')) for i in hit]); 
    if hit: out.setdefault(hit[0][:5],[]).append(nm)
print(len(out)); json.dump(out,open('shots/drowned.json','w',encoding='utf8'),ensure_ascii=False)
