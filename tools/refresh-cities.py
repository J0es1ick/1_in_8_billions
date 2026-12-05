"""Build the offline birthplace gazetteer from public Natural Earth layers (Python 3.9+)."""

import argparse
import csv
import io
import json
import math
import re
import unicodedata
from collections import defaultdict
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
REV = "ca96624a56bd078437bca8184e78163e5039ad19"
BASE = f"https://raw.githubusercontent.com/nvkelso/natural-earth-vector/{REV}/"
SOURCES = {
    "places.geojson": "geojson/ne_10m_populated_places_simple.geojson",
    "names.csv": "tools/515_extreme_distance_candidates/ne_10m_populated_places_modified_metadata.csv",
    "coast.geojson": "geojson/ne_50m_coastline.geojson",
    "regions.geojson": "geojson/ne_50m_geography_regions_polys.geojson",
}

# World Bank groupings differ from the cartographic dataset in these cases.
EXCEPTIONS = {"KOS": "XKX", "PSX": "PSE", "SOL": "SOM", "CYN": "CYP"}
SMALL_ISLANDS = set(
    "ABW ASM ATG BHR BHS BMU BRB CHI COM CPV CUW CYM DMA FRO FSM GRD GUM "
    "IMN KIR KNA LCA MAF MDV MHL MLT MNP MUS NRU PLW PYF STP SXM SYC TCA TON "
    "TUV VCT VGB VIR WSM".split()
)

# GeoNames settlements where the Natural Earth source has no point in this economy.
# Numbers and coordinates come from the six country tables linked in data/CITIES.md.
ISLAND_PLACES = {
    "CHI": [
        ("Сент-Хелиер", 28000, 49.188, -2.105),
        ("Сент-Питер-Порт", 16488, 49.460, -2.535),
        ("Сент-Сэмпсон", 8966, 49.484, -2.523),
        ("Сент-Лоренс", 5561, 49.216, -2.141),
    ],
    "MAF": [
        ("Гран-Каз", 6333, 18.105, -63.054),
        ("Конкордия", 6102, 18.065, -63.078),
        ("Мариго", 5700, 18.068, -63.083),
        ("Сэнди-Граунд", 3493, 18.059, -63.099),
    ],
    "NRU": [
        ("Арьежень", 2381, -0.525, 166.912),
        ("Денигомоду", 1804, -0.526, 166.913),
        ("Менен", 1400, -0.545, 166.949),
        ("Янгор", 1258, -0.535, 166.910),
        ("Ярен", 1100, -0.551, 166.925),
    ],
    "SXM": [
        ("Кюль-де-Сак", 8467, 18.049, -63.065),
        ("Лоуэр-Принсес-Куортер", 8000, 18.050, -63.038),
        ("Колбай", 6000, 18.040, -63.084),
        ("Филипсбург", 1400, 18.026, -63.046),
    ],
    "VGB": [
        ("Род-Таун", 8449, 18.427, -64.621),
        ("Спаниш-Таун", 3800, 18.448, -64.435),
        ("Уэсли-Уилл", 355, 18.447, -64.602),
        ("Сетлмент", 200, 18.720, -64.317),
    ],
}


def source(name, folder):
    if folder:
        return (folder / name).read_text(encoding="utf-8-sig")
    with urlopen(BASE + SOURCES[name], timeout=90) as response:
        return response.read().decode("utf-8-sig")


def cells(x0, y0, x1, y1):
    for x in range(math.floor(x0 / 2), math.floor(x1 / 2) + 1):
        for y in range(math.floor(y0 / 2), math.floor(y1 / 2) + 1):
            yield x, y


def coastline(features):
    grid = defaultdict(list)
    for feature in features:
        geometry = feature["geometry"]
        lines = geometry["coordinates"] if geometry["type"] == "MultiLineString" else [geometry["coordinates"]]
        for line in lines:
            for (x1, y1), (x2, y2) in zip(line, line[1:]):
                if abs(x2 - x1) > 180:
                    continue
                segment = (x1, y1, x2, y2)
                for key in cells(min(x1, x2) - 2, min(y1, y2) - .25, max(x1, x2) + 2, max(y1, y2) + .25):
                    grid[key].append(segment)
    return grid


def geographic_regions(features):
    grid = defaultdict(list)
    types = {"Desert": "desert", "Range/mtn": "mountain", "Foothills": "mountain"}
    for feature in features:
        kind = types.get(feature["properties"]["FEATURECLA"])
        if not kind:
            continue
        geom = feature["geometry"]
        polygons = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        for rings in polygons:
            xs, ys = zip(*rings[0])
            for key in cells(min(xs), min(ys), max(xs), max(ys)):
                grid[key].append((kind, rings))
    return grid


