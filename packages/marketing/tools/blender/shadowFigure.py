"""M, as a shadow: three soft-edged alpha images drawn from signed distance fields (numpy only, no downloaded asset), so the figure on the fridge wall
reads as a PERSON: a head with a nose and a hair bun, a neck, sloped shoulders, a robe, one hand on the hip (the akimbo window) and one arm holding a fork.
Units are metres at scale 1, origin at the base of M's neck, x right (M faces right, toward Pip), z up. The edge softness (a penumbra) is part of the alpha.
build_shadow_images() returns Blender images plus the plane bounds and pivots; the module has no timing.
"""
import numpy as np

PX_PER_M = 640
SOFT = 0.011  # penumbra half-width in metres

def _grid(x0, x1, z0, z1):
    w = int(round((x1 - x0) * PX_PER_M)); h = int(round((z1 - z0) * PX_PER_M))
    xs = x0 + (np.arange(w) + 0.5) / PX_PER_M; zs = z0 + (np.arange(h) + 0.5) / PX_PER_M
    return np.meshgrid(xs, zs)

def circle(X, Z, c, r): return np.hypot(X - c[0], Z - c[1]) - r
def ellipse(X, Z, c, rx, rz):
    k = np.hypot((X - c[0]) / rx, (Z - c[1]) / rz); return (k - 1.0) * min(rx, rz)
def cone(X, Z, a, b, ra, rb):
    ax, az = a; bx, bz = b; dx, dz = bx - ax, bz - az; L2 = dx * dx + dz * dz
    t = np.clip(((X - ax) * dx + (Z - az) * dz) / L2, 0, 1); px = ax + t * dx; pz = az + t * dz
    return np.hypot(X - px, Z - pz) - (ra + (rb - ra) * t)
def union(*ds):
    out = ds[0]
    for d in ds[1:]: out = np.minimum(out, d)
    return out
def alpha_of(d, soft=SOFT):
    t = np.clip(0.5 - d / (2 * soft), 0, 1); return t * t * (3 - 2 * t)

def head_sdf(X, Z):
    return union(ellipse(X, Z, (0.03, 0.19), 0.085, 0.102), circle(X, Z, (0.122, 0.178), 0.019), cone(X, Z, (0.075, 0.13), (0.095, 0.16), 0.045, 0.04),
                 circle(X, Z, (-0.062, 0.305), 0.05), circle(X, Z, (-0.07, 0.26), 0.06), cone(X, Z, (0.0, 0.14), (-0.005, 0.02), 0.04, 0.043))
def body_sdf(X, Z):
    neck = cone(X, Z, (0.0, 0.14), (-0.005, 0.0), 0.04, 0.044)
    shoulders = cone(X, Z, (-0.14, -0.045), (0.12, -0.05), 0.07, 0.07)
    robe = cone(X, Z, (-0.03, -0.05), (-0.05, -0.95), 0.135, 0.235)
    far_up = cone(X, Z, (-0.15, -0.05), (-0.31, -0.30), 0.052, 0.044); far_low = cone(X, Z, (-0.31, -0.30), (-0.115, -0.44), 0.044, 0.038)
    hand = circle(X, Z, (-0.1, -0.445), 0.04)
    return union(neck, shoulders, robe, far_up, far_low, hand)
def arm_sdf(X, Z):
    """The fork arm drawn pointing right from its shoulder at the origin; the scene rotates it about that pivot."""
    up = cone(X, Z, (0.0, 0.0), (0.2, -0.015), 0.055, 0.044); low = cone(X, Z, (0.2, -0.015), (0.34, 0.0), 0.044, 0.038)
    hand = circle(X, Z, (0.355, 0.0), 0.044)
    handle = cone(X, Z, (0.37, 0.0), (0.5, 0.0), 0.011, 0.011); cross = cone(X, Z, (0.5, -0.034), (0.5, 0.034), 0.0105, 0.0105)
    tines = [cone(X, Z, (0.5, z), (0.585, z), 0.0085, 0.0075) for z in (-0.031, 0.0, 0.031)]
    return union(up, low, hand, handle, cross, *tines)

def _image(bpy, name, sdf, bounds):
    x0, x1, z0, z1 = bounds; X, Z = _grid(x0, x1, z0, z1); a = alpha_of(sdf(X, Z)).astype(np.float32)
    h, w = a.shape; rgba = np.zeros((h, w, 4), np.float32); rgba[..., 0] = 0.012; rgba[..., 1] = 0.02; rgba[..., 2] = 0.04; rgba[..., 3] = a
    img = bpy.data.images.new(name, w, h, alpha=True); img.alpha_mode = 'STRAIGHT'; img.pixels.foreach_set(rgba.ravel()); img.update()
    return img, bounds

def build_shadow_images():
    import bpy
    bb = (-0.46, 0.27, -1.0, 0.1); hb = (-0.2, 0.26, 0.04, 0.4); ab = (-0.1, 0.66, -0.1, 0.1)
    return {'body': _image(bpy, 'shadowBody', body_sdf, bb), 'head': _image(bpy, 'shadowHead', head_sdf, (hb[0], hb[1], hb[2] - 0.12, hb[3])),
            'arm': _image(bpy, 'shadowArm', arm_sdf, ab), 'headPivot': (0.0, 0.12, 0.0), 'armPivot': (0.1, -0.05, 0.0)}
