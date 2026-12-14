"""Maquettes : les fichiers d'impression posés sur les vraies photos Tapstitch (dos vierge + devant nettoyé).
Échelle : environ 24 px par pouce sur ces photos (poitrine à plat ~26 po = ~630 px)."""
import cv2, numpy as np, os
R = '/home/claude/relance'
BACK_BLACK = '/home/claude/1608qc/assets/e1287343258341579fbf693f24305b27.webp'
FRONT = {'noir': f'{R}/mock/noir-avant.png', 'bleu': f'{R}/mock/bleu-avant.png'}
PPI = 24.0

def garment_mask(img):
    g = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    m = (g < 235).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    return m

def recolor(img, ref_bgr):
    """Teint une photo de vêtement noir en conservant ses plis (pour un dos bleu vierge)."""
    m = garment_mask(img) > 0
    L = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    mean = L[m].mean()
    k = np.clip((L / mean) ** 0.8, 0, 3)[..., None]
    out = img.copy().astype(np.float32)
    col = (np.array(ref_bgr, np.float32)[None, None, :] * k)
    out[m] = np.clip(col[m], 0, 255)
    return out.astype(np.uint8)

def fabric_color(path, box):
    im = cv2.imread(path); x0, y0, x1, y1 = box
    return im[y0:y1, x0:x1].reshape(-1, 3).mean(0)

def place(img, png, cx, top, width_in):
    """Pose un PNG transparent (encre) : centré en cx, haut à top, largeur de la zone en pouces."""
    d = cv2.imread(png, cv2.IMREAD_UNCHANGED)
    w = int(round(width_in * PPI)); h = int(round(d.shape[0] * w / d.shape[1]))
    d = cv2.resize(d, (w, h), interpolation=cv2.INTER_AREA)
    x0 = int(cx - w / 2); y0 = int(top)
    roi = img[y0:y0 + h, x0:x0 + w].astype(np.float32)
    a = (d[..., 3:4].astype(np.float32) / 255.0) * 0.94
    ink = d[..., :3].astype(np.float32)
    tex = cv2.GaussianBlur(cv2.cvtColor(roi.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.2)
    tex = (tex - tex.mean()) / 255.0
    ink = np.clip(ink * (0.93 + 1.6 * tex[..., None]), 0, 255)          # l'encre suit les plis du tissu
    out = roi * (1 - a) + ink * a
    img[y0:y0 + h, x0:x0 + w] = out.astype(np.uint8)
    return img

def make(name, back_png, chest_png, color='noir', out_dir=f'{R}/maquettes'):
    os.makedirs(out_dir, exist_ok=True)
    back = cv2.imread(BACK_BLACK)
    front = cv2.imread(FRONT[color])
    if color == 'bleu':
        back = recolor(back, fabric_color(FRONT['bleu'], (760, 820, 900, 960)))
    if back_png: place(back, back_png, 704, 545, 14)
    if chest_png: place(front, chest_png, 708, 575, 4.5)
    both = np.hstack([front[60:1300, 30:1370], back[60:1300, 30:1370]])
    cv2.imwrite(f'{out_dir}/{name}.jpg', both, [cv2.IMWRITE_JPEG_QUALITY, 90])
    return f'{out_dir}/{name}.jpg'

if __name__ == '__main__':
    C = f'{R}/collection'
    for name, b, c, col in [
        ('D1-on-reste', 'D1-on-reste-dos', 'D1-on-reste-poitrine', 'noir'),
        ('D2-kebec', 'D2-kebec-dos', 'D2-kebec-poitrine', 'noir'),
        ('D3-bonjour', 'D3-bonjour-dos', 'D3-bonjour-poitrine', 'noir'),
        ('D4-drapeau-1948', 'D4-drapeau-1948-dos', 'D4-drapeau-1948-poitrine', 'bleu'),
        ('D5-dici', 'D5-dici-dos', 'D5-dici-poitrine', 'noir'),
        ('D7-essentiel', None, 'D7-essentiel-poitrine', 'noir'),
        ('D8-equipe-nationale', 'D8-equipe-nationale-dos', 'D8-equipe-nationale-poitrine', 'noir'),
    ]:
        print(make(name, b and f'{C}/{b}.png', c and f'{C}/{c}.png', col))
