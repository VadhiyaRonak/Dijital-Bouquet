# Builds preview.html: the whole builder in one file, with link sending switched off.
import pathlib
p = pathlib.Path(__file__).parent / 'public'
css = (p / 'style.css').read_text()
js = ''.join(f'<script>{(p / n).read_text()}</script>\n' for n in ['shared.js', 'art.js', 'app.js'])
head = '<title>Digital Bouquet</title>\n<meta name="claude:search" content="Build a bouquet of drawn flowers, leaves, wrapping paper and ribbon, add a polaroid photo and a letter, and preview it opening with falling petals. A digital gift or greeting card maker.">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Homemade+Apple&family=IM+Fell+English&family=Kalam:wght@400;700&family=Special+Elite&display=swap">\n'
(p.parent / 'preview.html').write_text(f'{head}<style>{css}</style>\n<main class="phone" id="app"></main>\n<script>window.BOUQUET_DEMO=true</script>\n{js}')
