# Gera o add-on "Abismo Azul" (Minecraft Bedrock 1.21+). Uso: python3 gerar.py  -> AbismoAzul.mcaddon
# Criaturas e equipamentos ORIGINAIS do jogo ABISMO AZUL do Ryan, agora dentro do Minecraft.
import json, os, shutil, zipfile
from PIL import Image, ImageDraw
U = dict(bp='843b966e-e30e-4a4f-82a1-c34095db5b28', bpd='ed6c256e-41ec-4479-9d81-445912b9fd25', bps='ff1dec0f-65f0-4745-a3df-e532bbd88eca',
         rp='b284425a-4ccd-47b1-8ce7-99b9ee6019ad', rpr='b4198ab3-ce48-4285-9ce7-d1e5d58579da')
V = [1, 0, 0]; MIN = [1, 21, 0]
def w(p, d):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if isinstance(d, (dict, list)): d = json.dumps(d, indent=2, ensure_ascii=False)
    open(p, 'w', encoding='utf-8').write(d)
shutil.rmtree('pacotes', ignore_errors=True); BP, RP = 'pacotes/AbismoAzul_BP', 'pacotes/AbismoAzul_RP'

# =====================================================================================
# TEXTURA ÚNICA (128x64): cada quadradinho 16x16 é uma cor. Os "lume" BRILHAM no escuro
# (material entity_emissive_alpha: pixel quase transparente = aceso).
# =====================================================================================
TILES = {}
im = Image.new('RGBA', (128, 64), (0, 0, 0, 0)); g = ImageDraw.Draw(im)
def tile(nome, i, cor, borda=None, desenho=None, brilha=False):
    x, y = (i % 8) * 16, (i // 8) * 16; TILES[nome] = (x, y)
    a = 40 if brilha else 255
    g.rectangle([x, y, x + 15, y + 15], fill=cor + (a,))
    if borda: g.rectangle([x, y, x + 15, y + 15], outline=borda + (a,))
    if desenho: desenho(x, y, a)
def pontos(cor, passo=5):
    return lambda x, y, a: [g.point((x + i, y + j), cor + (a,)) for i in range(2, 15, passo) for j in range(2, 15, passo)]
def listras(cor):
    return lambda x, y, a: [g.line([x, y + k, x + 15, y + k], cor + (a,)) for k in range(2, 16, 4)]
def escamas(cor):
    return lambda x, y, a: [g.arc([x + i - 3, y + j - 2, x + i + 3, y + j + 3], 0, 180, cor + (a,)) for i in range(0, 17, 5) for j in range(0, 17, 4)]
tile('branco', 0, (235, 240, 245), (190, 198, 208))
tile('preto', 1, (20, 22, 28))
tile('amarelo', 2, (255, 214, 70), (220, 170, 40), pontos((255, 250, 220), 6))
tile('laranja', 3, (255, 140, 40), (200, 90, 20))
tile('vermelho', 4, (200, 50, 55), (130, 25, 30), escamas((235, 90, 90)))
tile('dente', 5, (250, 250, 240), None, lambda x, y, a: [g.polygon([(x + k, y + 15), (x + k + 2, y), (x + k + 4, y + 15)], fill=(200, 200, 185, a)) for k in range(0, 16, 4)])
tile('azul', 6, (60, 120, 210), (40, 80, 160), pontos((150, 200, 255), 5))
tile('azul_escuro', 7, (25, 45, 95), (15, 25, 60))
tile('roxo', 8, (130, 70, 200), (90, 40, 150), listras((170, 120, 230)))
tile('rosa_lume', 9, (255, 120, 220), None, pontos((255, 220, 250), 4), brilha=True)
tile('ciano_lume', 10, (80, 255, 240), brilha=True)
tile('verde_lume', 11, (120, 255, 120), brilha=True)
tile('amarelo_lume', 12, (255, 240, 120), brilha=True)
tile('cinza_baleia', 13, (95, 115, 140), (70, 85, 105), pontos((120, 140, 165), 6))
tile('barriga', 14, (200, 210, 220), None, listras((170, 180, 195)))
tile('teal_escuro', 15, (20, 70, 75), (10, 40, 45), escamas((35, 105, 110)))
tile('vidro', 16, (150, 220, 255), (90, 170, 230), lambda x, y, a: g.line([x + 3, y + 3, x + 7, y + 3], (255, 255, 255, a)))
tile('laranja_sub', 17, (255, 120, 20), (190, 80, 10))
tile('metal', 18, (130, 138, 150), (80, 86, 96), lambda x, y, a: [g.point((x + 3, y + 3), (200, 205, 212, a)), g.point((x + 12, y + 12), (200, 205, 212, a))])
tile('olho', 19, (250, 250, 250), None, lambda x, y, a: g.rectangle([x + 5, y + 5, x + 10, y + 10], (10, 10, 10, a)))
tile('olho_lume', 20, (255, 50, 60), None, lambda x, y, a: g.rectangle([x + 6, y + 4, x + 9, y + 11], (255, 230, 120, a)), brilha=True)
tile('raia', 21, (50, 100, 190), (30, 60, 130), pontos((140, 230, 255), 4))
tile('osso', 22, (225, 215, 190), (170, 160, 135))
tile('pipoca', 23, (255, 225, 90), None, lambda x, y, a: [g.ellipse([x + i, y + j, x + i + 3, y + j + 3], (255, 255, 245, a)) for i, j in ((2, 2), (9, 4), (4, 10), (11, 11))])
tile('branco_liso', 24, (238, 242, 247))
tile('vidro_liso', 25, (150, 215, 245))
tile('laranja_liso', 26, (255, 125, 25))
tile('cinza_liso', 27, (120, 128, 140))
tile('torpedo_vermelho', 28, (220, 40, 45))
tile('fogo_lume', 29, (255, 170, 60), brilha=True)
tile('preto_liso', 30, (30, 32, 38))
x, y = 31 % 8 * 16, 31 // 8 * 16; TILES['vidro_transp'] = (x, y); g.rectangle([x, y, x + 15, y + 15], fill=(160, 225, 255, 110)); g.line([x + 3, y + 3, x + 8, y + 3], (255, 255, 255, 200))
os.makedirs(f'{RP}/textures/entity', exist_ok=True); im.save(f'{RP}/textures/entity/abismo.png')

def cubo(origem, tam, cor, **k):
    u = list(TILES[cor]); f = {"uv": u, "uv_size": [16, 16]}
    c = {"origin": origem, "size": tam, "uv": {lado: f for lado in ("north", "south", "east", "west", "up", "down")}}
    c.update(k); return c
def esp(c):  # espelha da esquerda para a direita
    o, s = c["origin"], c["size"]; return {**c, "origin": [-o[0] - s[0], o[1], o[2]]}
def par(c): return [c, esp(c)]
def elipsoide(cx, cy, cz, rx, ry, rz, cor, passo=2, faixa=None):
    # bola/ovo feito de fatias: cada fatia tem 3 retângulos em cruz -> parece redondo
    cubos = []; z = -rz
    while z < rz - 0.01:
        p = min(passo, rz - z); t = (z + p / 2) / rz; k = max(0.0, 1 - t * t) ** 0.5
        ax, ay = rx * k, ry * k
        for fw, fh in ((1.0, 0.42), (0.88, 0.76), (0.55, 1.0)):
            w2, h2 = ax * fw, ay * fh
            if w2 > 0.15 and h2 > 0.15: cubos.append(cubo([cx - w2, cy - h2, cz + z], [2 * w2, 2 * h2, p], cor))
        if faixa and abs(t) < 0.88: cubos.append(cubo([cx - ax - 0.15, cy - 1.2, cz + z], [2 * ax + 0.3, 2.4, p], faixa))
        z += p
    return cubos

# =====================================================================================
# MODELOS 3D (a frente do bicho fica no -Z)
# =====================================================================================
MODELOS = {}
MODELOS['peixe_pipoca'] = [
  {"name": "corpo", "pivot": [0, 3, 0], "cubes": [cubo([-3, 0, -3], [6, 6, 6], 'pipoca'), *par(cubo([-3.5, 3, -2.5], [1, 1.5, 1.5], 'olho')),
     cubo([-1, 1.5, -3.5], [2, 1, 1], 'laranja'), cubo([-0.5, 6, -1], [1, 2, 3], 'laranja'), *par(cubo([-4, 1.5, 0], [1, 2, 2], 'laranja'))]},
  {"name": "cauda", "parent": "corpo", "pivot": [0, 3, 3], "cubes": [cubo([-0.5, 1, 3], [1, 4, 3], 'laranja')]}]
MODELOS['peixe_lanterninha'] = [
  {"name": "corpo", "pivot": [0, 2, 0], "cubes": [cubo([-2, 0, -4], [4, 4, 8], 'azul_escuro'), cubo([-2.2, 1.5, -2], [4.4, 1, 5], 'ciano_lume'),
     *par(cubo([-2.3, 2.5, -3.5], [1, 1, 1], 'olho')), cubo([-0.5, 4, -4], [1, 3, 1], 'preto'), cubo([-0.5, 6.5, -6], [1, 1, 3], 'preto'), cubo([-1, 5.5, -7.5], [2, 2, 2], 'amarelo_lume')]},
  {"name": "cauda", "parent": "corpo", "pivot": [0, 2, 4], "cubes": [cubo([-0.5, 0, 4], [1, 4, 3], 'ciano_lume')]}]
MODELOS['mordisco'] = [
  {"name": "corpo", "pivot": [0, 3.5, 0], "cubes": [cubo([-4, 0, -6], [8, 7, 12], 'vermelho'), cubo([-0.5, 7, -4], [1, 3, 7], 'laranja'), *par(cubo([-5, 2, -1], [1, 3, 4], 'laranja'))]},
  {"name": "cabeca", "parent": "corpo", "pivot": [0, 3, -6], "cubes": [cubo([-4, 3, -10], [8, 4, 4], 'vermelho'), cubo([-3.5, 2, -10], [7, 1, 4], 'dente'), *par(cubo([-4.5, 5, -9], [1, 2, 2], 'olho'))]},
  {"name": "boca", "parent": "cabeca", "pivot": [0, 2, -6], "cubes": [cubo([-4, 0, -10], [8, 2, 4], 'vermelho'), cubo([-3.5, 2, -10], [7, 1, 4], 'dente')]},
  {"name": "cauda", "parent": "corpo", "pivot": [0, 3.5, 6], "cubes": [cubo([-0.5, 0, 6], [1, 7, 5], 'laranja')]}]
MODELOS['raia_vela'] = [
  {"name": "corpo", "pivot": [0, 1.5, 0], "cubes": [cubo([-6, 0, -8], [12, 3, 16], 'raia'), cubo([-0.5, 3, -4], [1, 10, 10], 'roxo'), *par(cubo([-4, 1.5, -8.5], [1, 1, 1], 'olho'))]},
  {"name": "asa_e", "parent": "corpo", "pivot": [-6, 1.5, 0], "cubes": [cubo([-18, 1, -6], [12, 1, 12], 'raia'), cubo([-14, 1.2, -2], [6, 1, 3], 'ciano_lume')]},
  {"name": "asa_d", "parent": "corpo", "pivot": [6, 1.5, 0], "cubes": [cubo([6, 1, -6], [12, 1, 12], 'raia'), cubo([8, 1.2, -2], [6, 1, 3], 'ciano_lume')]},
  {"name": "cauda", "parent": "corpo", "pivot": [0, 1.5, 8], "cubes": [cubo([-0.5, 1, 8], [1, 1, 16], 'azul_escuro')]}]
tent = lambda i, x, z: {"name": f"t{i}", "parent": "sino", "pivot": [x, 10, z], "cubes": [cubo([x - 0.5, 0, z - 0.5], [1, 10, 1], 'ciano_lume' if i % 2 else 'rosa_lume')]}
MODELOS['medusa_lume'] = [
  {"name": "sino", "pivot": [0, 12, 0], "cubes": [cubo([-5, 10, -5], [10, 7, 10], 'rosa_lume'), cubo([-3, 17, -3], [6, 2, 6], 'rosa_lume'), cubo([-6, 9, -6], [12, 1, 12], 'roxo')]},
  *[tent(i, x, z) for i, (x, z) in enumerate([(-3, -3), (3, -3), (-3, 3), (3, 3), (0, -4), (0, 4)])]]
MODELOS['baleia_gentil'] = [
  {"name": "corpo", "pivot": [0, 14, 0], "cubes": [cubo([-14, 0, -30], [28, 26, 60], 'cinza_baleia'), cubo([-12, -1, -28], [24, 2, 50], 'barriga'),
     cubo([-14.3, 16, -24], [28.6, 1, 44], 'ciano_lume'), cubo([-2, 26, -12], [4, 3, 10], 'cinza_baleia'), *par(cubo([-26, 6, -18], [12, 2, 10], 'cinza_baleia'))]},
  {"name": "cabeca", "parent": "corpo", "pivot": [0, 14, -30], "cubes": [cubo([-12, 2, -50], [24, 22, 20], 'cinza_baleia'), cubo([-12.3, 8, -50], [24.6, 1, 18], 'preto'),
     *par(cubo([-12.5, 14, -46], [1, 3, 3], 'olho')), cubo([-10, 1, -48], [20, 2, 16], 'barriga')]},
  {"name": "cauda", "parent": "corpo", "pivot": [0, 14, 30], "cubes": [cubo([-8, 8, 30], [16, 12, 20], 'cinza_baleia')]},
  {"name": "nadadeira", "parent": "cauda", "pivot": [0, 14, 50], "cubes": [cubo([-20, 13, 46], [40, 2, 12], 'cinza_baleia'), cubo([-18, 13.4, 50], [36, 1.4, 2], 'ciano_lume')]}]
seg = lambda i, z, w, h, comp, pai: {"name": f"seg{i}", "parent": pai, "pivot": [0, 12, z], "cubes": [
  cubo([-w / 2, 12 - h / 2, z], [w, h, comp], 'teal_escuro'), cubo([-w / 2 - 0.3, 11, z + 2], [w + 0.6, 1.5, comp - 4], 'ciano_lume'), cubo([-0.5, 12 + h / 2, z + 2], [1, 4, comp - 6], 'roxo')]}
MODELOS['serpente_lanterna'] = [
  {"name": "corpo", "pivot": [0, 12, -14]},
  {"name": "cabeca", "parent": "corpo", "pivot": [0, 12, -14], "cubes": [cubo([-9, 6, -38], [18, 14, 24], 'teal_escuro'), cubo([-7.5, 4.5, -37], [15, 1.5, 20], 'dente'),
     cubo([-9.3, 9, -32], [18.6, 1.5, 16], 'ciano_lume'), *par(cubo([-9.5, 15, -35], [1, 2, 3], 'olho_lume')), *par(cubo([-9.5, 11.5, -30], [1, 2, 2], 'olho_lume')),
     cubo([-1, 20, -34], [2, 4, 18], 'osso'), *par(cubo([-10, 17, -22], [2, 6, 2], 'osso'))]},
  {"name": "mandibula", "parent": "cabeca", "pivot": [0, 6, -16], "cubes": [cubo([-8, 1, -36], [16, 5, 20], 'teal_escuro'), cubo([-7.5, 6, -35], [15, 1.5, 18], 'dente')]},
  {"name": "lanterna", "parent": "cabeca", "pivot": [0, 20, -30], "cubes": [cubo([-0.5, 20, -30], [1, 10, 1], 'teal_escuro'), cubo([-0.5, 29, -37], [1, 1, 8], 'teal_escuro'), cubo([-2, 25, -41], [4, 4, 4], 'amarelo_lume')]},
  seg(1, -14, 16, 15, 20, 'corpo'), seg(2, 6, 14, 13, 20, 'seg1'), seg(3, 26, 12, 11, 20, 'seg2'), seg(4, 46, 10, 9, 18, 'seg3'), seg(5, 64, 8, 7, 16, 'seg4'),
  {"name": "cauda", "parent": "seg5", "pivot": [0, 12, 80], "cubes": [cubo([-3, 9.5, 80], [6, 5, 12], 'teal_escuro'), cubo([-0.5, 5, 86], [1, 14, 12], 'roxo'), cubo([-0.7, 11, 82], [1.4, 2, 14], 'amarelo_lume')]}]
helice = lambda nome, x: {"name": nome, "parent": "casco", "pivot": [x, 7, 16.5], "cubes": [cubo([x - 0.5, 2.5, 16], [1, 9, 1], 'laranja_liso'), cubo([x - 4.5, 6.5, 16], [9, 1, 1], 'laranja_liso'), cubo([x - 1, 6, 15.5], [2, 2, 1.5], 'preto_liso')]}
MODELOS['orca'] = [
  {"name": "casco", "pivot": [0, 10, 0], "cubes": [
     *elipsoide(0, 10, 2, 11, 9, 21, 'branco_liso', faixa='laranja_liso'),                 # casco em forma de ovo
     *elipsoide(0, 18.5, 6, 3.5, 1.6, 6, 'cinza_liso'),                                    # escotilha em cima
     *elipsoide(13, 7, 6, 3.2, 3.2, 9, 'cinza_liso'), *elipsoide(-13, 7, 6, 3.2, 3.2, 9, 'cinza_liso'),   # motores dos lados
     *par(cubo([-13.5, 6, 14.6], [2, 2, 0.6], 'fogo_lume')),                               # fogo azulado dos motores
     *par(cubo([-12, 6.6, 0], [2, 1, 4], 'cinza_liso')),                                   # braço que liga o motor
     *elipsoide(7, 2, -3, 1.6, 1.6, 8, 'cinza_liso', 1.5), *elipsoide(-7, 2, -3, 1.6, 1.6, 8, 'cinza_liso', 1.5),  # tubos de torpedo
     *par(cubo([-7.9, 1.1, -11.6], [1.8, 1.8, 1], 'torpedo_vermelho')),
     cubo([-0.6, 17, 14], [1.2, 7, 8], 'laranja_liso', pivot=[0, 17, 18], rotation=[-25, 0, 0]),    # barbatana de cima
     *par(cubo([-19, 9.4, 13], [7, 1.2, 6], 'laranja_liso', pivot=[-12, 10, 16], rotation=[0, -20, 0])),  # barbatanas dos lados
     *par(cubo([-7.5, 5, -19.6], [2.4, 2, 1], 'amarelo_lume')),                           # faróis
     cubo([-0.5, 19, 9], [1, 4, 1], 'preto_liso'), cubo([-1, 22.5, 8.5], [2, 1, 2], 'olho_lume')]},  # antena com luz
  {"name": "vidro", "parent": "casco", "pivot": [0, 12, -14], "cubes": elipsoide(0, 12, -13, 8.6, 8, 10, 'vidro_transp', 1.5)},
  helice('helice_e', -13), helice('helice_d', 13)]
MODELOS['torpedo'] = [
  {"name": "corpo", "pivot": [0, 2, 0], "cubes": [*elipsoide(0, 2, 0, 1.6, 1.6, 6, 'cinza_liso', 1), *elipsoide(0, 2, -4.6, 1.5, 1.5, 2, 'torpedo_vermelho', 1),
     cubo([-0.25, -0.5, 3], [0.5, 5, 2.5], 'laranja_liso'), cubo([-2.5, 1.75, 3], [5, 0.5, 2.5], 'laranja_liso'), cubo([-0.8, 1.2, 5.6], [1.6, 1.6, 1.2], 'fogo_lume')]}]
GEO = {'peixe_pipoca': (1, 1, 0.5), 'peixe_lanterninha': (1, 1, 0.5), 'mordisco': (1.5, 1, 0.5), 'raia_vela': (3, 2, 0.5), 'medusa_lume': (1.5, 2, 1),
       'baleia_gentil': (8, 4, 1.5), 'serpente_lanterna': (12, 5, 1.5), 'orca': (4, 3, 1), 'torpedo': (1, 1, 0.2)}
for nome, ossos in MODELOS.items():
    vb = GEO[nome]
    w(f'{RP}/models/entity/{nome}.geo.json', {"format_version": "1.12.0", "minecraft:geometry": [{"description": {"identifier": f"geometry.ryan_{nome}", "texture_width": 128, "texture_height": 64,
      "visible_bounds_width": vb[0], "visible_bounds_height": vb[1], "visible_bounds_offset": [0, vb[2], 0]}, "bones": ossos}]})

# animações (nadar = cauda balançando)
t = "query.anim_time"
ANIM = {
  "animation.ryan.peixe.nadar": {"cauda": {"rotation": [0, f"math.sin({t} * 900) * 30", 0]}, "corpo": {"rotation": [0, f"math.sin({t} * 900 + 90) * 6", 0]}},
  "animation.ryan.mordisco.nadar": {"cauda": {"rotation": [0, f"math.sin({t} * 1000) * 32", 0]}, "boca": {"rotation": [f"math.abs(math.sin({t} * 500)) * 25", 0, 0]}},
  "animation.ryan.raia.nadar": {"asa_e": {"rotation": [0, 0, f"math.sin({t} * 160) * 25"]}, "asa_d": {"rotation": [0, 0, f"-math.sin({t} * 160) * 25"]}, "cauda": {"rotation": [0, f"math.sin({t} * 200) * 12", 0]}},
  "animation.ryan.medusa.pulsar": {"sino": {"scale": [f"1 + math.sin({t} * 200) * 0.12", f"1 - math.sin({t} * 200) * 0.1", f"1 + math.sin({t} * 200) * 0.12"],
                                         "position": [0, f"math.sin({t} * 200) * 1.2", 0]},
                                   **{f"t{i}": {"rotation": [f"math.sin({t} * 200 + {i * 60}) * 18", 0, f"math.cos({t} * 200 + {i * 60}) * 10"]} for i in range(6)}},
  "animation.ryan.baleia.nadar": {"cauda": {"rotation": [f"math.sin({t} * 70) * 10", 0, 0]}, "nadadeira": {"rotation": [f"math.sin({t} * 70 - 40) * 16", 0, 0]},
                                  "corpo": {"position": [0, f"math.sin({t} * 70) * 1", 0]}, "cabeca": {"rotation": [f"math.sin({t} * 70 + 60) * 2", 0, 0]}},
  "animation.ryan.serpente.nadar": {**{f"seg{i}": {"rotation": [0, f"math.sin({t} * 180 - {i * 55}) * 14", 0]} for i in range(1, 6)},
                                    "cauda": {"rotation": [0, f"math.sin({t} * 180 - 330) * 22", 0]}, "cabeca": {"rotation": [0, f"math.sin({t} * 180 + 50) * 8", 0]},
                                    "lanterna": {"rotation": [f"math.sin({t} * 240) * 10", 0, 0]}, "mandibula": {"rotation": [f"math.abs(math.sin({t} * 90)) * 8", 0, 0]}},
  "animation.ryan.serpente.atacar": {"mandibula": {"rotation": [f"20 + math.abs(math.sin({t} * 400)) * 20", 0, 0]}},
  "animation.ryan.torpedo.girar": {"corpo": {"rotation": [0, 0, f"{t} * 720"]}},
  "animation.ryan.orca.helice": {"helice_e": {"rotation": [0, 0, f"{t} * 900"]}, "helice_d": {"rotation": [0, 0, f"-{t} * 900"]}},
}
w(f'{RP}/animations/abismo.animation.json', {"format_version": "1.8.0", "animations": {k: {"loop": True, "bones": v} for k, v in ANIM.items()}})

def cliente(nome, anims, roda, ovo, escala=None):
    d = {"identifier": f"ryan:{nome}", "materials": {"default": "entity_emissive_alpha", "vidro": "entity_alphablend"}, "textures": {"default": "textures/entity/abismo"},
         "geometry": {"default": f"geometry.ryan_{nome}"}, "animations": anims, "scripts": {"animate": roda}, "render_controllers": ["controller.render.default"],
         "spawn_egg": {"base_color": ovo[0], "overlay_color": ovo[1]} if ovo else {}}
    if escala: d["scripts"]["scale"] = escala
    if nome == 'orca': d["render_controllers"] = ["controller.render.ryan_orca"]
    if not ovo: del d["spawn_egg"]
    return {"format_version": "1.10.0", "minecraft:client_entity": {"description": d}}
CLIENTE = {
  'peixe_pipoca': ({"nadar": "animation.ryan.peixe.nadar"}, ["nadar"], ('#ffd646', '#ff8c28')),
  'peixe_lanterninha': ({"nadar": "animation.ryan.peixe.nadar"}, ["nadar"], ('#192d5f', '#50fff0')),
  'mordisco': ({"nadar": "animation.ryan.mordisco.nadar"}, ["nadar"], ('#c83237', '#fafaf0')),
  'raia_vela': ({"nadar": "animation.ryan.raia.nadar"}, ["nadar"], ('#3c78d2', '#8246c8')),
  'medusa_lume': ({"pulsar": "animation.ryan.medusa.pulsar"}, ["pulsar"], ('#ff78dc', '#50fff0')),
  'baleia_gentil': ({"nadar": "animation.ryan.baleia.nadar"}, ["nadar"], ('#5f738c', '#c8d2dc')),
  'serpente_lanterna': ({"nadar": "animation.ryan.serpente.nadar", "atacar": "animation.ryan.serpente.atacar"}, ["nadar", {"atacar": "query.has_target"}], ('#14464b', '#fff078')),
  'orca': ({"helice": "animation.ryan.orca.helice"}, [{"helice": "query.has_rider"}], ('#ebf0f5', '#ff7814')),
  'torpedo': ({"girar": "animation.ryan.torpedo.girar"}, ["girar"], None),
}
ESCALA = {'serpente_lanterna': "1.5"}
# a ORCA usa vidro transparente na bolha da frente (dá pra ver quem está dentro)
w(f'{RP}/render_controllers/orca.render_controllers.json', {"format_version": "1.8.0", "render_controllers": {"controller.render.ryan_orca": {
  "geometry": "Geometry.default", "textures": ["Texture.default"], "materials": [{"*": "Material.default"}, {"vidro": "Material.vidro"}]}}})
for nome, (an, ro, ovo) in CLIENTE.items():
    w(f'{RP}/entity/{nome}.entity.json', cliente(nome, an, ro, ovo, ESCALA.get(nome)))

# =====================================================================================
# COMPORTAMENTO DOS BICHOS
# =====================================================================================
def agua(vel, extra, saude, caixa, familia, loot=None, some=True):
    c = {
      "minecraft:type_family": {"family": familia}, "minecraft:nameable": {},
      "minecraft:health": {"value": saude, "max": saude}, "minecraft:collision_box": {"width": caixa[0], "height": caixa[1]},
      "minecraft:breathable": {"total_supply": 15, "suffocate_time": 0, "breathes_air": False, "breathes_water": True, "generates_bubbles": False},
      "minecraft:navigation.generic": {"is_amphibious": False, "can_path_over_water": False, "can_swim": True, "can_walk": False, "can_breach": False, "can_sink": False},
      "minecraft:movement.generic": {}, "minecraft:movement": {"value": vel}, "minecraft:underwater_movement": {"value": vel},
      "minecraft:jump.static": {}, "minecraft:physics": {}, "minecraft:pushable": {"is_pushable": True, "is_pushable_by_piston": True},
      "minecraft:behavior.swim_idle": {"priority": 6, "idle_time": 5.0, "success_rate": 0.1},
      "minecraft:behavior.random_swim": {"priority": 5, "speed_multiplier": 1.0, "xz_dist": 16, "y_dist": 5, "interval": 20},
      "minecraft:behavior.swim_wander": {"priority": 7, "interval": 0.0166, "look_ahead": 5.0, "speed_multiplier": 0.014, "wander_time": 5.0},
    }
    if loot: c["minecraft:loot"] = {"table": f"loot_tables/entities/{loot}.json"}
    if some: c["minecraft:despawn"] = {"despawn_from_distance": {"min_distance": 48, "max_distance": 96}}
    c.update(extra); return c
panico = {"minecraft:behavior.panic": {"priority": 1, "speed_multiplier": 1.4}}
def caca(dano, alcance, vel_ataque):
    return {"minecraft:attack": {"damage": dano}, "minecraft:follow_range": {"value": alcance, "max": alcance},
      "minecraft:behavior.hurt_by_target": {"priority": 1},
      "minecraft:behavior.nearest_attackable_target": {"priority": 2, "must_see": True, "reselect_targets": True, "within_radius": alcance,
        "entity_types": [{"filters": {"all_of": [{"test": "is_family", "subject": "other", "value": "player"}, {"test": "in_water", "subject": "other", "value": True}]}, "max_dist": alcance}]},
      "minecraft:behavior.melee_attack": {"priority": 3, "speed_multiplier": vel_ataque, "track_target": True}}
BICHOS = {
  'peixe_pipoca': agua(0.12, panico, 4, (0.45, 0.45), ["peixe_pipoca", "fish", "mob"], 'peixe_pipoca'),
  'peixe_lanterninha': agua(0.1, panico, 4, (0.4, 0.4), ["peixe_lanterninha", "fish", "mob"], 'peixe_lanterninha'),
  'mordisco': agua(0.14, caca(3, 16, 1.5), 10, (0.6, 0.6), ["mordisco", "monster", "mob"], 'mordisco'),
  'raia_vela': agua(0.09, panico, 20, (1.6, 0.4), ["raia_vela", "mob"], 'raia_vela'),
  'medusa_lume': agua(0.03, {}, 6, (0.8, 1.2), ["medusa_lume", "mob"], 'medusa_lume'),
  'baleia_gentil': agua(0.06, {"minecraft:knockback_resistance": {"value": 1}}, 120, (3, 2.5), ["baleia_gentil", "mob"], 'baleia_gentil', some=False),
  'serpente_lanterna': agua(0.13, {**caca(12, 32, 1.35), "minecraft:knockback_resistance": {"value": 1}, "minecraft:boss": {"should_darken_sky": False, "hud_range": 40, "name": "Serpente-lanterna"}},
                            200, (2.5, 2.5), ["serpente_lanterna", "monster", "mob"], 'serpente_lanterna', some=False),
}
for nome, comp in BICHOS.items():
    w(f'{BP}/entities/{nome}.json', {"format_version": "1.20.80", "minecraft:entity": {
      "description": {"identifier": f"ryan:{nome}", "is_spawnable": True, "is_summonable": True, "is_experimental": False}, "components": comp}})
nada = lambda causa: {"cause": causa, "deals_damage": False}
w(f'{BP}/entities/orca.json', {"format_version": "1.20.80", "minecraft:entity": {
  "description": {"identifier": "ryan:orca", "is_spawnable": True, "is_summonable": True, "is_experimental": False},
  "components": {
    "minecraft:type_family": {"family": ["orca", "submarino"]}, "minecraft:nameable": {}, "minecraft:persistent": {},
    "minecraft:health": {"value": 80, "max": 80}, "minecraft:collision_box": {"width": 2, "height": 1.6},
    "minecraft:physics": {"has_gravity": False, "has_collision": True}, "minecraft:pushable": {"is_pushable": False, "is_pushable_by_piston": False},
    "minecraft:knockback_resistance": {"value": 1}, "minecraft:movement": {"value": 0}, "minecraft:fire_immune": {},
    "minecraft:breathable": {"breathes_air": True, "breathes_water": True, "suffocate_time": 0, "total_supply": 15, "generates_bubbles": False},
    "minecraft:rideable": {"seat_count": 1, "family_types": ["player"], "interact_text": "Entrar na ORCA", "pull_in_entities": False,
                           "seats": {"position": [0, 0.25, -0.5], "lock_rider_rotation": 0}},
    "minecraft:damage_sensor": {"triggers": [nada("fall"), nada("drowning"), nada("suffocation"), nada("fly_into_wall"), nada("entity_explosion"), nada("block_explosion")]}}}})

w(f'{BP}/entities/torpedo.json', {"format_version": "1.20.80", "minecraft:entity": {
  "description": {"identifier": "ryan:torpedo", "is_spawnable": False, "is_summonable": True, "is_experimental": False},
  "components": {"minecraft:type_family": {"family": ["torpedo"]}, "minecraft:collision_box": {"width": 0.4, "height": 0.4}, "minecraft:health": {"value": 1, "max": 1},
    "minecraft:physics": {"has_gravity": False, "has_collision": True}, "minecraft:pushable": {"is_pushable": False, "is_pushable_by_piston": False},
    "minecraft:breathable": {"breathes_air": True, "breathes_water": True, "suffocate_time": 0, "total_supply": 15, "generates_bubbles": False},
    "minecraft:damage_sensor": {"triggers": [{"cause": "all", "deals_damage": False}]}}}})
# o que cada bicho solta
def loot(itens): return {"pools": [{"rolls": 1, "entries": [{"type": "item", "name": n, "weight": 1, "functions": [{"function": "set_count", "count": {"min": a, "max": b}}]}]} for n, a, b in itens]}
LOOT = {'peixe_pipoca': [("ryan:peixe_pipoca_assado", 1, 1)], 'peixe_lanterninha': [("minecraft:glowstone_dust", 1, 2)], 'mordisco': [("minecraft:cod", 1, 1), ("minecraft:bone", 0, 1)],
        'raia_vela': [("minecraft:leather", 1, 2)], 'medusa_lume': [("minecraft:slime_ball", 1, 2), ("minecraft:glowstone_dust", 0, 1)],
        'baleia_gentil': [("minecraft:prismarine_crystals", 2, 5)], 'serpente_lanterna': [("ryan:escama_lanterna", 3, 6), ("minecraft:heart_of_the_sea", 1, 1)]}
for nome, itens in LOOT.items(): w(f'{BP}/loot_tables/entities/{nome}.json', loot(itens))

# onde eles nascem sozinhos no mundo (oceanos)
def nasce(nome, peso, herd, limite, biomas, altura=None, pop="water_animal"):
    cond = {"minecraft:spawns_underwater": {}, "minecraft:distance_filter": {"min": 12, "max": 48}, "minecraft:weight": {"default": peso},
            "minecraft:density_limit": {"surface": limite}, "minecraft:herd": {"min_size": herd[0], "max_size": herd[1]},
            "minecraft:biome_filter": {"all_of": [{"test": "has_biome_tag", "value": b} for b in biomas]}}
    if altura: cond["minecraft:height_filter"] = {"min": altura[0], "max": altura[1]}
    return {"format_version": "1.8.0", "minecraft:spawn_rules": {"description": {"identifier": f"ryan:{nome}", "population_control": pop}, "conditions": [cond]}}
NASCE = {'peixe_pipoca': (25, (3, 6), 8, ["ocean"]), 'peixe_lanterninha': (12, (2, 5), 6, ["ocean", "deep"], (-30, 45)), 'mordisco': (14, (2, 4), 5, ["ocean"]),
         'raia_vela': (6, (1, 2), 2, ["ocean"]), 'medusa_lume': (10, (2, 4), 5, ["ocean"]), 'baleia_gentil': (2, (1, 1), 1, ["ocean", "deep"]),
         'serpente_lanterna': (1, (1, 1), 1, ["ocean", "deep"], (-30, 40))}
for nome, a in NASCE.items(): w(f'{BP}/spawn_rules/{nome}.json', nasce(nome, *a))

# =====================================================================================
# ITENS (as ações deles estão no script main.js)
# =====================================================================================
ITENS = {
  'tanque_ar': ("Tanque de Ar (respirar embaixo d'água)", 1), 'nadadeiras': ("Nadadeiras (nadar rápido)", 1), 'faca_mergulho': ("Faca de Mergulho", 1),
  'lanterna_mar': ("Lanterna do Mar (ver no escuro)", 1), 'sonar': ("Sonar (achar criaturas)", 1), 'manche': ("Manche da ORCA (liga o motor)", 1), 'lancador': ("Lança-torpedos da ORCA", 1), 'kit_orca': ("Kit da ORCA (submarino)", 1),
  'barra_nutritiva': ("Barra Nutritiva", 16), 'peixe_pipoca_assado': ("Peixe-pipoca Assado", 16), 'kit_socorro': ("Kit de Primeiros Socorros", 8),
  'escama_lanterna': ("Escama da Serpente-lanterna (troféu)", 64)}
for nome, (titulo, pilha) in ITENS.items():
    comp = {"minecraft:icon": {"texture": f"ryan_{nome}"}, "minecraft:display_name": {"value": titulo}, "minecraft:max_stack_size": pilha}
    if pilha == 1: comp["minecraft:hand_equipped"] = True
    w(f'{BP}/items/{nome}.json', {"format_version": "1.20.50", "minecraft:item": {"description": {"identifier": f"ryan:{nome}", "menu_category": {"category": "equipment"}}, "components": comp}})

# receitas na bancada (com itens normais do Minecraft)
def forma(nome, padrao, chave, qtd=1):
    return {"format_version": "1.12", "minecraft:recipe_shaped": {"description": {"identifier": f"ryan:receita_{nome}"}, "tags": ["crafting_table"],
      "pattern": padrao, "key": {k: {"item": v} for k, v in chave.items()}, "result": {"item": f"ryan:{nome}", "count": qtd}}}
RECEITAS = {
  'tanque_ar': forma('tanque_ar', [" C ", "IGI", " I "], {"C": "minecraft:copper_ingot", "I": "minecraft:iron_ingot", "G": "minecraft:glass_bottle"}),
  'nadadeiras': forma('nadadeiras', ["K K", "L L"], {"K": "minecraft:kelp", "L": "minecraft:leather"}),
  'faca_mergulho': forma('faca_mergulho', ["P", "I", "S"], {"P": "minecraft:prismarine_shard", "I": "minecraft:iron_ingot", "S": "minecraft:stick"}),
  'lanterna_mar': forma('lanterna_mar', [" G ", " C ", " C "], {"G": "minecraft:glowstone_dust", "C": "minecraft:copper_ingot"}),
  'sonar': forma('sonar', ["RCR", "CPC", "RCR"], {"R": "minecraft:redstone", "C": "minecraft:copper_ingot", "P": "minecraft:prismarine_crystals"}),
  'kit_orca': forma('kit_orca', ["GGG", "IRI", "CCC"], {"G": "minecraft:glass", "I": "minecraft:iron_block", "R": "minecraft:redstone_block", "C": "minecraft:copper_ingot"}),
  'barra_nutritiva': forma('barra_nutritiva', ["KSK"], {"K": "minecraft:dried_kelp", "S": "minecraft:sugar"}, 2),
  'kit_socorro': forma('kit_socorro', [" P ", "KMK", " P "], {"P": "minecraft:paper", "K": "minecraft:kelp", "M": "minecraft:glistering_melon_slice"}),
}
for nome, r in RECEITAS.items(): w(f'{BP}/recipes/{nome}.json', r)
w(f'{BP}/functions/abismo.mcfunction', "\n".join([f"give @s ryan:{n} 1" for n in ('tanque_ar', 'nadadeiras', 'faca_mergulho', 'lanterna_mar', 'sonar', 'kit_orca', 'manche', 'lancador')]
  + ["give @s ryan:barra_nutritiva 8", "give @s ryan:kit_socorro 3", "tellraw @s {\"rawtext\":[{\"text\":\"§bKit do ABISMO AZUL entregue! Use o Kit da ORCA dentro da água.\"}]}"]) + "\n")

# =====================================================================================
# SCRIPT: equipamentos, ORCA, sonar, ferroada da medusa e rugido da serpente
# =====================================================================================
w(f'{BP}/scripts/main.js', open('main.js', encoding='utf-8').read())
w(f'{BP}/manifest.json', {"format_version": 2, "header": {"name": "Abismo Azul (comportamento)", "description": "Criaturas do fundo do mar, submarino ORCA e equipamentos de mergulho! Ideia do Ryan.", "uuid": U['bp'], "version": V, "min_engine_version": MIN},
  "modules": [{"type": "data", "uuid": U['bpd'], "version": V}, {"type": "script", "language": "javascript", "uuid": U['bps'], "version": V, "entry": "scripts/main.js"}],
  "dependencies": [{"module_name": "@minecraft/server", "version": "1.11.0"}, {"uuid": U['rp'], "version": V}]})
w(f'{RP}/manifest.json', {"format_version": 2, "header": {"name": "Abismo Azul (aparência)", "description": "Modelos 3D e texturas do Abismo Azul.", "uuid": U['rp'], "version": V, "min_engine_version": MIN},
  "modules": [{"type": "resources", "uuid": U['rpr'], "version": V}]})

# ícones dos itens (16x16)
os.makedirs(f'{RP}/textures/items', exist_ok=True); atlas = {}
def icone(nome, desenho):
    ic = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); d = ImageDraw.Draw(ic); desenho(d); ic.save(f'{RP}/textures/items/{nome}.png'); atlas[f"ryan_{nome}"] = {"textures": f"textures/items/{nome}"}
