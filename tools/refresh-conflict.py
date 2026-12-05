"""Generate the game country/year index from UCDP/PRIO Armed Conflict Dataset 26.1."""
import argparse
import csv
import io
import json
import os
import subprocess
import tempfile
import urllib.request
import zipfile
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UCDP = 'https://ucdp.uu.se/downloads/ucdpprio/ucdp-prio-acd-261-csv.zip'
CROSSWALK = ('https://raw.githubusercontent.com/vincentarelbundock/countrycode/'
             '9546912ab023a6445cbe7b5620f5103446d84e52/dictionary/codelist_without_cldr.csv')

# Appendix 1 of the UCDP/PRIO v26.1 codebook: GW number, start/end of system membership.
# A missing end remains open in the source. Never extrapolate it past 2025.
MEMBERSHIP = """
2:1946 20:1946 31:1973 40:1946 41:1946 42:1946 51:1962 52:1962 53:1966 70:1946 80:1981 90:1946
91:1946 92:1946 93:1946 94:1946 95:1946 100:1946 101:1946 110:1966 115:1975 130:1946 135:1946
140:1946 145:1946 150:1946 155:1946 160:1946 165:1946 200:1946 205:1946 210:1946 211:1946 212:1946
220:1946 225:1946 230:1946 235:1946 260:1949 265:1949-1990 290:1946 305:1946 310:1946 315:1946-1992
316:1993 317:1993 325:1946 338:1964 339:1946 340:2006 341:2006 343:1991 344:1991 345:1946-2006
346:1992 347:2008 349:1992 350:1946 352:1960 355:1946 359:1991 360:1946 365:1946 366:1991 367:1991
368:1991 369:1991 370:1991 371:1991 372:1991 373:1991 375:1946 380:1946 385:1946 390:1946 395:1946
402:1975 404:1974 411:1968 420:1965 432:1960 433:1960 434:1960 435:1960 436:1960 437:1960 438:1958
439:1960 450:1946 451:1961 452:1957 461:1960 471:1960 475:1960 481:1960 482:1960 483:1960 484:1960
490:1960 500:1962 501:1963 510:1961 511:1963-1964 516:1962 517:1962 520:1960 522:1977 530:1946
531:1993 540:1975 541:1975 551:1964 552:1965 553:1964 560:1946 565:1990 570:1966 571:1966 572:1968
580:1960 581:1975 590:1968 600:1956 615:1962 616:1956 620:1951 625:1956 626:2011 630:1946 640:1946
645:1946 651:1946 652:1946 660:1946 663:1946 666:1948 670:1946 678:1946 680:1967-1990 690:1961
692:1971 694:1971 696:1971 698:1946 700:1946 701:1991 702:1991 703:1991 704:1991 705:1991 710:1946
711:1946-1950 712:1946 713:1949 731:1948 732:1948 740:1946 750:1947 760:1949 770:1947 771:1971
775:1948 780:1948 781:1965 790:1946 800:1946 811:1953 812:1954 816:1954 817:1954-1975 820:1957
830:1965 835:1984 840:1946 850:1946 860:2002 900:1946 910:1975 920:1946 940:1978 950:1970
"""

# GW 816 and 678 continue in the source after reunification. Limit joins to present-day
# countries to periods in which the mapping is unambiguous. Exclude earlier successor codes.
EXPLICIT = {816: 'VNM', 678: 'YEM', 55: 'GRD'}
START = {'VNM': 1976, 'YEM': 1990, 'RUS': 1992, 'DEU': 1990}


def as_csv(raw):
    return list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))


def download(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Vetvi historical data'})
    with urllib.request.urlopen(req, timeout=120) as response:
        return response.read()


def generate(raw, mapping):
    records = as_csv(raw)
    if len(records) != 2816 or {r['version'] for r in records} != {'26.1'}:
        raise ValueError('Expected the complete UCDP/PRIO ACD v26.1 release')
    cross = {int(r['gwn']): r['wb_api3c'] for r in as_csv(mapping) if r['gwn'] and r['wb_api3c']}
    cross.update(EXPLICIT)
    membership = {}
    for entry in MEMBERSHIP.split():
        code, years = entry.split(':')
        bounds = list(map(int, years.split('-')))
        membership[int(code)] = (bounds[0], bounds[1] if len(bounds) == 2 else 2025)

    program = "import {COUNTRIES} from './data/countries.js';console.log(JSON.stringify(COUNTRIES.map(c=>c.code)))"
    codes = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', program],
                                               encoding='utf-8', cwd=ROOT))
    eligible, active = defaultdict(set), defaultdict(set)
    for n, (start, end) in membership.items():
        iso = cross.get(n)
        if iso in codes:
            eligible[iso].update(range(max(1960, start, START.get(iso, 1960)), min(end, 2025) + 1))
    for record in records:
        year = int(record['year'])
        for n in record['gwno_loc'].split(','):
            iso = cross.get(int(n))
            if iso not in codes or year < max(1960, START.get(iso, 1960)):
                continue
            # Some named places, e.g. Grenada 1983, are explicit observations outside
            # the membership appendix. Include that observation, not all absent years.
            eligible[iso].add(year)
            active[iso].add(year)
    output = [
        '// UCDP/PRIO ACD v26.1. See data/CONFLICT.md for attribution and eligibility.',
        'export const CONFLICT_YEARS = {first: 1960, last: 2025};',
        '// Each position from 1960: 1 = active record, 0 = no record, ? = unknown.',
        'const byCountry = {',
    ]
    for iso in sorted(eligible):
        row = ''.join('1' if y in active[iso] else '0' if y in eligible[iso] else '?'
                      for y in range(1960, 2026))
        output.append(f"  {iso}: '{row}',")
    output.extend([
        '};', '',
        'export function conflictAt(iso3, year) {',
        '  if (!Number.isInteger(year) || year < CONFLICT_YEARS.first || year > CONFLICT_YEARS.last) return null;',
        '  const value = byCountry[iso3]?.[year - CONFLICT_YEARS.first];',
        "  return value === '1' ? true : value === '0' ? false : null;",
        '}', ''
    ])
    return '\n'.join(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', type=Path, help='Directory containing acd.csv and map.csv')
    parser.add_argument('--output', type=Path, default=ROOT / 'data' / 'conflict.js')
    args = parser.parse_args()
    if args.source_dir:
        raw = (args.source_dir / 'acd.csv').read_bytes()
        mapping = (args.source_dir / 'map.csv').read_bytes()
    else:
        with zipfile.ZipFile(io.BytesIO(download(UCDP))) as archive:
            name = next(n for n in archive.namelist() if Path(n).name.lower() == 'ucdpprioconflict_v26_1.csv')
            raw = archive.read(name)
        mapping = download(CROSSWALK)
    module = generate(raw, mapping)
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', newline='\n',
                                     dir=args.output.parent, delete=False) as file:
        file.write(module)
    try:
        os.replace(file.name, args.output)
    finally:
        Path(file.name).unlink(missing_ok=True)


if __name__ == '__main__':
    main()

