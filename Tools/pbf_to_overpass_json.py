#!/usr/bin/env python3
"""Converts a Geofabrik .osm.pbf extract into the Overpass-style JSON that
build_speed_limits.py expects, keeping only drivable roads inside Singapore.

Usage:
    python3 -I Tools/pbf_to_overpass_json.py <extract.osm.pbf> <out.json>

Needs pyosmium (pip install osmium). Use this when the public Overpass API
is unavailable; Tools/overpass_query.txt is the equivalent live query.
"""
import json
import sys

import osmium

INCLUDED_CLASSES = {
    "motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
    "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified",
    "residential", "living_street",
}
# Singapore's land and its causeway approaches, excluding Johor Bahru proper.
LAT_MIN, LAT_MAX, LON_MIN, LON_MAX = 1.13, 1.475, 103.55, 104.15


class RoadCollector(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.elements = []

    def way(self, w):
        highway = w.tags.get("highway")
        if highway not in INCLUDED_CLASSES:
            return
        geometry = []
        for node in w.nodes:
            if not node.location.valid():
                continue
            geometry.append({"lat": node.location.lat, "lon": node.location.lon})
        if len(geometry) < 2:
            return
        lat = sum(p["lat"] for p in geometry) / len(geometry)
        lon = sum(p["lon"] for p in geometry) / len(geometry)
        if not (LAT_MIN <= lat <= LAT_MAX and LON_MIN <= lon <= LON_MAX):
            return
        self.elements.append({
            "type": "way",
            "id": w.id,
            "tags": dict(w.tags),
            "geometry": geometry,
        })


def main(src, dst):
    collector = RoadCollector()
    collector.apply_file(src, locations=True, idx="flex_mem")
    with open(dst, "w", encoding="utf-8") as f:
        json.dump({"version": 0.6, "generator": "pbf_to_overpass_json", "elements": collector.elements}, f)
    print(f"ways written: {len(collector.elements)}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
