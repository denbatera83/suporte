# Pinta a roupa de astronauta na textura da personagem realista (personagem.glb).
# Cada pixel ganha a cor da parte do corpo onde está (pose T): traje todo branco, com dobras do tecido,
# costuras (zíper, cintura, ombros, joelhos), luvas e botas brancas e sola cinza.
# Uso: python3 -I traje.py personagem.glb traje.jpg
import json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

glb, saida = sys.argv[1], sys.argv[2]
b = open(glb, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); off = 20 + n + 8
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    comp = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]
    k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    arr = np.frombuffer(b, dtype=comp, count=a['count'] * k, offset=off + bv.get('byteOffset', 0) + a.get('byteOffset', 0))
    return arr.reshape(-1, k) if k > 1 else arr
pr = j['meshes'][0]['primitives'][0]
P = acc(pr['attributes']['POSITION']); UV = acc(pr['attributes']['TEXCOORD_0']); I = acc(pr['indices']).reshape(-1, 3)
JN = acc(pr['attributes']['JOINTS_0']); W = acc(pr['attributes']['WEIGHTS_0'])
nomes = [j['nodes'][i]['name'].split(':')[-1] for i in j['skins'][0]['joints']]
dom = JN[np.arange(len(JN)), W.argmax(1)]
osso = np.array([nomes[d] for d in dom])

TAM = 1024
BRANCO, LUVA, BOTA, SOLA, COSTURA, ESCURO = (226, 225, 220), (212, 212, 207), (220, 219, 214), (120, 122, 126), (178, 178, 172), (40, 42, 48)
c = P[I].mean(axis=1); yc = c[:, 1]
os_tri = osso[I[:, 0]]
# tipo de cada triângulo: 0 traje, 1 luva, 2 bota, 3 cabeça
tipo = np.zeros(len(I), np.int8)
tipo[np.array(['Hand' in o for o in os_tri])] = 1
tipo[np.array([o in ('LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase') for o in os_tri]) | (yc < 0.16)] = 2
tipo[np.array([o in ('Head', 'HeadTop_End', 'Neck') for o in os_tri]) & (yc > 1.36)] = 3
# rasteriza: cada pixel guarda a posição 3D (pose T) e o tipo
POS = np.zeros((TAM, TAM, 3), np.float32); TIPO = np.full((TAM, TAM), -1, np.int8)
U = UV * TAM - 0.5
for t in range(len(I)):
    a, b2, c2 = I[t]; pa, pb, pc = U[a], U[b2], U[c2]
    x0, x1 = int(np.floor(min(pa[0], pb[0], pc[0]))), int(np.ceil(max(pa[0], pb[0], pc[0])))
    y0, y1 = int(np.floor(min(pa[1], pb[1], pc[1]))), int(np.ceil(max(pa[1], pb[1], pc[1])))
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, TAM - 1), min(y1, TAM - 1)
    if x1 < x0 or y1 < y0: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
    den = (pb[1] - pc[1]) * (pa[0] - pc[0]) + (pc[0] - pb[0]) * (pa[1] - pc[1])
    if abs(den) < 1e-12: continue
    l1 = ((pb[1] - pc[1]) * (gx - pc[0]) + (pc[0] - pb[0]) * (gy - pc[1])) / den
    l2 = ((pc[1] - pa[1]) * (gx - pc[0]) + (pa[0] - pc[0]) * (gy - pc[1])) / den
    l3 = 1 - l1 - l2; m = (l1 > -0.02) & (l2 > -0.02) & (l3 > -0.02)
    if not m.any(): continue
    p = l1[m, None] * P[a] + l2[m, None] * P[b2] + l3[m, None] * P[c2]
    POS[gy[m], gx[m]] = p; TIPO[gy[m], gx[m]] = tipo[t]
# preenche as bordas das ilhas (para não aparecer costura)
for _ in range(6):
    vazio = TIPO < 0
    if not vazio.any(): break
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        viz = np.roll(np.roll(TIPO, dy, 0), dx, 1); pv = np.roll(np.roll(POS, dy, 0), dx, 1)
        m = (TIPO < 0) & (viz >= 0); TIPO[m] = viz[m]; POS[m] = pv[m]
x, y = POS[..., 0], POS[..., 1]; ax = np.abs(x)
img = np.zeros((TAM, TAM, 3), np.float32); img[:] = BRANCO
z = POS[..., 2]
def pinta(m, cor): img[m] = cor
def escurece(m, f): img[m] *= f
braco = (ax > 0.12) & (y > 1.18)
# dobras do tecido: ondas suaves ao longo dos braços e das pernas
escurece(braco, (0.955 + 0.045 * np.cos(ax * 95))[braco, None])
perna = ~braco & (y < 0.88) & (y > 0.2)
escurece(perna, (0.955 + 0.045 * np.cos(y * 80 + ax * 20))[perna, None])
# costuras: zíper no meio do peito, cintura, ombros e joelhos
pinta(~braco & (np.abs(x) < 0.004) & (y > 0.92) & (y < 1.28) & (z > 0), COSTURA)
pinta(~braco & (y > 0.94) & (y < 0.95), COSTURA)
pinta(braco & (np.abs(ax - 0.2) < 0.003), COSTURA)
pinta(~braco & (np.abs(y - 0.53) < 0.004), COSTURA); pinta(~braco & (np.abs(y - 0.41) < 0.004), COSTURA)
pinta(TIPO == 1, LUVA)
pinta(TIPO == 2, BOTA); pinta((TIPO == 2) & (y < 0.03), SOLA); pinta((TIPO == 2) & (np.abs(y - 0.07) < 0.004), COSTURA)
pinta(TIPO == 3, ESCURO)
ruido = Image.effect_noise((TAM, TAM), 14).filter(ImageFilter.GaussianBlur(1.2)).convert('L')
img *= 0.94 + 0.06 * np.asarray(ruido, np.float32)[..., None] / 255
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(saida, quality=88)
print('ok', saida)
