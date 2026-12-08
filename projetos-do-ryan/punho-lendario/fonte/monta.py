#!/usr/bin/env python3
"""Monta o Punho Lendário 3D: jogo.html + three.js + GLTFLoader + modelos (base64) + lutadores3d.js -> ../index.html"""
import base64, os
AQUI = os.path.dirname(os.path.abspath(__file__))
ler = lambda n: open(os.path.join(AQUI, n), encoding='utf8').read()
s = ler('jogo.html')
mods = {n[:-4]: base64.b64encode(open(os.path.join(AQUI, 'modelos', n), 'rb').read()).decode() for n in sorted(os.listdir(os.path.join(AQUI, 'modelos'))) if n.endswith('.glb')}
seg = lambda t: t.replace('</script', '<\\/script')
bloco = ('<script>' + seg(ler('three.min.js')) + '</script>\n<script>' + seg(ler('GLTFLoader.js')) + '</script>\n<script>window.PL_MODELOS = {'
         + ','.join(f'{k}:"{v}"' for k, v in mods.items()) + '};\nwindow.PL_CENARIOS = [' + ','.join('"data:image/jpeg;base64,' + base64.b64encode(open(os.path.join(AQUI, 'cenarios', f'{i}.jpg'), 'rb').read()).decode() + '"' for i in range(6)) + '];</script>\n<script>' + seg(ler('ambientes.js')) + '</script>\n<script>' + seg(ler('lutadores3d.js')) + '</script>\n<script>' + seg(ler('visuais.js')) + '</script>\n<script>' + seg(ler('dragao3d.js')) + '</script>\n<script>' + seg(ler('gosma3d.js')) + '</script>\n')
marca = "<script>\n'use strict';\n// =================== PUNHO LENDÁRIO"
assert s.count(marca) == 1
s = s.replace(marca, bloco + marca)
open(os.path.join(AQUI, '..', 'index.html'), 'w', encoding='utf8').write(s)
print('ok', len(s) // 1024, 'KB')