def inside_ring(lon, lat, points):
    hit = False
    previous = points[-1]
    for current in points:
        x1, y1 = previous
        x2, y2 = current
        if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
            hit = not hit
        previous = current
    return hit


def near_sea(lon, lat, segments):
    cos_lat = math.cos(math.radians(lat))
    for x1, y1, x2, y2 in segments:
        ax, ay = (x1 - lon) * cos_lat, y1 - lat
        dx, dy = (x2 - x1) * cos_lat, y2 - y1
        length2 = dx * dx + dy * dy
        along = max(0, min(1, -(ax * dx + ay * dy) / length2)) if length2 else 0
        if (ax + along * dx) ** 2 + (ay + along * dy) ** 2 < (20 / 111.2) ** 2:
            return True
    return False


def terrain(code, population, lon, lat, shore, regions):
    if code in SMALL_ISLANDS:
        return "island"
    if population >= 1500000:
        return "urban"
    key = math.floor(lon / 2), math.floor(lat / 2)
    for category, rings in regions[key]:
        if inside_ring(lon, lat, rings[0]) and not any(inside_ring(lon, lat, hole) for hole in rings[1:]):
            return category
    if near_sea(lon, lat, shore[key]):
        return "coast"
    if abs(lat) < 23.44:
        return "tropical"
    return "plains"


def normalized(name):
    return ''.join(c for c in unicodedata.normalize('NFKD', name.lower()) if c.isalnum())


def build(folder):
    points = json.loads(source("places.geojson", folder))["features"]
    names = {r["NE_ID"]: r["NAME_RU"] for r in csv.DictReader(io.StringIO(source("names.csv", folder)))}
    shore = coastline(json.loads(source("coast.geojson", folder))["features"])
    regions = geographic_regions(json.loads(source("regions.geojson", folder))["features"])
    countries = (ROOT / "data/countries.js").read_text(encoding="utf-8")
    mapper = {two: three for three, two in re.findall(r'"code":"([A-Z]{3})","iso2":"([A-Z]{2})"', countries)}
    if not mapper:
        raise ValueError("Country snapshot missing or unreadable")
    table = {code: [] for code in mapper.values()}
    local_labels = defaultdict(dict)
    for record in points:
        p = record["properties"]
        code = mapper.get(p["iso_a2"]) or EXCEPTIONS.get(p["adm0_a3"], p["adm0_a3"])
        population = p["pop_max"]
        if code not in table or population <= 0:
            continue
        lon, lat = record["geometry"]["coordinates"]
        ne_id = str(p["ne_id"])
        label = names.get(ne_id) or p["name"]
        for alias in (p["name"], p["nameascii"]):
            if alias:
                local_labels[code][normalized(alias)] = label
        kind = terrain(code, population, lon, lat, shore, regions)
        table[code].append(["ne-" + ne_id, label, population, round(lat, 4), round(lon, 4), kind])
    for code, entries in ISLAND_PLACES.items():
        if code in table and not table[code]:
            for label, population, lat, lon in entries:
                # A stable ID independent of row order and translated name.
                key = f"gn-{code}-{lat:.3f},{lon:.3f}"
                table[code].append([key, label, population, lat, lon, "island"])
    # For sparsely represented economies, use one internally consistent GeoNames
    # table instead of mixing municipal populations with metro-area estimates.
    small = json.loads((ROOT / "tools/small-city-supplement.json").read_text(encoding="utf-8"))
    for code, supplement in small.items():
        if code not in table or len(supplement["rows"]) <= len(table[code]):
            continue
        rows = []
        coordinates = set()
        for label, population, lat, lon in sorted(supplement["rows"], key=lambda row: -row[1]):
            if (lat, lon) in coordinates:
                continue
            coordinates.add((lat, lon))
            label = local_labels[code].get(normalized(label), label)
            kind = terrain(code, population, lon, lat, shore, regions)
            key = f"gn-{code}-{lat:.3f},{lon:.3f}"
            rows.append([key, label, population, lat, lon, kind])
        table[code] = rows
    missing = [code for code, rows in table.items() if not rows]
    if missing:
        raise ValueError(f"Missing settlements for {missing}")
    chunks = ["// Generated by tools/refresh-cities.py from Natural Earth and GeoNames.", "export const CITY_ROWS = {"]
    for code, rows in sorted(table.items()):
        rows.sort(key=lambda r: (-r[2], r[0]))
        chunks.append(f'  "{code}": [')
        chunks.extend("    " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) + "," for r in rows)
        chunks.append("  ],")
    chunks.append("};")
    output = ROOT / "data/city-rows.js"
    output.write_text("\n".join(chunks) + "\n", encoding="utf-8")
    print(f"{len(table)} economies, {sum(len(rows) for rows in table.values())} settlements; {output.name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, help="Use archived input files from this folder")
    build(parser.parse_args().source_dir)

