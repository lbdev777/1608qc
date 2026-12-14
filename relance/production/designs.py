"""Collection de relance « ON RESTE. » — fichiers d'impression DTG (SVG vectoriel + PNG transparent 300 ppp).
Dos : zone 14 x 16 po (4200 x 4800 px). Poitrine : 4 x 4 po (1200 x 1200 px).
Encre : Neige #F3EFE6 sur vêtements foncés (le blanc pur #FFFFFF est fourni aussi pour Tapstitch)."""
import os, subprocess, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from t2p import text_path, metrics, fit
from identity import monogram, guillemets, NEIGE, NUIT, BLEU, ROUGE

OUT = '/home/claude/relance/collection'
os.makedirs(OUT, exist_ok=True)
INK = '#FFFFFF'          # fichiers de production : blanc pur
BW, BH = 4200, 4800      # dos
CW, CH = 1200, 1200      # poitrine

def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>'

def P(d, c=INK, extra=''):
    return f'<path fill="{c}" d="{d}"{extra}/>'

def T(s, font, size, x, y, c=INK, tr=0, anchor='start'):
    d, w = text_path(s, font, size, x, y, tracking=tr, anchor=anchor)
    return P(d, c), w

def save(name, body, w, h):
    p = os.path.join(OUT, name + '.svg'); open(p, 'w').write(svg(w, h, body))
    subprocess.run(['rsvg-convert', '-w', str(w), '-h', str(h), p, '-o', p[:-4] + '.png'], check=True)
    return p

def lys(x, y, s, c=INK):
    """Fleur de lys dessinée (boîte 100 x 100 mise à l'échelle s/100, coin haut-gauche x,y)."""
    k = s / 100
    parts = [
        'M50,0 C61,14 66,30 59,47 L50,57 L41,47 C34,30 39,14 50,0 Z',
        'M57,52 C66,33 86,27 94,38 C100,47 94,58 84,57 C88,53 88,46 82,44 C74,41 65,47 61,57 Z',
        'M43,52 C34,33 14,27 6,38 C0,47 6,58 16,57 C12,53 12,46 18,44 C26,41 35,47 39,57 Z',
        'M31,57 L69,57 L69,64 L31,64 Z',
        'M45,64 L55,64 L53,80 L50,86 L47,80 Z',
        'M43,64 C40,72 33,77 25,75 C30,72 35,68 37,64 Z',
        'M57,64 C60,72 67,77 75,75 C70,72 65,68 63,64 Z',
    ]
    return f'<g transform="translate({x:.1f},{y:.1f}) scale({k:.4f})"><path fill="{c}" d="{" ".join(parts)}"/></g>'

def nape_mark(c=INK):
    """Signature de nuque, commune à toutes les pièces (3 x 0,6 po)."""
    b, _ = T('mille-six-cent-huit', 'archivo', 120, 450, 140, c, -20, 'middle')
    return b

# ---------- D1 · on reste. ----------
def d1():
    s = fit('reste.', 'archivo', 3600, -35)
    a, _ = T('on', 'archivo', s, 300, 300 + metrics('archivo', s)['asc'] * 0.78, tr=-35)
    yb = 300 + metrics('archivo', s)['asc'] * 0.78 + s * 0.86
    b, _ = T('reste.', 'archivo', s, 300, yb, tr=-35)
    y2 = yb + 420
    l1, _ = T('418 ans plus tard.', 'inter', 190, 310, y2)
    l2, _ = T('Toujours en français.', 'inter', 190, 310, y2 + 250)
    mono, mw = monogram(0, 0, 230, INK)
    m = f'<g transform="translate({BW - 300 - mw/2:.0f},{y2 + 250:.0f})">{mono}</g>'
    save('D1-on-reste-dos', a + b + l1 + l2 + m, BW, BH)
    c1, _ = T('on reste.', 'archivo', fit('on reste.', 'archivo', 1000, -30), 100, 700, tr=-30)
    save('D1-on-reste-poitrine', c1, CW, CH)

