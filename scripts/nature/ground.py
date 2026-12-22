# Paints ESUT's ground from the 19 Dec 2026 Sentinel-2 image (10 m) plus texture noise. Output: map tiles of the ground.
# Two seasons (GROUND_SEASON=dry|wet). Dry: colours measured from the founder's 21 Dec videos.
# Wet (about April to October): the same places, but dry and burnt grass turn green and bare earth darkens,
# in colours measured from a rainy-season aerial photo of ESUT the founder shared on 22 Dec.
# GROUND_FIELDS points at the folder holding fields.npz (not committed; it is 10 m data from Copernicus).
import numpy as np,math,json,sys,os
from PIL import Image,ImageDraw
from scipy import ndimage as nd
FD=os.environ.get('GROUND_FIELDS',os.path.dirname(__file__));SEASON=os.environ.get('GROUND_SEASON','dry')
F=np.load(os.path.join(FD,'fields.npz'));X0,Y1,RES,W,H=eval(open(os.path.join(FD,'fields_t.txt')).read())
R=6378137;C=2*math.pi*R
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
ND,BR,RD=F['nd'],F['br'],F['red']
# smooth the 10 m pixels so edges are soft
ND=nd.gaussian_filter(ND,2.5);BR=nd.gaussian_filter(BR,2.5);RD=nd.gaussian_filter(RD,2.5)
rng=np.random.default_rng(7)
def vnoise(shape,cell,seed):
    r=np.random.default_rng(seed);gy=shape[0]//cell+3;gx=shape[1]//cell+3;g=r.random((gy,gx))
    return nd.zoom(g,cell,order=3)[:shape[0],:shape[1]]
def hexc(h):return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
COL={'bare':('#a8683a','#8f5530','#b97b4a'),'dry':('#8a6e4a','#6e5539','#a08560'),'green':('#56602f','#37431d','#727540'),'burnt':('#7a6c43','#5c5230','#958656'),'built':('#b88a62','#9c7150','#c99d77')}
if SEASON=='wet':COL={'bare':('#9c5b33','#844a2a','#ae6b42'),'dry':('#5b6b36','#425227','#76864c'),'green':('#4c6230','#34461e','#667b43'),'burnt':('#58683a','#405028','#728450'),'built':('#b08360','#956b4c','#c29672')}
BMASK=None
def tile(z,x,y,size=256):
    # web-mercator metres of each pixel centre
    n=2**z;mpp=C/n/size
    xs=(x*size+np.arange(size)+.5)*mpp-C/2;ys=C/2-(y*size+np.arange(size)+.5)*mpp
    fx=(xs-X0)/RES;fy=(Y1-ys)/RES
    gx,gy=np.meshgrid(fx,fy)
    inside=(gx>2)&(gx<W-3)&(gy>2)&(gy<H-3)
    if not inside.any():return None
    # domain warp for organic edges
    wn=vnoise((size,size),max(4,int(12/mpp)),z*7+x*3+y)-.5;wn2=vnoise((size,size),max(4,int(12/mpp)),z*11+x*5+y*2)-.5
    sx=np.clip(gx+wn*6/RES*2,0,W-1);sy=np.clip(gy+wn2*6/RES*2,0,H-1)
    nd_=nd.map_coordinates(ND,[sy,sx],order=1);br=nd.map_coordinates(BR,[sy,sx],order=1);rd=nd.map_coordinates(RD,[sy,sx],order=1)
    g=ss(.37,.47,nd_);burnt=ss(965,885,br)*ss(.36,.27,nd_)*(1-g)*.85;bare=ss(1000,1140,br)*ss(1.48,1.7,rd)*(1-g)*(1-burnt)
    dry=np.clip(1-g-burnt-bare,0,1)
    wts={'green':g,'burnt':burnt,'bare':bare,'dry':dry}
    # world-anchored detail noise (so neighbouring tiles match): sample by absolute metres
    def wnoise(scale,seed):
        # hash-based value noise on world grid
        ix=np.floor(xs/scale);iy=np.floor(ys/scale);fxs=xs/scale-ix;fys=ys/scale-iy
        def h(a,b):
            v=np.sin(a[None,:]*127.1+b[:,None]*311.7+seed*74.7)*43758.5453;return v-np.floor(v)
        a=h(ix,iy);b_=h(ix+1,iy);c=h(ix,iy-1);d=h(ix+1,iy-1)
        ux=fxs*fxs*(3-2*fxs);uy=fys*fys*(3-2*fys);U=ux[None,:];V=uy[:,None]
        return a*(1-U)*(1-V)+b_*U*(1-V)+c*(1-U)*V+d*U*V
    out=np.zeros((size,size,3))
    fine=wnoise(max(.9,2.2*mpp),1);mid=wnoise(max(3,3*mpp),2);big=wnoise(11,3);streak=wnoise(max(.9,2.2*mpp),4)
    for k,wt in wts.items():
        base,dk,lt=[hexc(c) for c in COL[k]]
        t=np.clip(.5+.5*(mid-.5)+.55*(big-.5)+.28*(fine-.5)*(1 if mpp<1.5 else .3),0,1)
        if k=='dry':t=np.clip(t+.22*(streak-.5)*(mpp<1.5),0,1)
        if k=='green':t=np.clip(t-.25*(wnoise(1.6,5)>.62),0,1)
        if k=='burnt':t=np.clip(t+.22*(streak-.5)*(mpp<1.5),0,1)  # burnt ground is shown as grass
        col=np.where(t[...,None]<.5,dk+(base-dk)*(t[...,None]*2),base+(lt-base)*((t[...,None]-.5)*2))
        out+=col*wt[...,None]
    # fade out at the edge of the data
    edge=np.minimum.reduce([gx-2,W-3-gx,gy-2,H-3-gy])/40;a=np.clip(edge,0,1)*inside
    img=np.dstack([np.clip(out,0,255),a*255]).astype('uint8')
    return Image.fromarray(img,'RGBA')
if __name__=='__main__':
    z,x,y=map(int,sys.argv[1:4]);tile(z,x,y).save(sys.argv[4])
