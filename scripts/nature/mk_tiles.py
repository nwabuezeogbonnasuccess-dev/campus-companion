import math,os,sys,importlib.util
from concurrent.futures import ProcessPoolExecutor
# dry season tiles go to public/ground, rainy season (GROUND_SEASON=wet) to public/ground-wet
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','public','ground-wet' if os.environ.get('GROUND_SEASON')=='wet' else 'ground')
def t(lng,lat,z):n=2**z;return int((lng+180)/360*n),int((1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n)
def job(a):
    z,x,y=a
    spec=importlib.util.spec_from_file_location('g',os.path.join(os.path.dirname(os.path.abspath(__file__)),'ground.py'));g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
    im=g.tile(z,x,y)
    if im is None or im.getextrema()[3][1]==0:return 0
    p=f'{OUT}/{z}/{x}';os.makedirs(p,exist_ok=True);im.save(f'{p}/{y}.webp',quality=78,method=5);return 1
if __name__=='__main__':
    J=[]
    for z in range(14,19):
        x0,y0=t(7.522,6.322,z);x1,y1=t(7.562,6.292,z)
        J+=[(z,x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
    print(len(J),flush=True)
    with ProcessPoolExecutor(6) as p:print(sum(p.map(job,J,chunksize=8)))
