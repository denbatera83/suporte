#!/usr/bin/env python3
"""Coloca o controle de videogame (rs-pad.js + botões de cada jogo) nos jogos que só tinham teclado e mouse.

Escreve:
  docs/<Jogo>.html                       = jogo original + controle
  ryan-station/jogos/<Jogo>.html         = jogo original + controle + menu do console (SELECT + START)
Rodar de novo é seguro: sempre parte do arquivo original do projeto."""
import os, re

AQUI = os.path.dirname(os.path.abspath(__file__))
STATION = os.path.dirname(AQUI)
PROJ = os.path.dirname(STATION)
RAIZ = os.path.dirname(PROJ)

FONTES = {
    'BairroPreHistorico': 'bairro-pre-historico/index.html',
    'TrilhaDourada': 'trilha-dourada/index.html',
    'SelvaViva': 'selva-viva/SelvaViva.html',
    'FaxinaNaLua': 'faxina-na-lua/FaxinaNaLua.html',
    'OAlerta': 'o-alerta/OAlerta.html',
    'OperacaoAreia': 'operacao-areia/OperacaoAreia.html',
    'SalasSemFim': 'salas-sem-fim/SalasSemFim.html',
    'CacaPalavrasBiblico': 'caca-palavras-biblico/CacaPalavrasBiblico.html',
    'MundoVoxel': 'mundo-voxel/index.html',
    'RyanDino': 'ryan-dino/index.html',
    'NeveNegra': 'neve-negra/NeveNegra.html',
}
# o console usa o Neve Negra antigo, que já tem controle próprio; o novo (com este controle) vai só para a versão HTML
SO_HTML = {'NeveNegra'}

ler = lambda p: open(p, encoding='utf8').read()
pad = ler(os.path.join(AQUI, 'rs-pad.js'))
ajuda = ler(os.path.join(AQUI, 'jogos', '_ajuda.js'))
menu = ler(os.path.join(AQUI, 'rs-menu.html'))
three = ler(os.path.join(PROJ, 'trilha-dourada', 'fonte', 'three.min.js'))

for jogo, fonte in FONTES.items():
    s = ler(os.path.join(PROJ, fonte))
    if jogo == 'RyanDino':  # biblioteca 3D dentro do arquivo (funciona sem internet)
        tag = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
        assert tag in s
        s = s.replace(tag, '<script>' + three.replace('</script', '<\\/script') + '</script>')
    cfg = ler(os.path.join(AQUI, 'jogos', jogo + '.js'))
    bloco = '\n<!--RS-PAD-->\n<script>\n' + ajuda + cfg + '</script>\n<script>\n' + pad.replace('</script', '<\\/script') + '</script>\n<!--/RS-PAD-->\n'
    if not s.endswith('\n'):
        s += '\n'
    com = s.rstrip('\n') + bloco
    open(os.path.join(RAIZ, 'docs', jogo + '.html'), 'w', encoding='utf8').write(com)
    if jogo not in SO_HTML:
        open(os.path.join(STATION, 'jogos', jogo + '.html'), 'w', encoding='utf8').write(com + menu + '\n')
    print(jogo, len(com) // 1024, 'KB')
