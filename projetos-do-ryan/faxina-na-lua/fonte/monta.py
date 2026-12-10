#!/usr/bin/env python3
"""Junta tudo da pasta fonte/ num arquivo só que funciona sem internet:
../FaxinaNaLua.html (completo) e ../index.html (o mesmo, sem o cabeçalho).
Uso: python3 fonte/monta.py   (a textura do traje sai de: python3 -I fonte/traje.py fonte/personagem.glb fonte/traje.jpg)"""
import base64, os
aqui = os.path.dirname(os.path.abspath(__file__))
ler = lambda n: open(os.path.join(aqui, n), encoding='utf-8').read()
b64 = lambda n: base64.b64encode(open(os.path.join(aqui, n), 'rb').read()).decode()
s = ler('jogo.html')
for js in ['three.min.js', 'GLTFLoader.js']:
    tag = f'<script src="{js}"></script>'
    assert tag in s, tag
    s = s.replace(tag, '<script>\n' + ler(js) + '\n</script>')
dados = ('<script>window.MODELO_B64="' + b64('personagem.glb') + '";\nwindow.TRAJE_B64="' + b64('traje.jpg')
         + '";\nwindow.CLIPES=' + ler('clipes.json') + ';</script>\n')
marca = "<script>\n(() => {\n'use strict';"
assert marca in s
s = s.replace(marca, dados + marca, 1)
if os.path.exists(os.path.join(aqui, 'capa.jpg')):
    s = s.replace('src="capa.jpg"', 'src="data:image/jpeg;base64,' + b64('capa.jpg') + '"', 1)
cab = ('<!doctype html>\n<html lang="pt-BR">\n<meta charset="utf-8">\n'
       '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n')
open(os.path.join(aqui, '..', 'index.html'), 'w', encoding='utf-8').write(s)
open(os.path.join(aqui, '..', 'FaxinaNaLua.html'), 'w', encoding='utf-8').write(cab + s)
print('ok', len(cab + s) // 1024, 'KB')
