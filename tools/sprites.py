import numpy as np, glob, os, sys
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

def nonwhite(rgb, thr=232):
    a = rgb.astype(int)
    mn = a.min(2); mx = a.max(2)
    return ~((mn >= thr) | ((mn >= 214) & (mx - mn < 14)))

def runs(flags, gap):
    idx = np.where(flags)[0]
    if len(idx) == 0: return []
    out = []; s = idx[0]; p = idx[0]
    for i in idx[1:]:
        if i - p > gap: out.append((s, p)); s = i
        p = i
    out.append((s, p)); return out

def split_panels(rgb):
    nw = nonwhite(rgb)
    cols = nw.sum(0) > 0
    W = rgb.shape[1]
    # gap nearest to the middle
    best = None
    for g0 in range(int(W*.35), int(W*.65)):
        pass
    cs = np.where(~cols[int(W*.35):int(W*.65)])[0] + int(W*.35)
    if len(cs) == 0: return [rgb[:, :W//2], rgb[:, W//2:]]
    # contiguous empty runs, pick the one closest to centre
    groups = np.split(cs, np.where(np.diff(cs) > 1)[0] + 1)
    g = min(groups, key=lambda g: abs(g.mean() - W/2))
    cut = int(g.mean())
    return [rgb[:, :cut], rgb[:, cut:]]

def character(panel):
    nw = nonwhite(panel)
    rows = nw.sum(1) > 0
    rr = runs(rows, 6)
    # first block = label, everything after it = character
    lab = rr[0]
    y0 = rr[1][0]
    sub = panel[y0:]
    return sub, y0

def to_rgba(sub):
    a = sub.astype(int); mn = a.min(2); mx = a.max(2)
    neutral = (mx - mn) < 14
    cand = (mn >= 244) & neutral
    er = ndi.binary_erosion(cand, iterations=3, border_value=1)
    lab, n = ndi.label(er)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    core = np.isin(lab, list(border))
    bg = ndi.binary_dilation(core, iterations=4) & (mn >= 226) & neutral
    # floor shadow: soft gray only in the bottom rows
    H = sub.shape[0]
    low = np.zeros_like(bg); low[int(H*0.86):] = True
    c2 = (mn >= 185) & ((mx - mn) < 16) & low
    er2 = ndi.binary_erosion(c2, iterations=2, border_value=1) & low
    lab2, n2 = ndi.label(ndi.binary_erosion(c2, iterations=2) | (bg & low))
    bgl = np.isin(lab2, np.unique(lab2[bg & low & (lab2 > 0)]))
    bg = bg | (ndi.binary_dilation(bgl, iterations=3) & c2)
    pw = (mn >= 246) & neutral
    lp, npw = ndi.label(pw)
    for i in range(1, npw+1):
        m_ = lp == i
        if m_.sum() > 300 and np.where(m_)[0].mean() > 0.5*H: bg |= m_
    keep = ~bg
    keep = ndi.binary_opening(keep, iterations=1)
    lab, n = ndi.label(ndi.binary_dilation(keep, iterations=6))
    sizes = ndi.sum(keep, lab, range(1, n+1))
    k2 = np.zeros_like(keep)
    for i, s_ in enumerate(sizes, 1):
        if s_ > sizes.max()*0.002: k2 |= (lab == i) & keep
    alpha = np.array(Image.fromarray((k2*255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8)))
    ys, xs = np.where(k2)
    box = (xs.min(), ys.min(), xs.max()+1, ys.max()+1)
    out = np.dstack([sub, alpha]).astype('uint8')
    return out[box[1]:box[3], box[0]:box[2]], (box[0], box[1])

def align(A, B, rng=18):
    """shift B (open) to match A (closed) using alpha of lower 60%"""
    H = min(A.shape[0], B.shape[0]); W = min(A.shape[1], B.shape[1])
    a = (A[..., 3] > 128).astype(np.float32)
    b = (B[..., 3] > 128).astype(np.float32)
    # canvas
    CH = max(A.shape[0], B.shape[0]) + 2*rng; CW = max(A.shape[1], B.shape[1]) + 2*rng
    def put(m, dy=0, dx=0):
        c = np.zeros((CH, CW), np.float32)
        c[rng+dy:rng+dy+m.shape[0], rng+dx:rng+dx+m.shape[1]] = m
        return c
    ca = put(a); y_lo = int(CH*0.35)
    best = (1e18, 0, 0)
    for dy in range(-rng+3, rng-2, 2):
        for dx in range(-rng+3, rng-2, 2):
            d = np.abs(ca[y_lo:] - put(b, dy, dx)[y_lo:]).sum()
            if d < best[0]: best = (d, dy, dx)
    _, cy, cx = best
    for dy in range(cy-1, cy+2):
        for dx in range(cx-1, cx+2):
            d = np.abs(ca[y_lo:] - put(b, dy, dx)[y_lo:]).sum()
            if d < best[0]: best = (d, dy, dx)
    _, dy, dx = best
    CAN_A = np.zeros((CH, CW, 4), np.uint8); CAN_B = CAN_A.copy()
    CAN_A[rng:rng+A.shape[0], rng:rng+A.shape[1]] = A
    CAN_B[rng+dy:rng+dy+B.shape[0], rng+dx:rng+dx+B.shape[1]] = B
    return CAN_A, CAN_B, (dy, dx)

def patch(A, B, head_frac):
    """keep A; paste B only where it differs inside the head zone -> body diff = 0"""
    ys = np.where(A[..., 3] > 128)[0]; ytop = ys.min(); ybot = ys.max()
    h = ybot - ytop
    zone = np.zeros(A.shape[:2], bool)
    zone[ytop:ytop + int(h*head_frac)] = True
    d = np.abs(A[..., :3].astype(int) - B[..., :3].astype(int)).max(2)
    d = np.where((A[..., 3] > 40) | (B[..., 3] > 40), d, 0)
    m = (d > 28) & zone
    m = ndi.binary_closing(m, iterations=3)
    m = ndi.binary_dilation(m, iterations=7)
    m = ndi.binary_fill_holes(m)
    m &= zone
    mf = np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32)/255
    out = A.copy().astype(np.float32)
    # open version = A with B's pixels in mask
    outB = A.astype(np.float32)*(1-mf[..., None]) + B.astype(np.float32)*mf[..., None]
    outB[..., 3] = np.maximum(A[..., 3], np.where(mf > 0.5, B[..., 3], 0))
    return A, np.clip(outB, 0, 255).astype('uint8'), m

def run(src, name, outdir, head_frac, scale=0.70, target_h=None):
    im0 = Image.open(src).convert("RGB")
    if im0.width < 2000 and "ben" in name:
        scale *= 2304/im0.width; im0 = im0.resize((2304, int(im0.height*2304/im0.width)), Image.LANCZOS) if False else im0
    rgb = np.array(im0)
    P = split_panels(rgb)
    cs = []
    for p in P:
        sub, _ = character(p)
        im, _ = to_rgba(sub)
        cs.append(im)
    A, B, sh = align(cs[0], cs[1])
    A, B2, m = patch(A, B, head_frac)
    ys, xs = np.where((A[..., 3] > 8) | (B2[..., 3] > 8))
    bx = (xs.min(), ys.min(), xs.max()+1, ys.max()+1)
    res = []
    if target_h: scale = target_h/(bx[3]-bx[1])
    for tag, im in (("closed", A), ("open", B2)):
        c = Image.fromarray(im).crop(bx)
        c = c.resize((int(c.width*scale), int(c.height*scale)), Image.LANCZOS)
        c.save(f"{outdir}/{name}_{tag}.png"); res.append(c.size)
    bodydiff = np.abs(A[int(A.shape[0]*(0.5)):, ..., :3].astype(int) - B2[int(A.shape[0]*0.5):, ..., :3].astype(int)).max()
    return dict(name=name, shift=sh, size=res[0], mask_px=int(m.sum()), lowerbody_diff=int(bodydiff))

if __name__ == "__main__" and False:
    D = "/mnt/user-data/attachments/31e5a1a0-d4f3-500c-8ffe-f39fc4809f72/"
    jobs = [("robi","sad","78fab818-image.png",.62,None),("ben","walk","e2efb67e-image.jpg",.20,1091),
            ("ben","idea","e751f1c4-image.jpg",.20,1091),("ben","salute","7cd03dfc-image.jpg",.20,1091),
            ("ben","pointcam","b4e3ddcb-image.jpg",.20,1091),("robi","scan","3ff938b7-image.png",.62,None),
            ("robi","celebrate","4948c5e3-image.png",.62,None)]
    base = sys.argv[1]
    for who, nm, f, hf, th in jobs:
        od = f"{base}/{who}"; os.makedirs(od, exist_ok=True)
        print(run(D+f, f"{who}_{nm}", od, hf, target_h=th))
