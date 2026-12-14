"""Texte -> chemins SVG (contours vectoriels) avec fontTools, pour des fichiers d'impression
qui ne dépendent d'aucune police installée. Polices utilisées : licences OFL (usage commercial permis)."""
from functools import lru_cache
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

G = '/usr/share/fonts/truetype/google-fonts/ofl/'
FONTS = {
    'archivo': G + 'archivoblack/ArchivoBlack-Regular.ttf',
    'anton': G + 'anton/Anton-Regular.ttf',
    'fira-black': G + 'firasans/FiraSans-Black.ttf',
    'inter': '/usr/share/fonts/opentype/inter/Inter-Bold.otf',
    'inter-black': '/usr/share/fonts/opentype/inter/Inter-Black.otf',
    'inter-med': '/usr/share/fonts/opentype/inter/Inter-Medium.otf',
    'inter-semi': '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',
    'interd-black': '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf',
    'gelasio-it': (G + 'gelasio/Gelasio-Italic[wght].ttf', 500),
    'gelasio': (G + 'gelasio/Gelasio[wght].ttf', 500),
    'gelasio-bold-it': (G + 'gelasio/Gelasio-Italic[wght].ttf', 700),
}

@lru_cache(None)
def font(name):
    spec = FONTS[name]
    if isinstance(spec, tuple):
        from fontTools.varLib import instancer
        f = TTFont(spec[0])
        return instancer.instantiateVariableFont(f, {'wght': spec[1]})
    return TTFont(spec)

def _kern(f):
    """Paires de crénage simples (table kern, si présente)."""
    try:
        return f['kern'].kernTables[0].kernTable
    except Exception:
        return {}

def text_path(s, name, size, x=0, y=0, tracking=0, anchor='start'):
    """Retourne (d, largeur) : chemin SVG du texte, ligne de base à y. tracking en em/1000."""
    f = font(name)
    cmap = f.getBestCmap(); gs = f.getGlyphSet(); upm = f['head'].unitsPerEm
    sc = size / upm
    kern = _kern(f)
    names = [cmap.get(ord(c), '.notdef') for c in s]
    adv = []
    for i, g in enumerate(names):
        a = gs[g].width + tracking * upm / 1000
        if i + 1 < len(names):
            a += kern.get((g, names[i + 1]), 0)
        adv.append(a)
    total = (sum(adv) - (tracking * upm / 1000 if names else 0)) * sc
    if anchor == 'middle': x -= total / 2
    elif anchor == 'end': x -= total
    pen = SVGPathPen(gs)
    cx = 0
    for g, a in zip(names, adv):
        tp = TransformPen(pen, (sc, 0, 0, -sc, x + cx * sc, y))
        gs[g].draw(tp)
        cx += a
    return pen.getCommands(), total

def metrics(name, size):
    f = font(name); upm = f['head'].unitsPerEm
    os2 = f['OS/2']
    return {'cap': getattr(os2, 'sCapHeight', 0) * size / upm, 'x': getattr(os2, 'sxHeight', 0) * size / upm,
            'asc': f['hhea'].ascent * size / upm, 'desc': -f['hhea'].descent * size / upm}

def fit(s, name, width, tracking=0):
    """Taille de police pour que le texte occupe exactement width."""
    _, w = text_path(s, name, 1000, tracking=tracking)
    return 1000 * width / w
