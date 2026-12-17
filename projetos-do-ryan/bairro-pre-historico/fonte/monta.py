#!/usr/bin/env python3
"""Junta tudo da pasta fonte/ num arquivo só (../index.html) que funciona sem internet.
Uso: python3 fonte/monta.py"""
import base64, json, os
aqui = os.path.dirname(os.path.abspath(__file__))
ler = lambda n: open(os.path.join(aqui, n), encoding='utf-8').read()
b64 = lambda n: base64.b64encode(open(os.path.join(aqui, n), 'rb').read()).decode()
s = ler('jogo.html')
for js in ['three.min.js', 'GLTFLoader.js']:
    tag = f'<script src="{js}"></script>'
    assert tag in s, tag
    s = s.replace(tag, '<script>\n' + ler(js) + '\n</script>')
capa = 'data:image/jpeg;base64,' + b64('capa.jpg')
s = s.replace('src="capa.jpg"', 'src="' + capa + '"').replace('href="capa.jpg"', 'href="' + capa + '"')
roupas = {n[:-4]: b64('roupas/' + n) for n in sorted(os.listdir(os.path.join(aqui, 'roupas'))) if n.endswith('.jpg')}
dados = ('<script>window.MODELO_B64="' + b64('personagem.glb') + '";\nwindow.ROUPAS=' + json.dumps(roupas)
         + ';\nwindow.CLIPES=' + ler('clipes.json') + ';</script>\n')
marca = "<script>\n'use strict';"
assert marca in s
s = s.replace(marca, dados + marca, 1)
destino = os.path.join(aqui, '..', 'index.html')
open(destino, 'w', encoding='utf-8').write(s)
print('ok', os.path.getsize(destino) // 1024, 'KB')
