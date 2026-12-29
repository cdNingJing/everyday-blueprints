"""Build the two movable piece templates in cube coordinates, one pitch per unit."""

from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
from struct import iter_unpack, pack, unpack_from

import cadquery as cq


OUTPUT = Path(__file__).resolve().parents[1] / "models"
BODY_WIDTH = 0.968
BODY_RADIUS = 0.083
SOCKET = 1.073
FOOT_INNER, FOOT_OUTER = 0.730, 1.044
OUTER_LAYER, INNER_LAYER = 0.333, 0.307


def sphere(radius):
    return cq.Workplane("XY").sphere(radius)


def partition_box(corner, lower, half_depth):
    """Clip x and y. The third interval distinguishes edge from corner."""
    width = 1.2 - lower
    depth = width if corner else 2 * half_depth
    mid = lower + width / 2
    return cq.Workplane("XY").box(width, width, depth).translate(
        (mid, mid, mid if corner else 0)
    )


def make_foot(corner):
    """Isolate the concentric bearing surfaces for the inner-layer view."""
    foot = (
        partition_box(corner, OUTER_LAYER, INNER_LAYER)
        .intersect(sphere(FOOT_OUTER))
        .cut(sphere(FOOT_INNER))
        .edges()
        .fillet(0.014)
    )
    assert foot.val().isValid() and foot.solids().size() == 1
    return foot


def make_cubie(corner):
    body = (
        cq.Workplane("XY")
        .box(BODY_WIDTH, BODY_WIDTH, BODY_WIDTH)
        .edges()
        .fillet(BODY_RADIUS)
        .translate((1, 1, int(corner)))
        .cut(sphere(SOCKET))
        .edges()
        .fillet(0.012)
    )

    # A narrower solid neck bridges the relief between body and foot.
    foot = make_foot(corner)
    neck = (
        partition_box(corner, 0.544 if corner else 0.605, 0.244)
        .edges()
        .fillet(0.042)
        .cut(sphere(0.95))
    )
    piece = body.union(neck).union(foot)
    assert piece.val().isValid() and piece.solids().size() == 1
    return piece.solids().val()


def finalize_binary_stl(path):
    """Discard collapsed triangles at spherical poles and check edge pairings."""
    data = path.read_bytes()
    triangles = unpack_from("<I", data, 80)[0]
    assert len(data) == 84 + 50 * triangles
    edges = Counter()
    facets = bytearray()
    for i, record in enumerate(iter_unpack("<12fH", data[84:])):
        a, b, c = record[3:6], record[6:9], record[9:12]
        if len({a, b, c}) < 3:
            continue
        edges.update(((a, b), (b, c), (c, a)))
        facets.extend(data[84 + i * 50 : 134 + i * 50])
    assert all(n == 1 and edges[b, a] == 1 for (a, b), n in edges.items())
    triangles = len(facets) // 50
    path.write_bytes(data[:80] + pack("<I", triangles) + facets)
    return triangles


def export_mesh(solid, name, angle):
    path = OUTPUT / f"{name}.stl"
    solid.exportStl(str(path), tolerance=0.002, angularTolerance=angle, relative=False)
    triangles = finalize_binary_stl(path)
    print(f"{name}: {solid.Volume():.6f} cubic units, {triangles} triangles")


def export_all_cubies(feet_only=False):
    OUTPUT.mkdir(exist_ok=True)
    for name in ("corner", "edge"):
        corner = name == "corner"
        foot = make_foot(corner).solids().val()
        export_mesh(foot, f"{name}-foot", 0.23 if corner else 0.25)
        if not feet_only:
            solid = make_cubie(corner)
            solid.exportStep(str(OUTPUT / f"{name}.step"))
            export_mesh(solid, name, 0.23)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--feet-only", action="store_true", help="Update just the two foot meshes")
    export_all_cubies(feet_only=parser.parse_args().feet_only)
