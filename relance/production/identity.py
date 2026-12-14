"""Identité 1608 : logos et planche d'exploration (SVG + PNG)."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from t2p import text_path, metrics, fit

OUT = '/home/claude/relance/identite'
os.makedirs(OUT, exist_ok=True)
NUIT, NEIGE, BLEU, ARDOISE, ROUGE = '#111315', '#F3EFE6', '#003DA5', '#5B6168', '#B3261E'

def guillemet(x, y, h, w, t, left=True):
    """Chevron de guillemet dessiné : hauteur h, largeur w, épaisseur de trait t. (x,y)=pointe."""
    # pointe à gauche pour « ; à droite pour »
    s = -1 if not left else 1
    tip = (x, y)
    top = (x + s * w, y - h / 2); bot = (x + s * w, y + h / 2)
    # trait épais : polygone extérieur + intérieur décalé de t horizontalement
    return (f'M{tip[0]:.2f},{tip[1]:.2f} L{top[0]:.2f},{top[1]:.2f} L{top[0]+s*t:.2f},{top[1]:.2f} '
            f'L{x+s*t:.2f},{y:.2f} L{bot[0]+s*t:.2f},{bot[1]:.2f} L{bot[0]:.2f},{bot[1]:.2f} Z')

def guillemets(x, y, h, w, t, gap, left=True):
    """Paire de chevrons (« ou ») ; (x,y) = pointe du premier chevron."""
    s = 1 if left else -1
    return guillemet(x, y, h, w, t, left) + ' ' + guillemet(x + s * gap, y, h, w, t, left)

def svg(w, h, body, bg=None):
    b = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{b}{body}</svg>'

def save(name, content, png_w=None):
    p = os.path.join(OUT, name + '.svg'); open(p, 'w').write(content)
    if png_w:
        subprocess.run(['rsvg-convert', '-w', str(png_w), p, '-o', p[:-4] + '.png'], check=True)
    return p

def monogram(cx, cy, size, color):
    """«1608» : chiffres Archivo Black entre guillemets dessinés au même gris."""
    d, w = text_path('1608', 'archivo', size, 0, 0, tracking=-30)
    m = metrics('archivo', size)
    cap = m['cap']
    t = size * 0.105; gh = cap * 0.62; gw = gh * 0.42; gap = t * 1.55; pad = size * 0.11
    total = w + 2 * (gw + gap + t + pad)
    x0 = cx - total / 2
    mid = cy - cap / 2
    left = guillemets(x0, mid, gh, gw, t, gap, True)
    dn, _ = text_path('1608', 'archivo', size, x0 + gw + gap + t + pad, cy, tracking=-30)
    right = guillemets(x0 + total, mid, gh, gw, t, gap, False)
    return f'<path fill="{color}" d="{left} {dn} {right}"/>', total

def wordmark(x, y, size, color, anchor='start', text='mille-six-cent-huit'):
    d, w = text_path(text, 'archivo', size, x, y, tracking=-25, anchor=anchor)
    return f'<path fill="{color}" d="{d}"/>', w

def lockup(cx, cy, w_target, color):
    """Logo principal : «1608» au-dessus de mille-six-cent-huit, même largeur."""
    s = fit('mille-six-cent-huit', 'archivo', w_target, tracking=-25)
    wm, _ = wordmark(cx, cy, s, color, 'middle')
    ms = s * 2.35
    mono, mw = monogram(cx, 0, ms, color)
    # ramener le monogramme à la largeur de la signature
    k = w_target / mw
    mono_g = f'<g transform="translate({cx*(1-k):.2f},{cy - s*1.25:.2f}) scale({k:.4f})">{mono}</g>'
    return mono_g + wm

if __name__ == '__main__':
    # 1. Logo principal (empilé)
    W, H = 2400, 1400
    save('logo-principal-noir', svg(W, H, lockup(W/2, 930, 1900, NUIT)), 1600)
    save('logo-principal-neige', svg(W, H, lockup(W/2, 930, 1900, NEIGE), NUIT), 1600)
    # 2. Monogramme «1608»
    m, _ = monogram(800, 560, 420, NUIT); save('monogramme-noir', svg(1600, 800, m), 1200)
    m, _ = monogram(800, 560, 420, NEIGE); save('monogramme-neige', svg(1600, 800, m, NUIT), 1200)
    # 3. Signature horizontale
    s = fit('mille-six-cent-huit', 'archivo', 2200, -25)
    wm, _ = wordmark(1200, 300, s, NUIT, 'middle'); save('signature-noir', svg(2400, 420, wm), 1600)
    # 4. Icône de profil : «1608» centré (lisible en petit, sur bleu drapeau ou nuit)
    for bg, nm in ((BLEU, 'bleu'), (NUIT, 'noir')):
        m, mw = monogram(0, 0, 300, NEIGE)
        k = 820 / mw; cap = metrics('archivo', 300)['cap'] * k
        save('icone-profil-' + nm, svg(1024, 1024, f'<g transform="translate(102,{512 + cap/2:.1f}) scale({k:.4f}) translate({mw/2:.1f},0)">{m}</g>', bg), 1024)
    print('ok')
