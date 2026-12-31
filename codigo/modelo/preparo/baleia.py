# Prepara a baleia espacial de Vitu para o jogo: números menores na malha e imagens em webp. A forma não muda.
#   python3 modelo/preparo/baleia.py Baleia_espacial.glb   (rodar em codigo/; precisa de numpy e pillow)
import io, json, struct, sys
import numpy as np
from PIL import Image
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5123: '<u2'}[a['componentType']]; w = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]
    return np.frombuffer(B, t, a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w)
P = J['meshes'][0]['primitives'][0]; A = P['attributes']; p, nr, uv, ix = acc(A['POSITION']), acc(A['NORMAL']), acc(A['TEXCOORD_0']), acc(P['indices'])
assert uv.min() >= 0 and uv.max() <= 1
esc = float(np.abs(p).max()); out = b''; info = {'esc': esc, 'v': len(p), 'i': len(ix)}
for k, a in (('p', np.round(p / esc * 32767).astype('<i2')), ('uv', np.round(uv * 65535).astype('<u2')), ('ix', ix.astype('<u2')), ('n', np.round(nr * 127).astype('i1'))):
    info[k] = [len(out), a.size]; out += a.tobytes()
open('modelo/baleia/baleia.bin', 'wb').write(out); json.dump(info, open('modelo/baleia/baleia.json', 'w'))
M = J['materials'][0]
for nome, t in (('cor', M['pbrMetallicRoughness']['baseColorTexture']['index']), ('luz', M['emissiveTexture']['index'])):
    v = J['bufferViews'][J['images'][J['textures'][t]['source']]['bufferView']]
    Image.open(io.BytesIO(B[v['byteOffset']:v['byteOffset'] + v['byteLength']])).convert('RGB').save(f'modelo/baleia/{nome}.webp', quality=86, method=6)
print(info)
