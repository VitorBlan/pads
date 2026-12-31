import json,struct,numpy as np
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=b[28+n:]
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];c=NC[a['type']];t=np.dtype(CT[a['componentType']]);o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or t.itemsize*c
        r=np.ndarray((a['count'],c),t,s.b,o,(st,t.itemsize)).copy()
        if a.get('normalized'): r=r.astype('f4')/np.iinfo(t).max
        return r
    def img(s,i):
        v=s.j['bufferViews'][s.j['images'][i]['bufferView']];o=v.get('byteOffset',0);return s.b[o:o+v['byteLength']]
def qm(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def world(g,pose=None):
    N=g.j['nodes'];par={c:i for i,n in enumerate(N) for c in n.get('children',[])};W={}
    def f(i):
        if i in W:return W[i]
        n=N[i];p=(pose or {}).get(i,{});m=np.eye(4);m[:3,:3]=qm(p.get('rotation',n.get('rotation',[0,0,0,1])))*np.array(p.get('scale',n.get('scale',[1,1,1])));m[:3,3]=p.get('translation',n.get('translation',[0,0,0]))
        W[i]=f(par[i])@m if i in par else m;return W[i]
    for i in range(len(N)):f(i)
    return W,par
