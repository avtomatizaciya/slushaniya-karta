"""Public home identifiers and map geometry used by the static build and the bot."""
import hashlib
import json
import math
import re
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).parent
RADII = (300, 500, 1000)


@lru_cache(maxsize=2)
def _load(path, stamp):
    text = path.read_text(encoding="utf-8-sig")
    if path.suffix == ".json":
        return {int(row["id"]): row for row in json.loads(text)}
    start = text.index(">", text.index('id="data"')) + 1
    homes = json.JSONDecoder().raw_decode(text[start:].lstrip())[0]["homes"]
    result = {}
    for h in homes:
        addr = h["addr"]
        key = hashlib.sha256(addr.encode()).hexdigest()[:14]
        if key in result:
            raise ValueError("Duplicate home")
        result[key] = [addr, h["xy"]]
    return result


def read(name):
    path = ROOT / name
    return _load(path, path.stat().st_mtime_ns)


def homes():
    return read("neighbors/index.html")


def resolve(value):
    match = re.fullmatch(r"([a-f0-9]{14})_(300|500|1000)", value)
    if not match:
        return None
    h = homes().get(match[1])
    if h and h[1]:
        return h[0], h[1], int(match[2])


def nearby(center, radius, row):
    """Distance to a polygon (including holes), otherwise to the mapped point."""
    lat, lon = center
    scale = 111195 * math.cos(math.radians(lat))
    geo = (row.get("boundary") or {}).get("geometry") or {}
    if geo.get("type") not in ("Polygon", "MultiPolygon"):
        return (row.get("lat") is not None and row.get("lon") is not None and
                math.hypot((row["lon"]-lon)*scale, (row["lat"]-lat)*111195) <= radius)
    parts = geo["coordinates"]
    for polygon in ([parts] if geo["type"] == "Polygon" else parts):
        inside = False
        for ring in polygon:
            if not ring:
                continue
            x, y = (ring[-1][0]-lon)*scale, (ring[-1][1]-lat)*111195
            for point in ring:
                a, b = (point[0]-lon)*scale, (point[1]-lat)*111195
                dx, dy = a-x, b-y
                if (y > 0) != (b > 0) and x-y*dx/dy > 0:
                    inside = not inside
                t = max(0, min(1, -(x*dx+y*dy)/(dx*dx+dy*dy or 1)))
                if math.hypot(x+t*dx, y+t*dy) <= radius:
                    return True
                x, y = a, b
        if inside:
            return True
    return False


def matches(value, event):
    data = resolve(value)
    row = read("data.json").get(int(event["id"]))
    return bool(data and row and nearby(data[1], data[2], row))
