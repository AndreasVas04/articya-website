# The site's "&" in its display type. Archivo draws the old one, an E and a t; asked for: the ordinary one (23 Dec). It is Atkinson
# Hyperlegible Next's (SIL Open Font License, no reserved name), heavy, brought to Archivo's height, colour and measures, in a font of
# that one letter which v2.css gives Archivo's own name for U+26. So it is a letter among the others: it is chosen, copied, spaced
# and sized with them. (As a piece of the text's own font it stood in its line as another size, and was selected as one.)
#
#   python3 and.py public/v2/fonts > and.css        (prints the @font-face, the font in it: it is under 1 KB)
import sys, base64, io
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.varLib import instancer
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

D = sys.argv[1]
arch = TTFont(f'{D}/archivo.woff2'); atk = TTFont(f'{D}/atkinson.woff2')
heavy = instancer.instantiateVariableFont(atk, {'wght': 800})
gs, name = heavy.getGlyphSet(), heavy.getBestCmap()[0x26]
bp = BoundsPen(gs); gs[name].draw(bp); x0, y0, x1, y1 = bp.bounds
head = instancer.instantiateVariableFont(TTFont(f'{D}/archivo.woff2'), {'wght': 760, 'wdth': 114})       # as the titles are set
hs = head.getGlyphSet(); hb = BoundsPen(hs); hs[head.getBestCmap()[ord('S')]].draw(hb)                   # a round capital: its height, with what goes over and under
UPM, A = arch['head'].unitsPerEm, arch['hhea']
sy = (hb.bounds[3] - hb.bounds[1]) / (y1 - y0); sx = sy * 1.10
dy = hb.bounds[1] - y0 * sy; lsb = 34 * UPM / 1000
pen = TTGlyphPen(None); gs[name].draw(TransformPen(pen, (sx, 0, 0, sy, lsb - x0 * sx, dy)))
wide = round(lsb * 2 + (x1 - x0) * sx)
fb = FontBuilder(UPM, isTTF=True); fb.setupGlyphOrder(['.notdef', 'ampersand']); fb.setupCharacterMap({0x26: 'ampersand'})
fb.setupGlyf({'.notdef': TTGlyphPen(None).glyph(), 'ampersand': pen.glyph()})
fb.setupHorizontalMetrics({'.notdef': (UPM // 2, 0), 'ampersand': (wide, round(lsb))})
fb.setupHorizontalHeader(ascent=A.ascent, descent=A.descent, lineGap=A.lineGap)
o = arch['OS/2']
fb.setupOS2(sTypoAscender=o.sTypoAscender, sTypoDescender=o.sTypoDescender, sTypoLineGap=o.sTypoLineGap, usWinAscent=o.usWinAscent, usWinDescent=o.usWinDescent,
            sxHeight=o.sxHeight, sCapHeight=o.sCapHeight, fsSelection=o.fsSelection, version=4)
fb.setupNameTable({'familyName': 'ArtiCYa And', 'styleName': 'Regular', 'copyright': 'From Atkinson Hyperlegible Next, (c) The Atkinson Hyperlegible Next Project Authors. SIL Open Font License 1.1'})
fb.setupPost(keepGlyphNames=False)
f = fb.font; f.flavor = 'woff2'; b = io.BytesIO(); f.save(b); raw = b.getvalue()
print(f'units {UPM}, Archivo {A.ascent}/{A.descent}/{A.lineGap}; scale {sx:.3f} x {sy:.3f}, wide {wide}, {len(raw)} bytes', file=sys.stderr)
print('@font-face { font-family: "Archivo"; src: url(data:font/woff2;base64,' + base64.b64encode(raw).decode() + ') format("woff2"); font-weight: 100 900; font-stretch: 62% 125%; unicode-range: U+26; }')