icone('tanque_ar', lambda d: [d.rounded_rectangle([4, 3, 11, 15], 3, fill=(255, 200, 40), outline=(150, 100, 10)), d.rectangle([6, 0, 9, 3], (130, 138, 150)), d.line([5, 8, 10, 8], (60, 120, 210), 2)])
icone('nadadeiras', lambda d: [d.polygon([(1, 2), (6, 2), (7, 14), (0, 14)], fill=(255, 140, 40), outline=(150, 70, 10)), d.polygon([(9, 2), (14, 2), (15, 14), (8, 14)], fill=(255, 140, 40), outline=(150, 70, 10))])
icone('faca_mergulho', lambda d: [d.polygon([(10, 1), (13, 1), (7, 10), (5, 9)], fill=(200, 230, 240), outline=(90, 120, 140)), d.line([5, 10, 2, 14], (40, 40, 40), 3), d.line([4, 8, 8, 12], (255, 140, 40), 1)])
icone('lanterna_mar', lambda d: [d.rectangle([5, 6, 10, 15], (184, 115, 51), outline=(110, 60, 20)), d.ellipse([3, 1, 12, 8], (255, 240, 120), outline=(200, 160, 40))])
icone('sonar', lambda d: [d.ellipse([1, 1, 14, 14], (10, 40, 30), outline=(80, 255, 160)), d.ellipse([5, 5, 10, 10], outline=(80, 255, 160)), d.line([8, 8, 13, 3], (80, 255, 160)), d.point((4, 10), (255, 80, 80)), d.point((11, 11), (255, 230, 80))])
icone('kit_orca', lambda d: [d.rounded_rectangle([1, 4, 14, 13], 4, fill=(235, 240, 245), outline=(120, 120, 130)), d.rectangle([1, 8, 14, 9], (255, 120, 20)), d.ellipse([0, 5, 5, 11], (150, 220, 255)), d.rectangle([13, 3, 15, 14], (130, 138, 150))])
icone('manche', lambda d: [d.rectangle([3, 11, 12, 15], (60, 64, 74), outline=(25, 25, 30)), d.line([7, 11, 7, 4], (40, 40, 44), 2), d.ellipse([4, 1, 10, 6], (255, 120, 20), outline=(150, 70, 10))])
icone('lancador', lambda d: [d.rounded_rectangle([1, 6, 12, 10], 2, fill=(120, 128, 140), outline=(60, 64, 74)), d.polygon([(12, 5), (15, 8), (12, 11)], fill=(220, 40, 45)), d.rectangle([0, 7, 1, 9], (255, 170, 60)), d.line([3, 5, 3, 11], (255, 125, 25))])
icone('barra_nutritiva', lambda d: [d.rectangle([1, 5, 14, 10], (120, 170, 60), outline=(60, 100, 30)), d.line([3, 7, 12, 7], (200, 230, 120))])
icone('peixe_pipoca_assado', lambda d: [d.ellipse([2, 4, 11, 13], (200, 130, 40), outline=(120, 70, 20)), d.polygon([(11, 8), (15, 5), (15, 12)], fill=(170, 100, 30)), d.point((5, 7), (20, 20, 20))])
icone('kit_socorro', lambda d: [d.rectangle([1, 3, 14, 13], (240, 240, 240), outline=(150, 150, 150)), d.rectangle([6, 4, 9, 12], (220, 40, 50)), d.rectangle([3, 7, 12, 9], (220, 40, 50))])
icone('escama_lanterna', lambda d: [d.polygon([(8, 1), (14, 7), (8, 15), (2, 7)], fill=(20, 70, 75), outline=(80, 255, 240)), d.ellipse([6, 5, 10, 9], (255, 240, 120))])
w(f'{RP}/textures/item_texture.json', {"resource_pack_name": "abismo_azul", "texture_name": "atlas.items", "texture_data": atlas})

