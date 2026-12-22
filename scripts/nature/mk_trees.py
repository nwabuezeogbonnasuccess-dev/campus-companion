# Places trees and bushes on campus. WHERE: from how green each 10 m patch was on the
# Sentinel-2 image of 19 Dec 2026 (an estimate: single trees are smaller than the image's pixels).
# WHAT they look like: the kinds seen in the founder's 21 Dec videos.
import numpy as np,math,json
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree
F=np.load('fields.npz');X0,Y1,RES,W,H=eval(open('fields_t.txt').read());R=6378137
ND=nd.gaussian_filter(F['nd'],2.0)
def m(lng,lat):return lng*math.pi/180*R,math.log(math.tan(math.pi/4+math.radians(lat)/2))*R
def g2(lng,lat):x,y=m(lng,lat);return (x-X0)/RES,(Y1-y)/RES
def ll(gx,gy):x=X0+gx*RES;y=Y1-gy*RES;return x/R*180/math.pi,math.degrees(2*math.atan(math.exp(y/R))-math.pi/2)
P='C:/Users/HP/Desktop/THE PROJECT/campus-companion/'
camp=Image.new('L',(W,H));ImageDraw.Draw(camp).polygon([g2(*p) for p in json.load(open('campus_outline.json'))],fill=255)
camp=np.array(camp)>0
blk=Image.new('L',(W,H));d=ImageDraw.Draw(blk)
for f in json.load(open(P+'public/data/campus-buildings.geojson'))['features']:
    g=f['geometry'];rings=[g['coordinates'][0]] if g['type']=='Polygon' else [p[0] for p in g['coordinates']]
    for r in rings:d.polygon([g2(*q[:2]) for q in r],fill=255)
import re
for lng,lat in re.findall(r'at: \[([\d.]+), ([\d.]+)\]',open(P+'content/models.ts').read()):
    x,y=g2(float(lng),float(lat));rr=24/RES;d.ellipse((x-rr,y-rr,x+rr,y+rr),fill=255)
J=json.load(open(P+'public/data/campus-paths.json'));pts=J['points'];kinds=J['kinds']
BUF={'footpath':2.2,'track':3,'steps':2,'road':6.5,'main road':9}
for a,b,k,*_ in J['links']:
    w=BUF.get(kinds[k],3);d.line([g2(*pts[a]),g2(*pts[b])],fill=255,width=max(1,int(2*w/RES)))
blk=nd.binary_dilation(np.array(blk)>0,iterations=2)
ok=camp&~blk
gr=np.clip((ND-.355)/(.48-.355),0,1);gr=gr*gr*(3-2*gr)
dens=(0.0042*gr+0.00055)*ok          # trees per square metre
bush=(0.0030*gr*(1-gr)*4+0.0004)*ok   # low bushes, most at the edges of green patches
rng=np.random.default_rng(21)
def scatter(den,mind):
    tot=den.sum()*RES*RES;n=int(tot*1.3*den.max()/den.mean());ys=rng.random(n)*H;xs=rng.random(n)*W
    p=den[ys.astype(int),xs.astype(int)]/den.max();keep=rng.random(n)<p;xs,ys=xs[keep],ys[keep]
    out=[];kd=None;pts=[]
    order=rng.permutation(len(xs))
    acc=np.zeros(len(xs),bool);grid={}
    cs=mind/RES
    for i in order:
        gx,gy=xs[i],ys[i];key=(int(gx/cs),int(gy/cs));bad=False
        for dx in (-1,0,1):
            for dy in (-1,0,1):
                for (ox,oy) in grid.get((key[0]+dx,key[1]+dy),()):
                    if (ox-gx)**2+(oy-gy)**2<cs*cs:bad=True;break
                if bad:break
            if bad:break
        if not bad:grid.setdefault(key,[]).append((gx,gy));out.append((gx,gy))
    return out
T=scatter(dens,4.5);B=scatter(bush,3.0)
SP=['mango','broad','umbrella','feathery','palm','bush']
lng0,lat0=7.5385,6.3055;ox,oy=m(lng0,lat0);k=math.cos(math.radians(lat0))
rows=[]
for gx,gy in T:
    g=gr[int(gy),int(gx)];u=rng.random()
    if g>.55:s=0 if u<.42 else 1 if u<.72 else 2 if u<.84 else 4
    else:s=2 if u<.32 else 3 if u<.56 else 1 if u<.8 else 4
    h={0:(7,10),1:(7,12),2:(8,12),3:(5,8),4:(7,11)}[s];h=rng.uniform(*h)
    r={0:h*.45,1:h*.38,2:h*.62,3:h*.36,4:3.2}[s]*rng.uniform(.85,1.15)
    x=(X0+gx*RES-ox)*k;y=(Y1-gy*RES-oy)*k   # metres east and north of the origin
    rows.append([round(x*10),round(y*10),s,round(h*10),round(r*10),int(rng.integers(0,360))])
for gx,gy in B:
    x=(X0+gx*RES-ox)*k;y=(Y1-gy*RES-oy)*k;h=rng.uniform(1,2.2)
    rows.append([round(x*10),round(y*10),5,round(h*10),round(h*rng.uniform(.6,.9)*10),int(rng.integers(0,360))])
print('trees',len(T),'bushes',len(B))
json.dump({'note':'Tree and bush positions are estimates from the Copernicus Sentinel-2 image of 19 Dec 2026 (how green each 10 m patch was). Kinds and colours come from the founder\'s videos of 21 Dec 2026. Units: decimetres east/north of origin.','origin':[lng0,lat0],'kinds':SP,'columns':['x','y','kind','height','crown','turn'],'trees':rows},open(P+'public/data/campus-trees.json','w'),separators=(',',':'))
import os;print(os.path.getsize(P+'public/data/campus-trees.json'))
