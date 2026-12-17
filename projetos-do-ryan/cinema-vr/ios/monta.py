# Junta o cinema num arquivo só (cinema.html) para o app do iPhone: index.html + three.min.js + maos-vr.js
import pathlib
aqui = pathlib.Path(__file__).resolve().parent
cine = aqui.parent
html = (cine / 'index.html').read_text(encoding='utf-8')
for nome in ('three.min.js', 'maos-vr.js'):
    tag = f'<script src="{nome}"></script>'
    assert html.count(tag) == 1, tag
    js = (cine / nome).read_text(encoding='utf-8').replace('</script', '<\\/script')
    html = html.replace(tag, '<script>\n' + js + '\n</script>')
html = html.replace('<link rel="manifest" href="manifest.json">\n', '')
(aqui / 'Recursos' / 'cinema.html').write_text(html, encoding='utf-8')
print('cinema.html pronto:', len(html) // 1024, 'KB')
