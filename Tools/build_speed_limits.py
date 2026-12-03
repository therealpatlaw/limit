#!/usr/bin/env python3
"""Builds SpeedGuard's offline Singapore speed-limit file from OpenStreetMap.

Usage:
    python3 -I Tools/build_speed_limits.py <overpass.json> SpeedGuard/Resources/sg_speed_limits.json

The input is the JSON answer to Tools/overpass_query.txt (all drivable roads in
Singapore with geometry). The output keeps, per road, its name, class, limit and
simplified geometry. Roads without a maxspeed tag get Singapore's default of
50 km/h (80 km/h on expressways) and are marked as assumed rather than posted.
"""
import json
import math
import sys
from datetime import date

INCLUDED_CLASSES = {
    "motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
    "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified",
    "residential", "living_street",
}
DEFAULT_KMH = 50
EXPRESSWAY_DEFAULT_KMH = 80
SIMPLIFY_TOLERANCE_M = 3.0
METRES_PER_DEG_LAT = 111_320.0
METRES_PER_DEG_LON = 111_320.0 * math.cos(math.radians(1.35))


def parse_maxspeed(raw):
    """Mirrors OSMSpeedLimitProvider.parseMaxspeed in the app."""
    value = raw.strip().lower()
    if value == "sg:urban":
        return 50
    if value == "sg:expressway":
        return 90
    if value in ("none", "signals", "walk", "variable"):
        return None
    digits = ""
    for ch in value:
        if ch.isdigit():
            digits += ch
        else:
            break
    if not digits:
        return None
    number = int(digits)
    if number <= 0:
        return None
    if "mph" in value:
        return round(number * 1.609344)
    return number


def project(lat, lon):
    return lon * METRES_PER_DEG_LON, lat * METRES_PER_DEG_LAT


def perpendicular_distance(p, a, b):
    (px, py), (ax, ay), (bx, by) = project(*p), project(*a), project(*b)
    dx, dy = bx - ax, by - ay
    length_sq = dx * dx + dy * dy
    if length_sq == 0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / length_sq))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def simplify(points, tolerance):
    """Douglas-Peucker, iterative."""
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        start, end = stack.pop()
        best_dist, best_idx = 0.0, None
        for i in range(start + 1, end):
            d = perpendicular_distance(points[i], points[start], points[end])
            if d > best_dist:
                best_dist, best_idx = d, i
        if best_idx is not None and best_dist > tolerance:
            keep[best_idx] = True
            stack.append((start, best_idx))
            stack.append((best_idx, end))
    return [p for p, k in zip(points, keep) if k]


def main(src, dst):
    with open(src, encoding="utf-8") as f:
        data = json.load(f)

    roads = []
    stats = {"ways": 0, "posted": 0, "assumed": 0, "points_in": 0, "points_out": 0, "skipped": 0}
    for element in data.get("elements", []):
        tags = element.get("tags") or {}
        highway = tags.get("highway")
        geometry = element.get("geometry") or []
        if highway not in INCLUDED_CLASSES or len(geometry) < 2:
            stats["skipped"] += 1
            continue
        stats["ways"] += 1

        kmh = parse_maxspeed(tags["maxspeed"]) if "maxspeed" in tags else None
        posted = kmh is not None
        if kmh is None:
            kmh = EXPRESSWAY_DEFAULT_KMH if highway.startswith("motorway") else DEFAULT_KMH
        stats["posted" if posted else "assumed"] += 1

        points = [(pt["lat"], pt["lon"]) for pt in geometry]
        stats["points_in"] += len(points)
        points = simplify(points, SIMPLIFY_TOLERANCE_M)
        stats["points_out"] += len(points)

        road = {
            "h": highway,
            "k": kmh,
            "p": 1 if posted else 0,
            "c": [[round(lat, 5), round(lon, 5)] for lat, lon in points],
        }
        name = tags.get("name")
        if name:
            road["n"] = name
        roads.append(road)

    output = {
        "version": 1,
        "generated": date.today().isoformat(),
        "source": "OpenStreetMap contributors, ODbL",
        "defaultKmh": DEFAULT_KMH,
        "roads": roads,
    }
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(output, f, separators=(",", ":"), ensure_ascii=False)

    print(f"roads: {stats['ways']} (posted {stats['posted']}, assumed {stats['assumed']}, skipped {stats['skipped']})")
    print(f"points: {stats['points_in']} -> {stats['points_out']} after simplification")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
