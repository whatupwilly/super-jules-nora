"""Pack Soul City with its scripts, styles, sound effects, art and licenses.

Run with Python 3 and an optional destination HTML filename. No build dependencies.
"""
import base64
import json
from pathlib import Path
import re
import sys

GAME = Path(__file__).resolve().parent
TYPES = {'.wav': 'audio/wav', '.webp': 'image/webp', '.png': 'image/png',
         '.jpg': 'image/jpeg', '.woff2': 'font/woff2'}


def data_url(path):
    data = base64.b64encode(path.read_bytes()).decode('ascii')
    return f'data:{TYPES[path.suffix]};base64,{data}'


def script(match):
    path = match[1].split('?')[0]
    if path == '../players.js':
        return ''
    code = (GAME / path).read_text(encoding='utf-8').replace('</script', r'<\/script')
    return '<script>\n' + code + '\n</script>'


def stylesheet(match):
    css = (GAME / match[1].split('?')[0]).read_text(encoding='utf-8')
    # Keep one copy of the cover art across the landscape and portrait rules.
    css = css.replace('url(art/cover.jpg)', 'var(--cover-art)')
    return '<style>\n:root{--cover-art:url(art/cover.jpg)}\n' + css + '\n</style>'


def pack():
    html = (GAME / 'index.html').read_text(encoding='utf-8')
    html = html.replace('<body>', '<body data-standalone>')
    html = re.sub(r'<link rel="(?:preload|icon)"[^>]+>', '', html)
    html = re.sub(r'<a\b[^>]*href="\.\./index\.html"[^>]*>.*?</a>', '', html, flags=re.S)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', stylesheet, html)
    html = re.sub(r'<script src="([^"]+)"></script>', script, html)
    html = re.sub(r'(?:\.\./squishies/)?art/[\w-]+\.(?:png|jpg|webp|woff2)',
                  lambda m: data_url(GAME / m[0]), html)

    notices = '\n'.join((GAME / name).read_text(encoding='utf-8') for name in [
        '../moon-song/vendor/LICENSE-three.txt', '../squishies/art/LICENSE-nunito.txt'])
    effects = {p.stem: data_url(p) for p in sorted((GAME / 'sound').glob('*.wav'))}
    extra = ('<style>.titleTools{justify-content:flex-end}</style>\n'
             '<script type="text/plain" id="licenses">\n' + notices + '</script>\n'
             '<script>window.embeddedTea=' + json.dumps(effects) + ';</script>\n')
    return html.replace('</head>', extra + '</head>', 1)


if __name__ == '__main__':
    document = pack()
    result = Path(sys.argv[1] if len(sys.argv) > 1 else 'Tea Dragon Soul City.html')
    result.write_text(document, encoding='utf-8')
    print(result.resolve(), result.stat().st_size, 'bytes')
