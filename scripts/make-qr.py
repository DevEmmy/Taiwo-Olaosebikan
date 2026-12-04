import segno, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

URL = "https://taiwoolaosebikan.life"
FONTS = "/home/claude/olaosebikan-taiwo-memorial/node_modules/@fontsource/cormorant-garamond/files/"
SERIF = FONTS + "cormorant-garamond-latin-500-normal.woff"
ITALIC = FONTS + "cormorant-garamond-latin-500-italic.woff"
SANS = "/usr/share/fonts/opentype/inter/Inter-Regular.otf"
IVORY, CHARCOAL, GOLD, EARTH = (247, 243, 236), (41, 39, 37), (165, 139, 104), (81, 70, 59)

qr = segno.make(URL, error="h")  # high error correction leaves room for the monogram

# 1. Plain SVG (scales to any size for print)
qr.save("taiwoolaosebikan-qr.svg", scale=10, border=4, dark="#292725", light="#F7F3EC")

# 2. High-resolution PNG with the OT monogram
def qr_image(px):
    m = np.array(qr.matrix, dtype=bool)
    n = m.shape[0]; border = 4; total = n + 2 * border
    cell = px // total; size = cell * total
    img = Image.new("RGB", (size, size), IVORY); d = ImageDraw.Draw(img)
    for y in range(n):
        for x in range(n):
            if m[y, x]:
                x0, y0 = (x + border) * cell, (y + border) * cell
                d.rectangle([x0, y0, x0 + cell - 1, y0 + cell - 1], fill=CHARCOAL)
    # Monogram badge: about 18% of the code width (~3% of modules at level H tolerance)
    r = int(size * 0.095); cx = cy = size // 2
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=IVORY)
    d.ellipse([cx - r + cell // 2, cy - r + cell // 2, cx + r - cell // 2, cy + r - cell // 2], outline=GOLD, width=max(2, cell // 3))
    f = ImageFont.truetype(ITALIC, int(r * 1.0))
    d.text((cx, cy + r * 0.04), "OT", font=f, fill=EARTH, anchor="mm")
    return img

big = qr_image(2400); big.save("taiwoolaosebikan-qr.png", dpi=(300, 300))

# 3. Printable card, A6 portrait at 300 dpi (105 x 148 mm)
W, H = 1240, 1748
card = Image.new("RGB", (W, H), IVORY); d = ImageDraw.Draw(card)
d.rectangle([40, 40, W - 41, H - 41], outline=GOLD, width=3)
def center(text, y, font, fill):
    d.text((W // 2, y), text, font=font, fill=fill, anchor="mm")
center("IN LOVING MEMORY OF", 190, ImageFont.truetype(SANS, 30), (122, 98, 67))
center("Olaosebikan Taiwo", 300, ImageFont.truetype(SERIF, 112), CHARCOAL)
center("29 October 1962  –  29 November 2026", 405, ImageFont.truetype(SANS, 34), EARTH)
center("A Life of Love and Legacy", 480, ImageFont.truetype(ITALIC, 58), (122, 98, 67))
qsize = 760
card.paste(qr_image(qsize).resize((qsize, qsize), Image.NEAREST), ((W - qsize) // 2, 560))
center("Scan to read his story, see photographs", 1395, ImageFont.truetype(SANS, 36), CHARCOAL)
center("and share your memories", 1445, ImageFont.truetype(SANS, 36), CHARCOAL)
d.line([W // 2 - 50, 1525, W // 2 + 50, 1525], fill=GOLD, width=2)
center("taiwoolaosebikan.life", 1590, ImageFont.truetype(SERIF, 54), EARTH)
card.save("taiwoolaosebikan-qr-card.png", dpi=(300, 300))
card.save("taiwoolaosebikan-qr-card.pdf", resolution=300)

# Verify every image decodes to the right address
det = cv2.QRCodeDetector()
for f in ["taiwoolaosebikan-qr.png", "taiwoolaosebikan-qr-card.png"]:
    img = cv2.imread(f)
    for scale in (1.0, 0.25, 0.12):  # also small, like a phone camera at arm's length
        small = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        val, _, _ = det.detectAndDecode(small)
        print(f, scale, "->", val or "NOT DECODED")
