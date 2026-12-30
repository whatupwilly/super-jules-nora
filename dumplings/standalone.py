"""Pack Nora's game and all its shared arcade resources into a portable HTML file."""
import base64
from pathlib import Path
import re
import sys

GAME = Path(__file__).resolve().parent


def inline_script(match):
    js = (GAME / match[1].split('?')[0]).read_text(encoding='utf-8')
    return '<script>\n' + js.replace('</script', r'<\/script') + '\n</script>'


def asset(match):
    path = GAME / match[1]
    mime = {'.webp': 'image/webp', '.woff2': 'font/woff2'}[path.suffix]
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def pack():
    html = (GAME / 'index.html').read_text(encoding='utf-8')
    html = html.replace('<body>', '<body data-standalone>', 1)
    html = re.sub(r'<link rel="preload"[^>]*>', '', html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">',
                  lambda m: '<style>\n' + (GAME / m[1].split('?')[0]).read_text(encoding='utf-8') + '\n</style>', html)
    html = re.sub(r'<script src="([^"]+)"></script>', inline_script, html)
    html = re.sub(r"""(?<=["'(])((?:\.\./squishies/)?art/[\w-]+\.(?:webp|woff2))""", asset, html)
    licenses = ['moon-song/vendor/LICENSE-three.txt', 'squishies/art/LICENSE-fredoka.txt',
                'squishies/art/LICENSE-nunito.txt']
    notices = '\n'.join((GAME.parent / name).read_text(encoding='utf-8') for name in licenses)
    return html.replace('</head>', '<script type="text/plain" id="notices">\n'
                        + notices + '\n</script>\n</head>', 1)


if __name__ == '__main__':
    output = Path(sys.argv[1] if len(sys.argv) > 1 else 'Squishy Dumpling Surprise.html')
    output.write_text(pack(), encoding='utf-8')
    print(output.resolve(), output.stat().st_size, 'bytes')