NOMES = {'peixe_pipoca': 'Peixe-pipoca', 'peixe_lanterninha': 'Peixe-lanterninha', 'mordisco': 'Mordisco', 'raia_vela': 'Raia-vela', 'medusa_lume': 'Medusa-lume',
         'baleia_gentil': 'Baleia-gentil', 'serpente_lanterna': 'Serpente-lanterna', 'orca': 'ORCA (submarino)', 'torpedo': 'Torpedo'}
lang = "".join(f"entity.ryan:{k}.name={v}\nitem.spawn_egg.entity.ryan:{k}.name=Gerar {v}\n" for k, v in NOMES.items()) + "pack.name=Abismo Azul\n"
w(f'{RP}/texts/pt_BR.lang', lang); w(f'{RP}/texts/en_US.lang', lang); w(f'{RP}/texts/languages.json', ["pt_BR", "en_US"])

# ícone do pacote: fundo do mar com a ORCA e a serpente brilhando
p = Image.new('RGB', (256, 256)); d = ImageDraw.Draw(p)
for y in range(256): d.line([0, y, 255, y], (10, max(10, 110 - y // 3), max(30, 190 - y // 2)))
for x in range(0, 256, 40): d.polygon([(x, 0), (x + 14, 0), (x + 70, 256), (x + 50, 256)], fill=(30, 110, 170))
d.rectangle([0, 230, 255, 255], (180, 160, 110))
for x, h, c in ((20, 40, (255, 120, 180)), (40, 25, (130, 70, 200)), (215, 35, (255, 140, 40)), (235, 20, (80, 255, 240))): d.rectangle([x, 230 - h, x + 8, 230], c)
pts = [(250, 120), (220, 140), (190, 125), (160, 150), (140, 175)]
for i, (x, y) in enumerate(pts): r = 22 - i * 3; d.ellipse([x - r, y - r, x + r, y + r], (20, 70, 75)); d.ellipse([x - r // 3, y - 3, x + r // 3, y + 3], (80, 255, 240))
d.ellipse([228, 110, 236, 118], (255, 60, 70)); d.ellipse([204, 88, 216, 100], (255, 240, 120))
d.rounded_rectangle([50, 70, 150, 120], 22, fill=(235, 240, 245), outline=(90, 100, 110), width=3); d.rectangle([52, 92, 148, 99], (255, 120, 20))
d.ellipse([40, 74, 76, 116], (150, 220, 255), outline=(60, 130, 190), width=3); d.rectangle([146, 85, 158, 105], (130, 138, 150))
d.polygon([(40, 95), (0, 80), (0, 110)], fill=(255, 250, 200))
for x, y in ((180, 40), (205, 60), (30, 170), (90, 190)): d.ellipse([x, y, x + 6, y + 6], outline=(200, 240, 255))
p.save(f'{BP}/pack_icon.png'); p.save(f'{RP}/pack_icon.png'); p.save('icone.png')

with zipfile.ZipFile('AbismoAzul.mcaddon', 'w', zipfile.ZIP_DEFLATED) as z:
    for raiz, _, arqs in os.walk('pacotes'):
        for a in arqs: c = os.path.join(raiz, a); z.write(c, os.path.relpath(c, 'pacotes'))
print('pronto: AbismoAzul.mcaddon')
