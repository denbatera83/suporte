# Pinta uma camiseta clara e inteira (cobre a barriga) na textura da personagem.
# Uso: python3 -I roupa.py personagem.glb roupa.png f2efe8   (a última parte é a cor da camiseta)
import json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
glb, saida, cor = sys.argv[1], sys.argv[2], tuple(int(sys.argv[3][i:i+2], 16) for i in (0, 2, 4))
b = open(glb, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); off = 20 + n + 8
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    comp = {5126: np.float32, 5123: np.uint16, 5125: np.uint32}[a['componentType']]
    k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    arr = np.frombuffer(b, dtype=comp, count=a['count'] * k, offset=off + bv.get('byteOffset', 0) + a.get('byteOffset', 0))
    return arr.reshape(-1, k) if k > 1 else arr
pr = j['meshes'][0]['primitives'][0]
P = acc(pr['attributes']['POSITION']); UV = acc(pr['attributes']['TEXCOORD_0']); I = acc(pr['indices']).reshape(-1, 3)
bv = j['bufferViews'][j['images'][j['textures'][pr.get('material', 0) and 0 or 0]['source'] if False else 2]['bufferView']]
import io
tex = Image.open(io.BytesIO(b[off + bv.get('byteOffset', 0): off + bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB')
W, H = tex.size; SS = 4
mask = Image.new('L', (W * SS, H * SS), 0); dm = ImageDraw.Draw(mask)
c = P[I].mean(axis=1); ax = np.abs(c[:, 0]); y = c[:, 1]
tronco = (ax < 0.21) & (y > 0.86) & (y < 1.40)
manga = (ax >= 0.15) & (ax < 0.37) & (y > 1.24) & (y < 1.52)
sel = np.where(tronco | manga)[0]
for t in sel:
    pts = [(UV[v][0] * W * SS, UV[v][1] * H * SS) for v in I[t]]
    dm.polygon(pts, fill=255)
mask = mask.resize((W, H), Image.LANCZOS).filter(ImageFilter.MaxFilter(5))
a = np.asarray(tex).astype(np.float32); m = np.asarray(mask).astype(np.float32) / 255
# não pinta a calça amarela (a cintura continua amarela)
r, g, bb = a[..., 0], a[..., 1], a[..., 2]
amarelo = (r > 180) & (g > 150) & (bb < 120)
m[amarelo] = 0
# só pinta onde é pele (marrom) ou a blusinha cinza; cabelo preto e detalhes coloridos ficam
mx_, mn_ = a.max(axis=2), a.min(axis=2); sat = (mx_ - mn_) / (mx_ + 1)
pele = (r > g) & (g > bb) & (r > 70) & (r < 230) & (r - bb > 25)
cinza = (sat < 0.22) & (mx_ > 80)
m[~(pele | cinza)] = 0
L = a.mean(axis=2); sel_px = m > 0.5
mu, sd = L[sel_px].mean(), L[sel_px].std() + 1e-3
sombra = np.clip(0.9 + 0.12 * (L - mu) / sd, 0.72, 1.05)[..., None]
nova = np.array(cor, np.float32)[None, None, :] * sombra
res = a * (1 - m[..., None]) + nova * m[..., None]
Image.fromarray(np.clip(res, 0, 255).astype(np.uint8)).save(saida)
print('ok', len(sel), 'triângulos pintados')
