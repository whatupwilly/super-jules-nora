"""Bundle Satisfying Slime for offline play with Python 3 and no dependencies."""
import base64
from pathlib import Path
import re
import sys

GAME = Path(__file__).resolve().parent
TYPES = {
    '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
}


def asset(match):
    path = GAME / match[1]
    data = base64.b64encode(path.read_bytes()).decode('ascii')
    return f'data:{TYPES[path.suffix]};base64,{data}'


def script(match):
    source = (GAME / match[1].split('?')[0]).read_text(encoding='utf-8')
    return '<script>\n' + source.replace('</script', r'<\/script') + '\n</script>'


def stylesheet(match):
    css = (GAME / match[1].split('?')[0]).read_text(encoding='utf-8')
    return '<style>\n' + css + '\n</style>'


def pack():
    html = (GAME / 'index.html').read_text(encoding='utf-8')
    html = html.replace('<body>', '<body data-standalone>', 1)
    html = re.sub(r'<link rel="preload"[^>]*>', '', html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', stylesheet, html)
    html = re.sub(r'<script src="([^"]+)"></script>', script, html)
    html = re.sub(r"""(?<=["'(])(?:\./)?((?:\.\./squishies/)?art/[\w./-]+\.(?:woff2|svg|webp|png|jpe?g))(?:\?[^"')]+)?""",
                  asset, html)
    notices = '\n'.join(
        (GAME / f'../squishies/art/LICENSE-{font}.txt').read_text(encoding='utf-8')
        for font in ('fredoka', 'nunito')
    )
    return html.replace('</head>', '<script type="text/plain" id="licenses">\n'
                        + notices + '\n</script>\n</head>', 1)


if __name__ == '__main__':
    output = Path(sys.argv[1] if len(sys.argv) > 1 else 'Satisfying Slime.html')
    output.write_text(pack(), encoding='utf-8')
    print(output.resolve(), output.stat().st_size, 'bytes')
