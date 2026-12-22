# The four photographs on the line, cut from the organisation's originals: nothing is done to them but the crop and the
# size. Each is given to the page a little larger than it is shown (gain.js cuts it to its sheet: SHOTS, ar and at).
# python shots.py <repository> <folder for the files>
import os, sys
from PIL import Image, ImageOps
REPO, OUT = sys.argv[1:3]
for name, file, box, wide, phone in (
        ('skills', 'home-youth.jpg', (0, 180, 1536, 2000), 800, 460),
        ('friends', 'hero-3.jpg', (250, 0, 1950, 1081), 1300, 720),
        ('learning', 'home-training.jpg', (0, 60, 1536, 1900), 800, 480),
        ('travel', 'hero-1.jpg', (0, 60, 2700, 2230), 1160, 580)):
    im = ImageOps.exif_transpose(Image.open(os.path.join(REPO, 'public/images/_originals', file))).convert('RGB').crop(box)
    for w, end in ((wide, ''), (phone, '-m')):
        f = os.path.join(OUT, f'shot-{name}{end}.webp')
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f, quality=84, method=6)
        print(os.path.basename(f), Image.open(f).size, os.path.getsize(f) // 1024, 'KB')