# ---------- D2 · kébec ----------
def river(x0, y0, w, h, c=INK, sw=26):
    """Le fleuve qui se rétrécit : deux rives en traits, larges aux extrémités, serrées au centre."""
    def bank(sign):
        pts = []
        for i in range(0, 201):
            t = i / 200
            # demi-largeur : large (h/2) aux bords, étroite au centre (gaussienne)
            base = h * (0.20 + 0.30 * max(0, t - 0.42) ** 1.3 / 0.58 ** 1.3)   # amont étroit, estuaire large
            half = base - (base - h * 0.06) * math.exp(-((t - 0.40) / 0.09) ** 2)
            wobble = h * 0.025 * math.sin(t * 9.1 + (1 if sign > 0 else 2.3)) + h * 0.015 * math.sin(t * 23 + sign)
            pts.append((x0 + t * w, y0 + h / 2 + sign * (half + wobble)))
        return 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts)
    paths = f'<path d="{bank(-1)}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'
    paths += f'<path d="{bank(1)}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'
    # courant : trois traits fins dans le lit du fleuve
    for k, (tx, ln, dy) in enumerate([(0.06, 0.14, 0.0), (0.64, 0.12, -0.10), (0.80, 0.10, 0.12)]):
        yy = y0 + h / 2 + dy * h
        paths += f'<path d="M{x0 + tx*w:.0f},{yy:.0f} h{ln*w:.0f}" stroke="{c}" stroke-width="{sw*0.55:.0f}" stroke-linecap="round"/>'
    # point : Québec, sur la rive nord à l'étranglement
    px = x0 + 0.40 * w; py = y0 + h / 2 - h * 0.06 - 110
    paths += f'<circle cx="{px:.0f}" cy="{py:.0f}" r="46" fill="{c}"/>'
    return paths

def d2():
    s = fit('kébec', 'archivo', 3400, -30)
    m = metrics('archivo', s)
    t1, _ = T('kébec', 'archivo', s, BW / 2, 300 + m['asc'], tr=-30, anchor='middle')
    yr = 300 + m['asc'] + 260
    r = river(300, yr, 3600, 1050)
    y3 = yr + 1050 + 380
    l1, _ = T('Mot d’origine algonquienne :', 'inter', 170, BW / 2, y3, anchor='middle')
    l2, _ = T('« là où le fleuve rétrécit ».', 'gelasio-it', 230, BW / 2, y3 + 300, anchor='middle')
    save('D2-kebec-dos', t1 + r + l1 + l2, BW, BH)
    c, _ = T('kébec', 'archivo', fit('kébec', 'archivo', 1000, -25), 100, 640, tr=-25)
    save('D2-kebec-poitrine', c, CW, CH)

# ---------- D3 · bonjour. ----------
def d3():
    s = fit('bonjour.', 'archivo', 3600, -35)
    m = metrics('archivo', s)
    y1 = 300 + m['asc']
    a, w = T('bonjour.', 'archivo', s, 300, y1, tr=-35)
    hs = s * 0.42
    y2 = y1 + hs * 1.30
    b, wb = T('-hi', 'archivo', hs, 300, y2, tr=-30)
    # rature : le « -hi » est barré à la main (trait légèrement incliné)
    xh = metrics('archivo', hs)['x']
    strike = f'<path d="M{250},{y2 - xh*0.40:.0f} L{300 + wb + 70:.0f},{y2 - xh*0.62:.0f}" stroke="{INK}" stroke-width="{hs*0.16:.0f}" stroke-linecap="round"/>'
    l1, _ = T('Un mot suffit.', 'inter', 200, 310, y2 + 420)
    save('D3-bonjour-dos', a + b + strike + l1, BW, BH)
    c, _ = T('bonjour.', 'archivo', fit('bonjour.', 'archivo', 1000, -30), 100, 700, tr=-30)
    save('D3-bonjour-poitrine', c, CW, CH)

# ---------- D4 · 21.01.1948 (fleurdelisé) ----------
def d4():
    # drapeau dessiné au trait : cadre 3:2, croix pleine, quatre lys
    fw, fh = 3000, 2000; x0 = (BW - fw) / 2; y0 = 420; sw = 70; cw = fh * 0.17
    body = f'<rect x="{x0}" y="{y0}" width="{fw}" height="{fh}" fill="none" stroke="{INK}" stroke-width="{sw}"/>'
    body += f'<rect x="{x0 + fw/2 - cw/2}" y="{y0}" width="{cw}" height="{fh}" fill="{INK}"/>'
    body += f'<rect x="{x0}" y="{y0 + fh/2 - cw/2}" width="{fw}" height="{cw}" fill="{INK}"/>'
    ls = fh * 0.30
    for qx in (0.25, 0.75):
        for qy in (0.25, 0.75):
            body += lys(x0 + fw * qx - ls / 2 + (0 if qx < .5 else 0), y0 + fh * qy - ls / 2, ls)
    y2 = y0 + fh + 560
    s = fit('21.01.1948', 'archivo', 3000, -20)
    t, _ = T('21.01.1948', 'archivo', s, BW / 2, y2, tr=-20, anchor='middle')
    l1, _ = T('15 h. Le jour où on a hissé le nôtre.', 'inter', 175, BW / 2, y2 + 320, anchor='middle')
    save('D4-drapeau-1948-dos', body + t + l1, BW, BH)
    # poitrine : petit drapeau plein (croix + lys en réserve)
    fw2, fh2 = 900, 600; xa, ya = 150, 300; cw2 = fh2 * 0.17
    p = f'<rect x="{xa}" y="{ya}" width="{fw2}" height="{fh2}" fill="none" stroke="{INK}" stroke-width="34"/>'
    p += f'<rect x="{xa+fw2/2-cw2/2}" y="{ya}" width="{cw2}" height="{fh2}" fill="{INK}"/><rect x="{xa}" y="{ya+fh2/2-cw2/2}" width="{fw2}" height="{cw2}" fill="{INK}"/>'
    for qx in (0.25, 0.75):
        for qy in (0.25, 0.75):
            p += lys(xa + fw2 * qx - 75, ya + fh2 * qy - 75, 150)
    save('D4-drapeau-1948-poitrine', p, CW, CH)

