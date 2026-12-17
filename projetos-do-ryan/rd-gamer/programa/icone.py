#!/usr/bin/env python3
"""Desenha o ícone do Ryan OS (a Lua do logo num céu de estrelas) com PIL.

Uso: python3 icone.py <pasta de saída>
Escreve icone.png (512 px, para o Linux) e icone.ico (16 a 256 px, para o Windows).
"""
import os, random, sys
from PIL import Image, ImageDraw, ImageFilter

S = 1024  # desenha grande e diminui no fim (fica liso)
saida = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(saida, exist_ok=True)

# fundo: quadrado arredondado azul-escuro com degradê
fundo = Image.new('RGBA', (S, S))
px = fundo.load()
for y in range(S):
    for x in range(S):
        t = (x + y) / (2 * S)
        px[x, y] = (int(14 + 40 * t), int(20 + 30 * t), int(58 + 80 * t), 255)
mascara = Image.new('L', (S, S), 0)
ImageDraw.Draw(mascara).rounded_rectangle((0, 0, S - 1, S - 1), radius=220, fill=255)
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
img.paste(fundo, (0, 0), mascara)
d = ImageDraw.Draw(img)

# estrelinhas
random.seed(7)
for _ in range(70):
    x, y = random.randint(60, S - 60), random.randint(60, S - 60)
    if (x - 512) ** 2 + (y - 512) ** 2 < 400 ** 2:
        continue
    r = random.choice([3, 4, 5, 7])
    d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, random.randint(150, 255)))

# brilho em volta da Lua
brilho = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(brilho).ellipse((512 - 400, 512 - 400, 512 + 400, 512 + 400), fill=(170, 200, 255, 120))
brilho = brilho.filter(ImageFilter.GaussianBlur(60))
img = Image.alpha_composite(img, Image.composite(brilho, Image.new('RGBA', (S, S)), mascara))
d = ImageDraw.Draw(img)

# a Lua do logo (mesmas proporções do SVG: círculo de raio 19 num quadro de 48)
k = S / 48
lua = lambda cx, cy, r, cor: d.ellipse(((cx - r) * k, (cy - r) * k, (cx + r) * k, (cy + r) * k), fill=cor)
lua(24, 24, 15.5, (233, 238, 252, 255))
for cx, cy, r in [(18.5, 19.5, 3.7), (29.6, 28.6, 4.5), (28.7, 15.6, 2.1), (16.8, 29.6, 2.0), (23.5, 32.2, 1.4)]:
    lua(cx, cy, r, (195, 204, 227, 255))

img.resize((512, 512), Image.LANCZOS).save(os.path.join(saida, 'icone.png'))
img.resize((256, 256), Image.LANCZOS).save(os.path.join(saida, 'icone.ico'), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print('ícone pronto em', saida)
