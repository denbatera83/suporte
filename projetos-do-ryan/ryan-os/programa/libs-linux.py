#!/usr/bin/env python3
"""Baixa do Debian 12 (bookworm, a base do BookwormPup64) as bibliotecas que
podem faltar no Puppy para o programa Ryan OS abrir, e guarda em <saída>/libs.

O abrir-ryanos.sh só usa as que REALMENTE faltarem no computador.
Uso: python3 libs-linux.py <pasta linux do programa> <pasta de cache>
"""
import lzma, os, shutil, subprocess, sys, tempfile, urllib.request

PACOTES = '''libnss3 libnspr4 libcups2 libavahi-client3 libavahi-common3 libgnutls30
libgssapi-krb5-2 libkrb5-3 libk5crypto3 libkrb5support0 libkeyutils1 libcom-err2
libp11-kit0 libidn2-0 libunistring2 libtasn1-6 libnettle8 libhogweed6 libgmp10
libgbm1 libdrm2 libwayland-server0 libxkbcommon0 libatk-bridge2.0-0 libatspi2.0-0
libatk1.0-0 libasound2 libxcomposite1 libxdamage1 libxrandr2 libxfixes3 libudev1
libexpat1 libxcb-randr0'''.split()
INDICES = [
    'http://deb.debian.org/debian/dists/bookworm/main/binary-amd64/Packages.xz',
    'http://deb.debian.org/debian/dists/bookworm-updates/main/binary-amd64/Packages.xz',
    'http://security.debian.org/debian-security/dists/bookworm-security/main/binary-amd64/Packages.xz',
]
BASE = {'http://deb.debian.org/debian/dists/bookworm/': 'http://deb.debian.org/debian/',
        'http://deb.debian.org/debian/dists/bookworm-updates/': 'http://deb.debian.org/debian/',
        'http://security.debian.org/debian-security/dists/bookworm-security/': 'http://security.debian.org/debian-security/'}

destino, cache = sys.argv[1], sys.argv[2]
os.makedirs(cache, exist_ok=True)


def versao_maior(a, b):
    return subprocess.run(['dpkg', '--compare-versions', a, 'gt', b]).returncode == 0


pacotes = {}
for url in INDICES:
    base = next(v for k, v in BASE.items() if url.startswith(k))
    try:
        texto = lzma.decompress(urllib.request.urlopen(url, timeout=60).read()).decode('utf8', 'replace')
    except Exception as e:
        print('não deu para ler', url, e)
        continue
    for bloco in texto.split('\n\n'):
        c = {}
        for linha in bloco.split('\n'):
            if ':' in linha and not linha.startswith(' '):
                k, v = linha.split(':', 1)
                c[k] = v.strip()
        n = c.get('Package')
        if n in PACOTES and (n not in pacotes or versao_maior(c['Version'], pacotes[n]['Version'])):
            c['url'] = base + c['Filename']
            pacotes[n] = c

faltam = [p for p in PACOTES if p not in pacotes]
assert not faltam, f'pacotes não encontrados: {faltam}'

libs = os.path.join(destino, 'libs')
shutil.rmtree(libs, ignore_errors=True)
os.makedirs(libs)
for n in PACOTES:
    c = pacotes[n]
    deb = os.path.join(cache, os.path.basename(c['Filename']))
    if not os.path.exists(deb):
        urllib.request.urlretrieve(c['url'], deb)
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['dpkg-deb', '-x', deb, tmp], check=True)
        for raiz, _, arqs in os.walk(tmp):
            if '/x86_64-linux-gnu' not in raiz:
                continue
            sub = 'nss' if raiz.endswith('/nss') else ''
            for a in arqs:
                p = os.path.join(raiz, a)
                if os.path.islink(p) or '.so' not in a:
                    continue
                so = subprocess.run(['readelf', '-d', p], capture_output=True, text=True).stdout
                nome = next((l.split('[')[1].split(']')[0] for l in so.split('\n') if '(SONAME)' in l), a)
                os.makedirs(os.path.join(libs, sub), exist_ok=True)
                shutil.copyfile(p, os.path.join(libs, sub, nome))
    print(f'{n} {c["Version"]}')
total = sum(os.path.getsize(os.path.join(r, a)) for r, _, aa in os.walk(libs) for a in aa)
print(f'libs: {total // 1024} KB')
