"""Pack the game for offline play. No network access or third-party dependencies."""
import base64
import re
import sys
from pathlib import Path

GAME = Path(__file__).resolve().parent


def inline_script(match):
    path = GAME / match[1].split('?')[0]
    source = path.read_text().replace('</script', r'<\/script')
    return '<script>\n' + source + '\n</script>'


def asset(match):
    path = GAME / match[0]
    mime = 'image/webp' if path.suffix == '.webp' else 'font/woff2'
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def pack():
    html = (GAME / 'index.html').read_text().replace('<body>', '<body data-standalone>')
    html = re.sub(r'<link rel="(?:preload|icon)"[^>]+>', '', html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">',
                  lambda m: '<style>\n' + (GAME / m[1]).read_text() + '</style>', html)
    html = re.sub(r'art/[a-z]+\.(?:webp|woff2)', asset, html)
    html = re.sub(r'<script src="([^"]+)"></script>', inline_script, html)
    licenses = [GAME / '../moon-song/vendor/LICENSE-three.txt',
                GAME / 'art/LICENSE-fredoka.txt', GAME / 'art/LICENSE-nunito.txt']
    notices = '\n'.join(file.read_text() for file in licenses)
    return html.replace('</head>', '<script type="text/plain" id="notices">\n' + notices + '</script>\n</head>')


if __name__ == '__main__':
    output = Path(sys.argv[1] if len(sys.argv) > 1 else 'My Little Squishies.html')
    output.write_text(pack())
    print(output.resolve())
