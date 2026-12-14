#!/usr/bin/env python3
"""Junta as partes do RD Gamer num arquivo HTML só (funciona sem internet).

Escreve:
  rd-gamer/RDGamer.html    (o sistema, para o pendrive)
  docs/RDGamer.html        (o mesmo arquivo, para baixar pelo site)
"""
import os, re, shutil

AQUI = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(AQUI)
RAIZ = os.path.dirname(os.path.dirname(PROJ))
ler = lambda n: open(os.path.join(AQUI, n), encoding='utf8').read()

js = '\n'.join(ler(n) for n in ['nucleo.js', 'arquivos.js', 'programas.js', 'programas2.js', 'arrastar.js', 'memoria.js', 'lixeira.js', 'procurar.js', 'navegador.js', 'extras.js', 'entrada.js', 'gamer.js', 'central.js', 'escudo.js', 'modelos.js', 'pad.js', 'nativo.js', 'inicio.js'])
# dentro de <script> não pode aparecer "</script" nem "<!--" (o navegador acharia que o script acabou)
js = js.replace('</script', '<\\/script').replace('<!--', '<\\!--')
assert '</script' not in js and '<!--' not in js
css = ler('estilo.css')
html = ler('base.html').replace('/*CSS*/', css).replace('/*JS*/', js)
saida = os.path.join(PROJ, 'RDGamer.html')
open(saida, 'w', encoding='utf8').write(html)
shutil.copy(saida, os.path.join(RAIZ, 'docs', 'RDGamer.html'))
print('RDGamer.html', len(html.encode('utf8')) // 1024, 'KB')
