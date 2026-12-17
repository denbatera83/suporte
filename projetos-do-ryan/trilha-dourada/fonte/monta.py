#!/usr/bin/env python3
"""Junta tudo da pasta fonte/ num arquivo só (../index.html) que funciona sem internet.
Uso: python3 fonte/monta.py"""
import base64, os
aqui = os.path.dirname(os.path.abspath(__file__))
ler = lambda n: open(os.path.join(aqui, n), encoding='utf-8').read()
s = ler('jogo.html')
for js in ['three.min.js', 'GLTFLoader.js']:
    tag = f'<script src="{js}"></script>'
    assert tag in s, tag
    s = s.replace(tag, '<script>\n' + ler(js) + '\n</script>')
b64 = base64.b64encode(open(os.path.join(aqui, 'personagem.glb'), 'rb').read()).decode()
roupa = base64.b64encode(open(os.path.join(aqui, 'roupa.png'), 'rb').read()).decode()
dados = '<script>window.ROUPA_B64="' + roupa + '";window.MODELO_B64="' + b64 + '";\nwindow.CLIPES=' + ler('clipes.json') + ';</script>\n'
marca = "<script>\n'use strict';"
assert marca in s
s = s.replace(marca, dados + marca, 1)
destino = os.path.join(aqui, '..', 'index.html')
open(destino, 'w', encoding='utf-8').write(s)
print('ok', os.path.getsize(destino) // 1024, 'KB')
