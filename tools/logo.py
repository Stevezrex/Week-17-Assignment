# Converts the wordmark and tagline to outlines and writes the lockup files.
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

SRC = '/tmp/hwdl/node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2'
OUT = '/home/claude/hearthwell/public/assets/img/'

def outline(text, weight, size, x, baseline, tracking):
    font = instantiateVariableFont(TTFont(SRC), {'wght': weight})
    gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font['head'].unitsPerEm
    s = size / upm; d = []; cx = x
    for ch in text:
        g = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        gs[g].draw(TransformPen(pen, (s, 0, 0, -s, cx, baseline)))
        d.append(pen.getCommands())
        cx += gs[g].width * s + tracking * size
    cap = font['OS/2'].sCapHeight * s
    return ''.join(d), cx - x - tracking * size, cap

def mark(doorfill):
    # isometric cube: top brass, left teal with arched door, right teal
    def P(u, v): return (6.7 + 43.3 * u, 75 + 25 * u - 50 * v)
    f = lambda p: f'{p[0]:.2f} {p[1]:.2f}'
    door = f'M{f(P(.26,0))}L{f(P(.26,.27))}Q{f(P(.26,.40))} {f(P(.46,.40))}Q{f(P(.66,.40))} {f(P(.66,.27))}L{f(P(.66,0))}Z'
    return ('<path d="M50 0L93.3 25L50 50L6.7 25Z" fill="#D9A441"/>'
            '<path d="M6.7 25L50 50V100L6.7 75Z" fill="#0E5A60"/>'
            '<path d="M50 50L93.3 25V75L50 100Z" fill="#2A8A8F"/>'
            f'<path d="{door}" fill="{doorfill}"/>'
            '<path d="M7.4 25.4L50 50L92.6 25.4" fill="none" stroke="#F0C873" stroke-width="1.8" stroke-linejoin="round"/>')

# wordmark cap height + gap + tagline equals about the mark height (100)
word_size = 84
_, ww, cap = outline('Hearthwell', 750, word_size, 0, 0, -0.012)
tag_size = word_size * 0.25
_, tw0, tcap = outline('HOME & LIVING', 650, tag_size, 0, 0, 0)
track = (ww * 0.55 - tw0) / (12 * tag_size)
gap = 15
total = cap + gap + tcap
top = (100 - total) / 2
x = 86.6 + 6.7 + 17.3
word, ww, _ = outline('Hearthwell', 750, word_size, x, top + cap, -0.012)
tag, _, _ = outline('HOME & LIVING', 650, tag_size, x + 2, top + cap + gap + tcap, track)
width = x + ww + 4
for name, wc, tc, door in [('logo-light', '#0B3F44', '#B5533C', '#F7F4EE'), ('logo-dark', '#F7F4EE', '#F0C873', '#F7F4EE')]:
    edge = '<path d="M50 0L93.3 25V75L50 100L6.7 75V25Z" fill="none" stroke="#8FD0D3" stroke-width="2" stroke-linejoin="round"/>' if name == 'logo-dark' else ''
    open(OUT + name + '.v1.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 -3 {width:.0f} 106" role="img" aria-label="Hearthwell Home &amp; Living">{mark(door)}{edge}<path d="{word}" fill="{wc}"/><path d="{tag}" fill="{tc}"/></svg>')
open(OUT + 'mark.v1.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{mark("#F7F4EE")}</svg>')
print('logo width', round(width), 'cap', round(cap), 'word', round(ww))
