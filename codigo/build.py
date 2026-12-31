# Junta o código em dois arquivos:
#   index.html  - versão da internet (baixa o three.js sozinha)
#   JOGAR.html  - versão para abrir com dois cliques, sem internet
# Antes da primeira vez: npm install three@0.180.0 esbuild
# O modelo de Pads fica em modelo/maga/ (geometria com esqueleto, corrida e texturas).
import glob, os, re, subprocess
import base64, json
from compacta import pacote
def bin_(nome, arq): # modelo compactado sem perda
    z, S = pacote(nome, 'modelo/' + arq); return {'z': base64.b64encode(z).decode(), 's': S}
b64 = lambda f: base64.b64encode(open('modelo/' + f, 'rb').read()).decode()
dados = 'const PADS_DATA=' + json.dumps({'info': json.load(open('modelo/maga/pads.json')), 'bin': bin_('pads', 'maga/pads'), 'tex': {os.path.basename(f)[:-5]: b64('maga/' + os.path.basename(f)) for f in sorted(glob.glob('modelo/maga/*.webp'))}}, separators=(',', ':')) + ';'
s = '\n'.join(open(f, encoding='utf8').read() for f in sorted(glob.glob('src/*.js')))
s = s.replace('/*PADS_DATA*/', dados)
anim = 'const ANIMAIS_DATA=' + json.dumps({'info': json.load(open('modelo/animais/animais.json')), 'bin': bin_('animais', 'animais/animais'), 'cor': b64('animais/lobo-cor.webp'), 'normal': b64('animais/lobo-normal.webp')}, separators=(',', ':')) + ';'
s = s.replace('/*ANIMAIS_DATA*/', anim).replace('/*ARVORES_DATA*/', 'const ARVORES_DATA=' + json.dumps({'info': {**json.load(open('modelo/arvores/magicas.json')), **{n: json.load(open(f'modelo/arvores/{n}.json')) for n in ('lanterna', 'azul')}}, 'tex': {n: {'bin': bin_(n, 'arvores/' + n), 'img': b64(f'arvores/{n}.webp')} for n in ('lanterna', 'azul')}, 'bin': bin_('magicas', 'arvores/magicas'), 'img': b64('arvores/arvores.webp')}, separators=(',', ':')) + ';')
s = s.replace('/*BALEIA_DATA*/', 'const BALEIA_DATA=' + json.dumps({'info': json.load(open('modelo/baleia/baleia.json')), 'bin': bin_('baleia', 'baleia/baleia'), 'cor': b64('baleia/cor.webp'), 'luz': b64('baleia/luz.webp')}, separators=(',', ':')) + ';')
assert '</script' not in s
t = open('template.html', encoding='utf8').read()
# arte da abertura e as duas fontes vão dentro do arquivo, para o menu ser igual sem internet
fonte = lambda n, f, w: "@font-face{font-family:'%s';font-weight:%s;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2')}" % (n, w, b64('menu/' + f))
t = t.replace('/*FONTES*/', fonte('Alegreya', 'alegreya-latin-400-normal.woff2', '400') + fonte('Alegreya', 'alegreya-latin-700-normal.woff2', '600 700') + fonte('Grenze Gotisch', 'grenze-gotisch-latin-600-normal.woff2', '400 600')).replace('ARTE_DATA', 'data:image/webp;base64,' + b64('menu/arte.webp'))
open('index.html', 'w', encoding='utf8').write(t.replace('/*SRC*/', s))
open('tudo.mjs', 'w', encoding='utf8').write(s)
subprocess.run(['node_modules/.bin/esbuild', 'tudo.mjs', '--bundle', '--format=iife', '--minify', '--charset=utf8', '--alias:three/addons=three/examples/jsm', '--outfile=tudo.js', '--log-level=warning'], check=True)
b = open('tudo.js', encoding='utf8').read().replace('</script', '<\\/script')
o = re.sub(r'<script type="importmap">.*?</script>', '', t).replace('/*SRC*/', b)
open('JOGAR.html', 'w', encoding='utf8').write(o)