# ---------- D5 · d'ici. ----------
def d5():
    s1 = 420
    a, _ = T('né ici.', 'archivo', s1, 300, 300 + s1, tr=-25)
    b, _ = T('arrivé ici.', 'archivo', s1, 300, 300 + s1 * 2.05, tr=-25)
    big = fit('d’ici.', 'archivo', 3600, -35)
    m = metrics('archivo', big)
    c, _ = T('d’ici.', 'archivo', big, 300, 300 + s1 * 2.05 + 160 + m['asc'] * 0.92, tr=-35)
    yl = 300 + s1 * 2.05 + 160 + m['asc'] * 0.92 + 380
    l1, _ = T('Le Québec, c’est ceux qui restent.', 'inter', 190, 310, yl)
    save('D5-dici-dos', a + b + c + l1, BW, BH)
    cc, _ = T('d’ici.', 'archivo', fit('d’ici.', 'archivo', 900, -30), 150, 720, tr=-30)
    save('D5-dici-poitrine', cc, CW, CH)

# ---------- D7 · essentiel «1608» ----------
def d7():
    mono, mw = monogram(0, 0, 300, INK)
    k = 1000 / mw; cap = metrics('archivo', 300)['cap'] * k
    save('D7-essentiel-poitrine', f'<g transform="translate(100,{600 + cap/2:.0f}) scale({k:.4f}) translate({mw/2:.0f},0)">{mono}</g>', CW, CH)
    save('D7-signature-nuque', nape_mark(), 900, 180)

# ---------- D8 · équipe nationale ----------
class ArcPen:
    """Déforme un texte le long d'un arc (lettrage d'équipe)."""

def arc_text(s, font, size, cx, cy, R, tr=0, c=INK):
    """Texte en arche : chaque lettre posée et tournée sur un cercle de rayon R (centre cx, cy)."""
    from t2p import font as F
    f = F(font); cmap = f.getBestCmap(); gs = f.getGlyphSet(); upm = f['head'].unitsPerEm; sc = size / upm
    widths = [(gs[cmap[ord(ch)]].width + tr * upm / 1000) * sc for ch in s]
    total = sum(widths) - tr * upm / 1000 * sc
    ang = total / R; a = -math.pi / 2 - ang / 2
    out = ''
    for ch, w in zip(s, widths):
        mid = a + (w / 2) / R
        d, gw = text_path(ch, font, size, 0, 0)
        x = cx + R * math.cos(mid); y = cy + R * math.sin(mid)
        rot = math.degrees(mid + math.pi / 2)
        out += f'<g transform="translate({x:.1f},{y:.1f}) rotate({rot:.2f}) translate({-gw/2:.1f},0)"><path fill="{c}" d="{d}"/></g>'
        a += w / R
    return out

def d8():
    top, _ = T('ÉQUIPE NATIONALE', 'inter-black', 190, BW / 2, 480, tr=180, anchor='middle')
    arc = arc_text('QUÉBEC', 'archivo', 760, BW / 2, 1250 + 2700, 2700, tr=-5)
    num, _ = T('48', 'archivo', 1500, BW / 2, 2850, tr=-40, anchor='middle')
    bot, _ = T('(en attente d’un pays)', 'gelasio-it', 210, BW / 2, 3300, anchor='middle')
    save('D8-equipe-nationale-dos', top + arc + num + bot, BW, BH)
    c1, _ = T('ÉQUIPE', 'inter-black', 150, 600, 520, tr=120, anchor='middle')
    c2, _ = T('NATIONALE', 'inter-black', 150, 600, 700, tr=120, anchor='middle')
    save('D8-equipe-nationale-poitrine', c1 + c2, CW, CH)

if __name__ == '__main__':
    for fn in (d1, d2, d3, d4, d5, d7, d8):
        fn(); print(fn.__name__)
