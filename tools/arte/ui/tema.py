# escreve o tema novo (moldura com cantos de bronze e pedra azul)
from urllib.parse import quote
def canto(t): return f"<g transform='{t}'><path d='M1 29V9L9 1H29V6H12L6 12V29Z' fill='#8a6a34' stroke='#1c1206' stroke-width='1'/><path d='M3.5 27V10L10 3.5H27' fill='none' stroke='#f0d28a' stroke-width='.9'/><path d='M8 13q5-.5 5.5-5.5M13.5 13q6 0 9-6M13.5 13q0 6-6 9' fill='none' stroke='#c9a35a' stroke-width='1.3'/><path d='M7 1l6 6-6 6-6-6z' fill='#1b4f6e' stroke='#f0d28a' stroke-width='1.3'/><path d='M7 3.6l3.4 3.4L7 10.4 3.6 7z' fill='#63d3f2'/><path d='M5.6 5.6l2-1.3.6 2-2 1.3z' fill='#e8fbff'/></g>"
svg=("<svg xmlns='http://www.w3.org/2000/svg' width='90' height='90'>"
 "<rect x='6' y='6' width='78' height='78' fill='none' stroke='#0a0705' stroke-width='8'/>"
 "<rect x='6' y='6' width='78' height='78' fill='none' stroke='#5a4422' stroke-width='5'/>"
 "<rect x='4' y='4' width='82' height='82' fill='none' stroke='#c9a35a' stroke-width='1.3'/>"
 "<rect x='9' y='9' width='72' height='72' fill='none' stroke='#7d6132' stroke-width='1'/>"
 + canto('') + canto('translate(90 0) scale(-1 1)') + canto('translate(0 90) scale(1 -1)') + canto('translate(90 90) scale(-1 -1)') + "</svg>")
url='url("data:image/svg+xml,'+quote(svg)+'")'
open('/home/claude/repo/client/css/janelas/tema-aldor.css','w').write(f"""/* v129: visual novo do jogo inteiro (bronze, ardósia e azul). É o último arquivo: vence os anteriores.
   Gerado por tools/arte/ui/tema.py (a moldura é um desenho SVG feito lá). */
:root {{
  --bg: #07090d;
  --line: #3d4657;
  --gold: #e0bd6a;
  --gold2: #f3d796;
  --ink: #ece7da;
  --mut: #a9afbd;
  --panel: #131822;
  --moldura: {url};
}}
""")
