"""Scène du panorama en SVG : ciel, disque, collines vectorisées, renard découpé en pièces animables, décor de Noël."""
import json
import numpy as np

S = '/private/tmp/claude-501/-Users-clementbraun-Nsi-app/41e1dabb-1816-4de3-b61d-1c67b61e30d7/scratchpad/'
OX, OY = 1950, 420
data = json.load(open(S + 'svg/scene.json'))
bl = np.load(S + 'svg/bglab.npy')

# Ligne de crête (pour poser le sapin et le cadeau sur la colline)
TER = [1, 5, 6, 7, 10, 14]
H, W = bl.shape
ter = np.isin(bl, TER)
def ground(x):
    col = ter[620:, int(x) // 2]
    ys = np.nonzero(col)[0]
    return (620 + ys[0]) * 2 if len(ys) else 2048

FC = data['foxColors']
FOXVAR = {k: f'var(--f-{k})' for k in FC}

def pts(p):
    return ' '.join(f'{x},{y}' for x, y in p)

def fox_polys(part):
    out = []
    for item in data['fox'][part]:
        c = FOXVAR[item['c']]
        out.append(f'<polygon points="{pts(item["p"])}" fill="{c}" stroke="{c}" stroke-width="2" stroke-linejoin="round"/>')
    return '\n'.join(out)

hills = '\n'.join(
    f'<polygon points="{pts(h["p"])}" fill="var(--h{h["l"]})" stroke="var(--h{h["l"]})" stroke-width="2.5" stroke-linejoin="round"/>'
    for h in data['hills']
)

def at(x, y):
    """Pivot en coordonnées de la scène."""
    return f'style="transform-box:view-box;transform-origin:{x}px {y}px"'

def crop(x, y):
    return x + OX, y + OY

# ---------------- Accessoires (coordonnées du recadrage du renard, puis décalées) ----------------
HAT = f'''
<g class="noel-only" transform="translate({OX} {OY})">
  <polygon points="616,276 700,150 748,214 742,246" fill="var(--hat)"/>
  <polygon points="700,150 790,160 770,226 748,214" fill="var(--hat-d)"/>
  <g id="hatTip" style="transform-box:fill-box;transform-origin:0% 1%">
    <polygon points="700,150 806,148 878,236 852,252 790,172" fill="var(--hat)"/>
    <polygon points="806,148 878,236 852,252" fill="var(--hat-d)"/>
    <g id="pompom" style="transform-box:fill-box;transform-origin:50% 0%">
      <polygon points="842,250 856,226 882,220 906,234 912,260 898,284 872,292 848,282" fill="var(--fur)"/>
      <polygon points="882,220 906,234 912,260 898,284 872,292" fill="var(--fur-d)"/>
    </g>
  </g>
  <polygon points="596,302 610,266 746,230 790,246 792,270 760,280" fill="var(--fur)"/>
  <polygon points="746,230 790,246 792,270 760,280 700,264" fill="var(--fur-d)"/>
</g>'''

SCARF = f'''
<g class="noel-only" transform="translate({OX} {OY})">
  <polygon points="588,414 702,392 812,346 826,386 704,438 596,456" fill="var(--scarf)"/>
  <polygon points="702,392 812,346 826,386 704,438" fill="var(--scarf-d)"/>
  <polygon points="592,428 703,408 816,360 819,370 703,420 594,440" fill="var(--gold)" opacity=".9"/>
  <g id="scarfEnd" style="transform-box:fill-box;transform-origin:33% 4%">
    <polygon points="596,436 636,432 650,604 606,612" fill="var(--scarf)"/>
    <polygon points="622,433 636,432 650,604 630,608" fill="var(--scarf-d)"/>
    <polygon points="600,494 640,488 642,506 601,512" fill="var(--gold)"/>
    <polygon points="603,540 645,534 647,552 604,558" fill="var(--gold)"/>
    <polygon points="606,612 612,640 619,610" fill="var(--scarf)"/>
    <polygon points="622,608 628,636 636,606" fill="var(--scarf)"/>
    <polygon points="638,605 646,632 650,604" fill="var(--scarf-d)"/>
  </g>
  <polygon points="586,420 626,410 640,452 598,462" fill="var(--scarf-d)"/>
</g>'''

# Sapin et cadeau à droite du renard, sur la colline
tx = 3400
ty = ground(tx) + 6
TREE = f'''
<g class="noel-only" transform="translate({tx} {ty})">
  <ellipse cx="0" cy="6" rx="150" ry="16" fill="var(--shadow)"/>
  <polygon points="-16,0 16,0 16,-56 -16,-56" fill="#8a5330"/>
  <polygon points="-150,-56 0,-250 150,-56" fill="var(--tree)"/>
  <polygon points="0,-250 150,-56 0,-56" fill="var(--tree-d)"/>
  <polygon points="-120,-170 0,-350 120,-170" fill="var(--tree)"/>
  <polygon points="0,-350 120,-170 0,-170" fill="var(--tree-d)"/>
  <polygon points="-88,-280 0,-430 88,-280" fill="var(--tree)"/>
  <polygon points="0,-430 88,-280 0,-280" fill="var(--tree-d)"/>
  <g class="bauble" style="--delay:0s"><circle cx="-62" cy="-92" r="15" fill="#dc2626"/></g>
  <g class="bauble" style="--delay:-1.2s"><circle cx="58" cy="-120" r="14" fill="#fbbf24"/></g>
  <g class="bauble" style="--delay:-2.1s"><circle cx="-30" cy="-205" r="13" fill="#fbbf24"/></g>
  <g class="bauble" style="--delay:-0.6s"><circle cx="46" cy="-238" r="13" fill="#dc2626"/></g>
  <g class="bauble" style="--delay:-1.7s"><circle cx="-18" cy="-322" r="12" fill="#dc2626"/></g>
  <g id="treeStar" style="transform-box:fill-box;transform-origin:50% 50%">
    <polygon points="0,-478 11,-446 44,-446 18,-426 28,-394 0,-414 -28,-394 -18,-426 -44,-446 -11,-446" fill="#fbbf24"/>
  </g>
</g>'''

gx = 2440
gy = ground(gx) + 10
GIFT = f'''
<g class="noel-only" transform="translate({gx} {gy})">
  <ellipse cx="0" cy="4" rx="80" ry="10" fill="var(--shadow)"/>
  <g id="gift" style="transform-box:fill-box;transform-origin:50% 100%">
    <polygon points="-62,-96 0,-96 0,0 -58,0" fill="#22a45a"/>
    <polygon points="0,-96 62,-96 58,0 0,0" fill="#15803d"/>
    <polygon points="-70,-122 0,-122 0,-94 -70,-94" fill="#22a45a"/>
    <polygon points="0,-122 70,-122 70,-94 0,-94" fill="#15803d"/>
    <polygon points="-9,-122 9,-122 9,0 -9,0" fill="#dc2626"/>
    <polygon points="0,-122 -40,-158 -50,-130" fill="#dc2626"/>
    <polygon points="0,-122 40,-158 50,-130" fill="#b91c1c"/>
  </g>
</g>'''

# Traîneau et rennes en silhouette (surprise) : dessinés autour de (0, 0), ils traversent le ciel.
def reindeer(x):
    return f'''<g transform="translate({x} 0)">
    <polygon points="-34,-8 22,-14 34,-4 22,6 -30,6"/>
    <polygon points="22,-14 36,-30 48,-28 40,-12 34,-4"/>
    <polygon points="38,-28 34,-46 40,-46 42,-34 48,-48 52,-46 46,-30"/>
    <g class="legs"><polygon points="-30,4 -40,22 -34,24 -24,6"/><polygon points="16,4 30,20 34,16 22,2"/></g>
  </g>'''

SLEIGH = f'''
<g id="sleigh" class="noel-only" opacity="0" fill="var(--silhouette)">
  {''.join(reindeer(x) for x in (300, 210, 120))}
  <polyline points="-60,-4 300,-14" fill="none" stroke="var(--silhouette)" stroke-width="3"/>
  <polygon points="-110,-30 -40,-30 -20,-4 -30,10 -100,10 -122,-12"/>
  <polygon points="-130,20 -10,20 0,10 -4,24 -126,28"/>
  <polygon points="-96,-44 -70,-60 -54,-40 -78,-30"/>
  <g id="sparkles" fill="#fde68a"></g>
</g>'''

# Étoiles du ciel (Noël) et oiseaux (reste de l'année)
STARS = ''.join(
    f'<g transform="translate({x} {y}) scale({s})"><g class="twinkle" style="--d:{d}s;--delay:{dl}s"><polygon points="0,-40 9,-9 40,0 9,9 0,40 -9,9 -40,0 -9,-9" fill="#fbbf24"/></g></g>'
    for x, y, s, d, dl in [(160, 140, 1.2, 2.6, 0), (1150, 120, 0.9, 3.1, -1.3), (2050, 260, 1.0, 2.2, -0.6),
                            (3450, 160, 1.3, 2.9, -2), (2720, 120, 0.7, 2.4, -0.9), (620, 380, 0.6, 3.3, -1.7),
                            (1620, 430, 0.5, 2.7, -0.4)]
)
BIRDS = '''
<g id="birds" class="neutre-only" opacity="0" fill="none" stroke="#9a5a3c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
  <g class="bird" style="--d:.9s"><path d="M-30,0 Q-15,-14 0,0 Q15,-14 30,0"/></g>
  <g class="bird" style="--d:1.1s" transform="translate(70 34) scale(.8)"><path d="M-30,0 Q-15,-14 0,0 Q15,-14 30,0"/></g>
  <g class="bird" style="--d:1s" transform="translate(-60 46) scale(.7)"><path d="M-30,0 Q-15,-14 0,0 Q15,-14 30,0"/></g>
</g>'''

CX, CY, R = 2856, 1103, 648

svg = f'''<svg id="pano" viewBox="0 0 3640 2048" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Le renard sur sa colline">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="var(--sky1)"/><stop offset=".55" stop-color="var(--sky2)"/><stop offset="1" stop-color="var(--sky3)"/>
  </linearGradient>
  <linearGradient id="disc" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="var(--disc1)"/><stop offset="1" stop-color="var(--disc2)"/>
  </linearGradient>
  <radialGradient id="glow"><stop offset=".55" stop-color="var(--glow)" stop-opacity=".55"/><stop offset="1" stop-color="var(--glow)" stop-opacity="0"/></radialGradient>
</defs>
<rect width="3640" height="2048" fill="url(#sky)"/>
<g class="noel-only">{STARS}</g>
<circle id="halo" cx="{CX}" cy="{CY}" r="{R * 1.25:.0f}" fill="url(#glow)"/>
<circle cx="{CX}" cy="{CY}" r="{R}" fill="url(#disc)"/>
<g class="noel-only" fill="var(--crater)" opacity=".5">
  <circle cx="{CX - 260}" cy="{CY - 300}" r="64"/><circle cx="{CX + 210}" cy="{CY - 380}" r="38"/><circle cx="{CX + 330}" cy="{CY - 60}" r="80"/>
  <circle cx="{CX - 380}" cy="{CY + 40}" r="46"/><circle cx="{CX + 80}" cy="{CY + 260}" r="54"/>
</g>
{SLEIGH}
{BIRDS}
<g id="far">
  <rect x="0" y="1456" width="3640" height="300" fill="var(--far0)"/>
  <polygon points="0,1474 632,1410 900,1560 600,1640 0,1640" fill="var(--far1)"/>
  <polygon points="632,1410 1180,1478 1800,1520 2200,1560 2200,1700 600,1640 900,1560" fill="var(--far2)"/>
  <polygon points="1100,1640 1900,1505 2400,1530 2400,1640" fill="var(--far3)"/>
</g>
<polygon points="0,1700 1100,1636 1700,1600 1700,2048 0,2048" fill="var(--fore)"/>
<g id="hills">{hills}</g>
<g id="rocks">
  <polygon points="1408,1852 1446,1724 1556,1668 1604,1704 1592,1846" fill="var(--rock)"/>
  <polygon points="1556,1668 1604,1704 1592,1846 1520,1760" fill="var(--rock-d)"/>
  <polygon points="1446,1724 1556,1668 1520,1760 1480,1790" fill="var(--rock-l)"/>
  <polygon points="1150,1906 1182,1838 1262,1818 1316,1846 1300,1904" fill="var(--rock)"/>
  <polygon points="1262,1818 1316,1846 1300,1904 1250,1866" fill="var(--rock-d)"/>
</g>
{GIFT}
<ellipse cx="2905" cy="1430" rx="330" ry="26" fill="var(--shadow)"/>
<g id="fox" style="transform-box:view-box;transform-origin:2850px 1428px">
  <g id="tail" {at(3110, 1262)}>{fox_polys('tail')}</g>
  <g id="body">{fox_polys('body')}
  {SCARF}</g>
  <g id="headLook" {at(2652, 838)}><g id="head" {at(2652, 838)}>
    <g id="earL" {at(2592, 712)}>{fox_polys('earL')}</g>
    {fox_polys('head')}
    <g id="eye" style="transform-box:fill-box;transform-origin:50% 50%">{fox_polys('eye')}</g>
    {HAT}
    <g id="earR" {at(2664, 720)}>{fox_polys('earR')}</g>
  </g></g>
</g>
{TREE}
<g id="puffs"></g>
<g id="snowfall" class="noel-only"></g>
</svg>'''

open(S + 'svg/scene.svg', 'w').write(svg)
print('ok', len(svg), 'sol sapin', ty, 'sol cadeau', gy)
