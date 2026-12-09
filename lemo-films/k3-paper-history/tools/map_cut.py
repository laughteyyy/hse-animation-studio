"""Cut Natural Earth land (world-atlas land-10m, public domain) into the regional views of the film.
Coastlines only: the film draws no borders. python3 tools/map_cut.py -> map.json"""
import json, math, os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
topo = json.load(open(os.path.join(HERE, 'node_modules/world-atlas/land-10m.json')))
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']
arcs = []
for a in topo['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def ring(idx):
    pts = []
    for i in idx:
        seg = arcs[i] if i >= 0 else arcs[~i][::-1]
        pts.extend(seg if not pts else seg[1:])
    return pts
rings = []
for g in topo['objects']['land']['geometries']:
    polys = g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]
    for p in polys:
        for r in p:
            rings.append(ring(r))
# regional views: centre lon/lat and width in degrees (height follows the panel shape)
VIEWS = {
  'italy':   {'c': [10.9, 44.2], 'w': 13.0},
  'newyork': {'c': [-73.9, 40.75], 'w': 3.2},
  'geneva':  {'c': [6.6, 46.3], 'w': 11.0},
  'usa':     {'c': [-77.0, 38.9], 'w': 16.0},
  'java':    {'c': [107.5, -4.0], 'w': 26.0},
  'london':  {'c': [-1.5, 52.0], 'w': 11.0},
}
out = {'views': VIEWS, 'regions': {}}
for k, v in VIEWS.items():
    cx, cy = v['c']; w = v['w']; h = w * 2.2
    box = (cx - w, cy - h, cx + w, cy + h)
    keep = []
    for r in rings:
        xs = [p[0] for p in r]; ys = [p[1] for p in r]
        if max(xs) < box[0] or min(xs) > box[2] or max(ys) < box[1] or min(ys) > box[3]:
            continue
        step = 1 if w < 5 else 2
        pts = [[round(x, 3), round(y, 3)] for x, y in r[::step]]
        if len(pts) > 3:
            keep.append(pts)
    out['regions'][k] = keep
    print(k, len(keep), 'rings')
json.dump(out, open(os.path.join(HERE, 'map.json'), 'w'), separators=(',', ':'))
print('map.json', os.path.getsize(os.path.join(HERE, 'map.json')) // 1024, 'KB')
