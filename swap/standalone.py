"""Bundle Squishy Swap for offline play using only Python's standard library."""
import base64
import json
import re
import sys
from pathlib import Path

GAME = Path(__file__).resolve().parent
FONTS = GAME.parent / 'squishies' / 'art'


def encoded(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def artwork():
    # Store each picture once. Repeated board renders only copy short blob URLs.
    files = {p.stem: encoded(p) for p in sorted((GAME / 'art').glob('*.webp'))}
    if not files:
        raise FileNotFoundError('No WebP artwork in swap/art')
    return 'const swapImages = ' + json.dumps(files) + r""";
for (const [name, data] of Object.entries(swapImages)) {
  const raw = atob(data), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) bytes[i] = raw.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], {type:'image/webp'}));
  swapImages[name] = url;
  document.documentElement.style.setProperty('--swap-' + name, 'url(' + url + ')');
}
for (const img of document.querySelectorAll('[data-swap-src]')) {
  img.src = swapImages[img.dataset.swapSrc];
}
"""


def inline_script(match):
    path = GAME / match[1].split('?')[0]
    code = path.read_text(encoding='utf-8')
    setup = ''
    if path.name == 'game.js':
        code, count = re.subn(
            r"""function\s+art\s*\(\s*id\s*\)\s*\{\s*return\s*['"]art/['"]\s*\+\s*id\s*\+\s*['"]\.webp['"]\s*;?\s*\}""",
            'function art(id) { return swapImages[id]; }', code)
        if count != 1:
            raise ValueError('Expected one art(id) helper in game.js')
        setup = '<script>\n' + artwork() + '</script>\n'
    return setup + '<script>\n' + code.replace('</script', r'<\/script') + '\n</script>'


def pack():
    html = (GAME / 'index.html').read_text(encoding='utf-8')
    html = html.replace('<body>', '<body data-standalone>', 1)
    html = re.sub(r'<link rel="(?:preload|icon)"[^>]*>', '', html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">',
                  lambda m: '<style>\n' + (GAME / m[1].split('?')[0]).read_text(encoding='utf-8') + '\n</style>', html)
    html = re.sub(r'\.\./squishies/art/([\w-]+\.woff2)',
                  lambda m: 'data:font/woff2;base64,' + encoded(FONTS / m[1]), html)
    html = re.sub(r"""url\(\s*['"]?art/([\w-]+)\.webp['"]?\s*\)""", r'var(--swap-\1)', html)
    html = re.sub(r"""src=['"]art/([\w-]+)\.webp['"]""", r'data-swap-src="\1"', html)
    html = re.sub(r'<script src="([^"]+)"></script>', inline_script, html)
    notices = '\n'.join((FONTS / f'LICENSE-{name}.txt').read_text(encoding='utf-8')
                        for name in ('fredoka', 'nunito'))
    return html.replace('</head>', '<script type="text/plain" id="licenses">\n'
                        + notices + '\n</script>\n</head>', 1)


if __name__ == '__main__':
    output = Path(sys.argv[1] if len(sys.argv) > 1 else 'Squishy Swap.html')
    output.write_text(pack(), encoding='utf-8')
    print(output.resolve(), output.stat().st_size, 'bytes')
