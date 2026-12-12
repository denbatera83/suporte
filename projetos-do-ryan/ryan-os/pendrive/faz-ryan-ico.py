#!/usr/bin/env python3
"""Faz o ryan.ico (figura do pendrive no Windows) com o logo RD do Ryan OS e o autorun.inf
que SÓ troca a figura e o nome do pendrive (não abre nenhum programa).
Uso: python3 faz-ryan-ico.py [pasta de saída]   (padrão: esta pasta)"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SAIDA = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
G = 1024  # desenha grande e diminui depois (fica liso em todos os tamanhos)
FONTE = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def degrade(n):
    # 135°: laranja -> rosa -> roxo (as mesmas cores da tela de entrada)
    cores = [(0, (0xff, 0xb2, 0x3d)), (.48, (0xff, 0x5a, 0x7a)), (1, (0x7c, 0x5c, 0xff))]
    im = Image.new('RGB', (n, n)); px = im.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * (n - 1))
            for (a, ca), (b, cb) in zip(cores, cores[1:]):
                if t <= b:
                    k = (t - a) / (b - a); px[x, y] = tuple(round(ca[i] + (cb[i] - ca[i]) * k) for i in range(3)); break
    return im

def logo(n):
    m = round(n * .04); lado = n - 2 * m; r = round(lado * .25)
    fundo = degrade(lado).convert('RGBA')
    # sombra de baixo (dá volume) e brilho de cima
    sombra = Image.new('RGBA', (lado, lado), (0, 0, 0, 0)); ImageDraw.Draw(sombra).rectangle([0, lado * .9, lado, lado], fill=(0, 0, 0, 40))
    brilho = Image.new('RGBA', (lado, lado), (0, 0, 0, 0)); ImageDraw.Draw(brilho).ellipse([-lado * .3, -lado * .75, lado * 1.3, lado * .42], fill=(255, 255, 255, 46))
    fundo = Image.alpha_composite(Image.alpha_composite(fundo, sombra), brilho)
    mascara = Image.new('L', (lado, lado), 0); ImageDraw.Draw(mascara).rounded_rectangle([0, 0, lado - 1, lado - 1], r, fill=255)
    im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); im.paste(fundo, (m, m), mascara)
    # letras RD brancas com sombrinha
    f = ImageFont.truetype(FONTE, round(lado * .5)); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = d.textbbox((0, 0), 'RD', font=f)
    px, py = (n - (x1 - x0)) / 2 - x0, (n - (y1 - y0)) / 2 - y0
    s = Image.new('RGBA', (n, n), (0, 0, 0, 0)); ImageDraw.Draw(s).text((px, py + n * .02), 'RD', font=f, fill=(60, 0, 40, 110))
    im = Image.alpha_composite(im, s.filter(ImageFilter.GaussianBlur(n * .012)))
    ImageDraw.Draw(im).text((px, py), 'RD', font=f, fill='white')
    return im

grande = logo(G)
tamanhos = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]
grande.resize((256, 256), Image.LANCZOS).save(os.path.join(SAIDA, 'ryan.ico'), sizes=[(t, t) for t in tamanhos])
with open(os.path.join(SAIDA, 'autorun.inf'), 'w', newline='\r\n') as a:
    a.write('[autorun]\nicon=ryan.ico\nlabel=Pendrive do Ryan\n')
print('ryan.ico e autorun.inf em', SAIDA)
