"""Pack the complete tennis game as an offline HTML file with no external assets."""
import base64
from pathlib import Path
import re
import sys

GAME = Path(__file__).resolve().parent


def pack():
    def script(match):
        code = (GAME / match[1].split('?')[0]).read_text().replace('</script', r'<\/script')
        return '<script>\n' + code + '\n</script>'

    def inline(match):
        data = (GAME / match[0]).read_bytes()
        mime = {'woff2': 'font/woff2', 'webp': 'image/webp',
                'jpg': 'image/jpeg', 'png': 'image/png'}[match[1]]
        return f'data:{mime};base64,' + base64.b64encode(data).decode('ascii')

    html = (GAME / 'index.html').read_text().replace('<body>', '<body data-standalone>')
    html = re.sub(r'<link rel="(?:preload|icon)"[^>]+>', '', html)
    html = re.sub(r'<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">',
                  lambda _: '<style>\n' + (GAME / 'style.css').read_text() + '</style>', html)
    html = html.replace('<script src="../players.js"></script>', '')
    html = re.sub(r'<script src="([^"]+)"></script>', script, html)
    html = re.sub(r'(?:\.\./squishies/)?art/[a-z-]+\.(png|jpg|webp|woff2)', inline, html)
    notices = '\n'.join((GAME / name).read_text() for name in [
        '../moon-song/vendor/LICENSE-three.txt', '../squishies/art/LICENSE-nunito.txt'])
    return html.replace('</head>', '<script type="text/plain" id="licenses">' +
                        notices + '</script>\n</head>')


if __name__ == '__main__':
    result = Path(sys.argv[1] if len(sys.argv) > 1 else 'Rally Rush Tennis.html')
    result.write_text(pack())
    print(result.resolve(), result.stat().st_size, 'bytes')
