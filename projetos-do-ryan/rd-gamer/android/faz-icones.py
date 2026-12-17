#!/usr/bin/env python3
"""Ícones do APK do RD Gamer: quadrado escuro com anel RGB (arco-íris) e as letras RD coloridas."""
import math, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
FONTE = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
CORES = [(255, 45, 85), (255, 159, 10), (255, 230, 0), (48, 209, 88), (10, 200, 255), (94, 92, 230), (191, 90, 242), (255, 45, 85)]

def arco(t):
    t = (t % 1) * (len(CORES) - 1); i = int(t); k = t - i; a, b = CORES[i], CORES[i + 1]
    return tuple(round(a[j] + (b[j] - a[j]) * k) for j in range(3))

def logo(n, fundo=True):
    G = n * 2  # desenha no dobro e diminui (fica liso)
    m = round(G * .06); lado = G - 2 * m; r = round(lado * .25); anel = max(4, round(lado * .055))
    roda = Image.new('RGB', (G, G)); px = roda.load(); c = G / 2
    for y in range(G):
        for x in range(G): px[x, y] = arco((math.atan2(y - c, x - c) / (2 * math.pi)) + .25)
    masc = Image.new('L', (G, G), 0); d = ImageDraw.Draw(masc)
    d.rounded_rectangle([m, m, G - m - 1, G - m - 1], r, fill=255)
    im = Image.new('RGBA', (G, G), (0, 0, 0, 0))
    brilho = Image.new('RGBA', (G, G), (0, 0, 0, 0)); brilho.paste(roda, (0, 0), masc)
    im = Image.alpha_composite(im, brilho.filter(ImageFilter.GaussianBlur(G * .03)))  # luz em volta
    im.paste(roda, (0, 0), masc)
    dentro = Image.new('L', (G, G), 0); ImageDraw.Draw(dentro).rounded_rectangle([m + anel, m + anel, G - m - anel - 1, G - m - anel - 1], r - anel, fill=255)
    escuro = Image.new('RGBA', (G, G), (10, 12, 19, 255))
    im.paste(escuro, (0, 0), dentro)
    # letras RD com degradê arco-íris
    f = ImageFont.truetype(FONTE, round(lado * .46)); t = Image.new('L', (G, G), 0); dt = ImageDraw.Draw(t)
    x0, y0, x1, y1 = dt.textbbox((0, 0), 'RD', font=f)
    dt.text(((G - (x1 - x0)) / 2 - x0, (G - (y1 - y0)) / 2 - y0), 'RD', font=f, fill=255)
    faixa = Image.new('RGB', (G, G)); fp = faixa.load()
    for x in range(G):
        cor = arco(x / G * .9)
        for y in range(G): fp[x, y] = cor
    im.paste(faixa, (0, 0), t)
    if fundo is False: pass
    return im.resize((n, n), Image.LANCZOS)

grande = logo(512)
grande.save(os.path.join(AQUI, 'icone-512.png'))
for pasta, t in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    os.makedirs(os.path.join(AQUI, 'res', 'mipmap-' + pasta), exist_ok=True)
    grande.resize((t, t), Image.LANCZOS).save(os.path.join(AQUI, 'res', 'mipmap-' + pasta, 'ic_launcher.png'))
os.makedirs(os.path.join(AQUI, 'res', 'drawable-nodpi'), exist_ok=True)
grande.resize((300, 300), Image.LANCZOS).save(os.path.join(AQUI, 'res', 'drawable-nodpi', 'logo_abertura.png'))
print('ícones prontos')
