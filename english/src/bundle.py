"""Build the single-file offline browser game."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parents[2]

def read(name):
    base = root / 'english' if name.startswith('src/') else root
    return (base / name).read_text(encoding='utf8')

scripts = ('track','view','room','courses','race','weapons','speed','garage','music','main')
game = '\n'.join(read(f'src/{name}.js') for name in scripts)
page = read('src/template.html')
for key, content in [('STYLE',read('src/style.css')),('THREE',read('vendor/three.min.js')),
                     ('MODELS',read('media/coupe.js')),('GAME',game)]:
    page = page.replace(f'/*{key}*/', content)

tracks = json.loads(read('english/tracks.json'))
assert [t['file'] for t in tracks] == ['Home.ogg','Garage.ogg','ToyRoom.ogg','SugarRun.ogg','Orbit9.ogg']
for track in tracks:
    raw = (root / 'media' / 'music' / track['file']).read_bytes()
    if not raw.startswith(b'OggS'):
        raise ValueError(track['file'])
    track['data'] = base64.b64encode(raw).decode('ascii')
page = page.replace('/*MUSIC*/',json.dumps(tracks,ensure_ascii=False,separators=(',',':')))
page = page.replace('<!doctype html>', '<!doctype html>\n<!-- '+read('vendor/LICENSE.txt')+' -->')
(root / 'dist').mkdir(exist_ok=True)
(root / 'dist' / 'index.html').write_text(page,encoding='utf8')