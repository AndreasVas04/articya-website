# Caveat for what is written on several lines (postcards, About's sheets): the same letters, saying of themselves that they are as high as they
# are. The font asks for 1.26 of its size a line and is set at 1.05: selected, a line's colour began over the line before it and cut off the
# tails of its g, y and p. Its lowest tail is .229 under the line, its highest letter .688 over it. (ascent-override would say it in CSS; Safari
# does not know it.)   python lines.py <repository>
import os, sys
from fontTools.ttLib import TTFont
D = os.path.join(sys.argv[1], 'public/v2/fonts/'); UP, DOWN = .800, .245                # together 1.045: no more than the closest lines (1.04 to 1.06)
f = TTFont(D + 'caveat.woff2'); em = f['head'].unitsPerEm; a, d = round(UP * em), round(DOWN * em)
f['hhea'].ascent, f['hhea'].descent, f['hhea'].lineGap = a, -d, 0; o = f['OS/2']; o.sTypoAscender, o.sTypoDescender, o.sTypoLineGap, o.usWinAscent, o.usWinDescent = a, -d, 0, a, d
f.flavor = 'woff2'; f.save(D + 'caveat-lines.woff2'); print(os.path.getsize(D + 'caveat-lines.woff2') // 1024, 'KB')
